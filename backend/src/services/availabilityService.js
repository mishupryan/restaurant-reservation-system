import Table from "../models/Table.js";
import Reservation from "../models/Reservation.js";
import { ApiError } from "../utils/ApiError.js";
import { RESERVATION_STATUS } from "../config/constants.js";

/**
 * Returns every active table together with whether it is free for the given
 * date/slot, so the frontend can render a live availability picker.
 */
export const getAvailabilityForSlot = async (date, slot) => {
  const tables = await Table.find({ isActive: true }).sort({ capacity: 1 });
  const bookedTableIds = new Set(
    (
      await Reservation.find({
        date,
        slot,
        status: RESERVATION_STATUS.CONFIRMED,
      }).select("table")
    ).map((r) => r.table.toString())
  );

  return tables.map((t) => ({
    _id: t._id,
    label: t.label,
    capacity: t.capacity,
    isAvailable: !bookedTableIds.has(t._id.toString()),
  }));
};

/**
 * Selects the best-fit table for a party: the smallest available table
 * whose capacity still covers the guest count. This minimizes wasted seats
 * (e.g. a party of 2 won't consume an 8-top if a 2-top is free) and is what
 * powers automatic table assignment when the customer doesn't pick one.
 */
const pickBestFitTable = async (date, slot, guests, excludeReservationId = null) => {
  const candidateTables = await Table.find({
    isActive: true,
    capacity: { $gte: guests },
  }).sort({ capacity: 1 });

  if (candidateTables.length === 0) {
    throw new ApiError(422, "No table exists with enough capacity for this party size");
  }

  const conflictQuery = {
    date,
    slot,
    status: RESERVATION_STATUS.CONFIRMED,
    table: { $in: candidateTables.map((t) => t._id) },
  };
  if (excludeReservationId) conflictQuery._id = { $ne: excludeReservationId };

  const bookedTableIds = new Set(
    (await Reservation.find(conflictQuery).select("table")).map((r) => r.table.toString())
  );

  const bestFit = candidateTables.find((t) => !bookedTableIds.has(t._id.toString()));
  if (!bestFit) {
    throw new ApiError(
      409,
      "No table with sufficient capacity is available for the selected date and time slot"
    );
  }
  return bestFit;
};

/**
 * Creates a reservation. If tableId is provided, that specific table is
 * validated and used; otherwise the best-fit table is auto-assigned.
 *
 * Double-booking safety: even though we check availability above, a
 * concurrent request could theoretically slip in between the check and the
 * insert (classic TOCTOU race). We do NOT rely on the check alone - the
 * Reservation model's partial unique index on (table, date, slot) makes the
 * database reject a conflicting insert atomically. If that happens we
 * retry once against the next best-fit table (only when auto-assigning),
 * so a benign race doesn't fail a booking that could still succeed elsewhere.
 */
export const createReservationWithAssignment = async ({ userId, date, slot, guests, tableId }) => {
  let table;

  if (tableId) {
    table = await Table.findOne({ _id: tableId, isActive: true });
    if (!table) throw new ApiError(404, "Selected table does not exist or is inactive");
    if (table.capacity < guests) {
      throw new ApiError(422, `Table ${table.label} only seats ${table.capacity} guests`);
    }
  } else {
    table = await pickBestFitTable(date, slot, guests);
  }

  try {
    const reservation = await Reservation.create({
      user: userId,
      table: table._id,
      date,
      slot,
      guests,
    });
    return reservation.populate("table");
  } catch (err) {
    if (err.code === 11000 && !tableId) {
      // Race condition on auto-assignment: someone else grabbed this table
      // between our check and insert. Try the next best-fit table once.
      const retryTable = await pickBestFitTable(date, slot, guests);
      const reservation = await Reservation.create({
        user: userId,
        table: retryTable._id,
        date,
        slot,
        guests,
      });
      return reservation.populate("table");
    }
    throw err;
  }
};

export const reassignTableIfNeeded = async ({ reservationId, date, slot, guests, tableId }) => {
  if (tableId) {
    const table = await Table.findOne({ _id: tableId, isActive: true });
    if (!table) throw new ApiError(404, "Selected table does not exist or is inactive");
    if (table.capacity < guests) {
      throw new ApiError(422, `Table ${table.label} only seats ${table.capacity} guests`);
    }
    return table._id;
  }
  const best = await pickBestFitTable(date, slot, guests, reservationId);
  return best._id;
};
