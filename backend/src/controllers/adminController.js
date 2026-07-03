import Reservation from "../models/Reservation.js";
import Table from "../models/Table.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { TIME_SLOTS } from "../config/constants.js";
import { reassignTableIfNeeded } from "../services/availabilityService.js";

// GET /api/admin/reservations?date=YYYY-MM-DD (date optional)
export const getAllReservations = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.date) filter.date = req.query.date;
  if (req.query.status) filter.status = req.query.status;

  const reservations = await Reservation.find(filter)
    .populate("table")
    .populate("user", "name email")
    .sort({ date: -1, slot: 1 });

  res.json({ success: true, data: reservations });
});

// GET /api/admin/timeline?date=YYYY-MM-DD
// Powers the visual admin grid: every active table x every slot, with the
// reservation (if any) occupying that cell. This is far faster for an admin
// to scan than a flat list when deciding where to seat a walk-in or resolve
// a conflict.
export const getTimeline = asyncHandler(async (req, res) => {
  const { date } = req.query;
  if (!date) throw new ApiError(400, "Query parameter 'date' is required");

  const tables = await Table.find({ isActive: true }).sort({ capacity: 1 });
  const reservations = await Reservation.find({ date, status: "confirmed" })
    .populate("user", "name email")
    .populate("table");

  const grid = tables.map((table) => {
    const cells = {};
    for (const slot of TIME_SLOTS) {
      const res = reservations.find(
        (r) => r.table._id.toString() === table._id.toString() && r.slot === slot
      );
      cells[slot] = res
        ? {
            reservationId: res._id,
            guests: res.guests,
            customer: res.user?.name || "Unknown",
          }
        : null;
    }
    return { tableId: table._id, label: table.label, capacity: table.capacity, cells };
  });

  res.json({ success: true, data: { slots: TIME_SLOTS, grid } });
});

// PATCH /api/admin/reservations/:id
export const updateReservation = asyncHandler(async (req, res) => {
  const reservation = await Reservation.findById(req.params.id);
  if (!reservation) throw new ApiError(404, "Reservation not found");

  const { date, slot, guests, tableId, status } = req.body;

  if (status) reservation.status = status;

  const nextDate = date ?? reservation.date;
  const nextSlot = slot ?? reservation.slot;
  const nextGuests = guests ?? reservation.guests;

  const dateSlotOrGuestsChanged =
    date !== undefined || slot !== undefined || guests !== undefined || tableId !== undefined;

  if (dateSlotOrGuestsChanged && reservation.status === "confirmed") {
    // Re-run table assignment/validation against the new date/slot/guests
    // so an admin edit can't silently create a double booking either -
    // it goes through the same atomic-safe path as customer bookings.
    reservation.table = await reassignTableIfNeeded({
      reservationId: reservation._id,
      date: nextDate,
      slot: nextSlot,
      guests: nextGuests,
      tableId,
    });
  }

  reservation.date = nextDate;
  reservation.slot = nextSlot;
  reservation.guests = nextGuests;

  await reservation.save();
  await reservation.populate(["table", { path: "user", select: "name email" }]);

  res.json({ success: true, data: reservation });
});

// DELETE /api/admin/reservations/:id -> cancels (soft delete, keeps history)
export const cancelReservation = asyncHandler(async (req, res) => {
  const reservation = await Reservation.findById(req.params.id);
  if (!reservation) throw new ApiError(404, "Reservation not found");

  reservation.status = "cancelled";
  await reservation.save();

  res.json({ success: true, data: reservation });
});
