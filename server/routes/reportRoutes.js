import express from "express";
import {
  addFieldUpdate,
  createReport,
  deleteReport,
  getReportById,
  getReports,
  updateReport
} from "../controllers/reportController.js";
import { authMiddleware, optionalAuth } from "../middleware/authMiddleware.js";
import { uploadImage, verifyImageMagicBytes } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.get("/", optionalAuth, getReports);
router.get("/:id", optionalAuth, getReportById);
router.post("/", authMiddleware, uploadImage.single("image"), verifyImageMagicBytes, createReport);
router.put("/:id", authMiddleware, uploadImage.single("image"), verifyImageMagicBytes, updateReport);
router.post("/:id/updates", authMiddleware, uploadImage.single("image"), verifyImageMagicBytes, addFieldUpdate);
router.delete("/:id", authMiddleware, deleteReport);

export default router;
