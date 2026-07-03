import Reservation from "../models/Reservation.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { TIME_SLOTS, RESERVATION_STATUS } from "../config/constants.js";
import { getAvailabilityForSlot, createReservationWithAssignment } from "../services/availabilityService.js";

// GET /api/reservations/availability?date=YYYY-MM-DD
// Returns every slot for the day with per-table availability, so the
// frontend can render a live picker instead of the user guessing and
// hitting a conflict on submit.
export const getAvailability = asyncHandler(async (req, res) => {
  const { date } = req.query;
  if (!date) throw new ApiError(400, "Query parameter 'date' is required");

  const results = {};
  for (const slot of TIME_SLOTS) {
    results[slot] = await getAvailabilityForSlot(date, slot);
  }
  res.json({ success: true, data: results });
});

// POST /api/reservations
export const createReservation = asyncHandler(async (req, res) => {
  const { date, slot, guests, tableId } = req.body;

  const reservation = await createReservationWithAssignment({
    userId: req.user._id,
    date,
    slot,
    guests,
    tableId,
  });

  res.status(201).json({ success: true, data: reservation });
});

// GET /api/reservations/me
export const getMyReservations = asyncHandler(async (req, res) => {
  const reservations = await Reservation.find({ user: req.user._id })
    .populate("table")
    .sort({ date: -1, slot: 1 });
  res.json({ success: true, data: reservations });
});

// PATCH /api/reservations/:id/cancel
export const cancelMyReservation = asyncHandler(async (req, res) => {
  const reservation = await Reservation.findOne({ _id: req.params.id, user: req.user._id });
  if (!reservation) throw new ApiError(404, "Reservation not found");
  if (reservation.status === RESERVATION_STATUS.CANCELLED) {
    throw new ApiError(400, "Reservation is already cancelled");
  }

  reservation.status = RESERVATION_STATUS.CANCELLED;
  await reservation.save();

  res.json({ success: true, data: reservation });
});
