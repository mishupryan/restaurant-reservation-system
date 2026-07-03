import { ApiError } from "../utils/ApiError.js";

export const notFound = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.originalUrl}`));
};

// Every error in the app (thrown ApiError, Mongoose error, JWT error, or an
// unexpected exception) funnels through here so the API always returns a
// consistent JSON shape with an appropriate HTTP status code.
export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";
  let details = err.details || null;

  // Mongoose validation errors
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed";
    details = Object.values(err.errors).map((e) => e.message);
  }

  // Mongoose bad ObjectId
  if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid value for field '${err.path}'`;
  }

  // Duplicate key error - this is how our double-booking guard surfaces.
  if (err.code === 11000) {
    statusCode = 409;
    if (err.keyPattern && err.keyPattern.table) {
      message = "This table is already booked for the selected date and time slot";
    } else if (err.keyPattern && err.keyPattern.email) {
      message = "An account with this email already exists";
    } else if (err.keyPattern && err.keyPattern.label) {
      message = "A table with this label already exists";
    } else {
      message = "Duplicate value violates a uniqueness constraint";
    }
  }

  if (process.env.NODE_ENV !== "production") {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { details } : {}),
  });
};
