import mongoose from "mongoose";

const tableSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, unique: true, trim: true }, // e.g. "T1"
    capacity: { type: Number, required: true, min: 1 },
    isActive: { type: Boolean, default: true }, // allows "removing" a table without breaking history
  },
  { timestamps: true }
);

export default mongoose.model("Table", tableSchema);
