import { Router } from "express";
import { protect, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { createTableSchema, updateTableSchema } from "../validators/schemas.js";
import { listTables, createTable, updateTable, deactivateTable } from "../controllers/tableController.js";

const router = Router();

router.get("/", protect, listTables); // any authenticated user can view tables (needed for booking UI)
router.post("/", protect, authorize("admin"), validate(createTableSchema), createTable);
router.patch("/:id", protect, authorize("admin"), validate(updateTableSchema), updateTable);
router.delete("/:id", protect, authorize("admin"), deactivateTable);

export default router;
