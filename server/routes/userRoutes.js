import express from "express";
import { getProfile, getUserDashboard, updateProfile } from "../controllers/userController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);
router.get("/profile", getProfile);
router.put("/profile", updateProfile);
router.get("/dashboard", getUserDashboard);

export default router;
