import mongoose from "mongoose";
import { TIME_SLOTS, RESERVATION_STATUS } from "../config/constants.js";

const reservationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    table: { type: mongoose.Schema.Types.ObjectId, ref: "Table", required: true },
    date: { type: String, required: true }, // stored as "YYYY-MM-DD" for simple, unambiguous indexing
    slot: { type: String, required: true, enum: TIME_SLOTS },
    guests: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: Object.values(RESERVATION_STATUS),
      default: RESERVATION_STATUS.CONFIRMED,
    },
  },
  { timestamps: true }
);

// THE CORE ANTI-DOUBLE-BOOKING GUARANTEE.
// A naive implementation checks "is this table free?" with a query, then
// performs a separate insert. Under concurrent requests two customers can
// both pass the check before either insert lands -> double booking.
// Instead we let MongoDB itself enforce uniqueness of
// (table, date, slot) among CONFIRMED reservations via a partial unique
// index. The insert is the check: if a conflicting confirmed reservation
// already exists, the write is rejected atomically with error code 11000,
// no matter how many requests race each other. Cancelled reservations are
// excluded from the constraint so a freed slot can be rebooked.
reservationSchema.index(
  { table: 1, date: 1, slot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: RESERVATION_STATUS.CONFIRMED },
  }
);

reservationSchema.index({ user: 1 });
reservationSchema.index({ date: 1 });

export default mongoose.model("Reservation", reservationSchema);
