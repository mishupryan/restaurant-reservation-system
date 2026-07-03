import { z } from "zod";
import { TIME_SLOTS } from "../config/constants.js";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().trim().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
  .refine((val) => {
    const today = new Date().toISOString().slice(0, 10);
    return val >= today;
  }, "Date must be today or in the future");

export const createReservationSchema = z.object({
  date: dateSchema,
  slot: z.enum(TIME_SLOTS, { errorMap: () => ({ message: "Invalid time slot" }) }),
  guests: z.number().int().positive().max(20, "Max 20 guests per reservation"),
  tableId: z.string().optional(), // optional: customer may request a specific table, otherwise auto-assigned
});

export const updateReservationSchema = z.object({
  date: dateSchema.optional(),
  slot: z.enum(TIME_SLOTS).optional(),
  guests: z.number().int().positive().max(20).optional(),
  tableId: z.string().optional(),
  status: z.enum(["confirmed", "cancelled"]).optional(),
});

export const createTableSchema = z.object({
  label: z.string().trim().min(1),
  capacity: z.number().int().positive(),
});

export const updateTableSchema = z.object({
  label: z.string().trim().min(1).optional(),
  capacity: z.number().int().positive().optional(),
  isActive: z.boolean().optional(),
});
