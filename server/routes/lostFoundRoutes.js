import express from "express";
import {
  confirmReceipt,
  createLostFound,
  deleteLostFound,
  getLostFoundById,
  getLostFoundList,
  markRecovered,
  submitClaim,
  updateLostFound,
  verifyClaim
} from "../controllers/lostFoundController.js";
import { authMiddleware, optionalAuth } from "../middleware/authMiddleware.js";
import { uploadImage } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.get("/", optionalAuth, getLostFoundList);
router.get("/:id", optionalAuth, getLostFoundById);
router.post("/", authMiddleware, uploadImage.single("image"), createLostFound);
router.put("/:id", authMiddleware, uploadImage.single("image"), updateLostFound);
router.post("/:id/claim", authMiddleware, submitClaim);
router.patch("/:id/claims/:claimId", authMiddleware, verifyClaim);
router.patch("/:id/confirm-receipt", authMiddleware, confirmReceipt);
router.patch("/:id/recover", authMiddleware, markRecovered);
router.delete("/:id", authMiddleware, deleteLostFound);

export default router;
