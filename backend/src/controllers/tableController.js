import Table from "../models/Table.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// GET /api/tables (public within the app - used by booking form too)
export const listTables = asyncHandler(async (req, res) => {
  const tables = await Table.find().sort({ capacity: 1 });
  res.json({ success: true, data: tables });
});

// POST /api/tables (admin only)
export const createTable = asyncHandler(async (req, res) => {
  const table = await Table.create(req.body);
  res.status(201).json({ success: true, data: table });
});

// PATCH /api/tables/:id (admin only)
export const updateTable = asyncHandler(async (req, res) => {
  const table = await Table.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!table) throw new ApiError(404, "Table not found");
  res.json({ success: true, data: table });
});

// DELETE /api/tables/:id (admin only) - soft delete to preserve reservation history
export const deactivateTable = asyncHandler(async (req, res) => {
  const table = await Table.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!table) throw new ApiError(404, "Table not found");
  res.json({ success: true, data: table });
});
