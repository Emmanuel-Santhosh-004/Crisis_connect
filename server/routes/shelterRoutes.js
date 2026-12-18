import express from "express";
import { createShelter, deleteShelter, getShelters, updateShelter } from "../controllers/shelterController.js";
import { authMiddleware, roleMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", getShelters);
router.post("/", authMiddleware, roleMiddleware("admin"), createShelter);
router.put("/:id", authMiddleware, roleMiddleware("admin"), updateShelter);
router.delete("/:id", authMiddleware, roleMiddleware("admin"), deleteShelter);

export default router;
