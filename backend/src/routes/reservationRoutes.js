import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { createReservationSchema } from "../validators/schemas.js";
import {
  getAvailability,
  createReservation,
  getMyReservations,
  cancelMyReservation,
} from "../controllers/reservationController.js";

const router = Router();

router.use(protect); // every reservation route requires authentication

router.get("/availability", getAvailability);
router.post("/", validate(createReservationSchema), createReservation);
router.get("/me", getMyReservations);
router.patch("/:id/cancel", cancelMyReservation);

export default router;
