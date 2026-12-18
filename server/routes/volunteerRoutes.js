import express from "express";
import {
  applyVolunteer,
  getMyVolunteerApplication,
  getVolunteerOpportunities,
  updateMyVolunteerApplication
} from "../controllers/volunteerController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/opportunities", getVolunteerOpportunities);
router.get("/my-application", authMiddleware, getMyVolunteerApplication);
router.post("/apply", authMiddleware, applyVolunteer);
router.put("/my-application", authMiddleware, updateMyVolunteerApplication);

export default router;
