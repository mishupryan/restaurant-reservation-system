import { Router } from "express";
import { protect, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { updateReservationSchema } from "../validators/schemas.js";
import {
  getAllReservations,
  getTimeline,
  updateReservation,
  cancelReservation,
} from "../controllers/adminController.js";

const router = Router();

router.use(protect, authorize("admin")); // every route below is admin-only

router.get("/reservations", getAllReservations);
router.get("/timeline", getTimeline);
router.patch("/reservations/:id", validate(updateReservationSchema), updateReservation);
router.delete("/reservations/:id", cancelReservation);

export default router;
