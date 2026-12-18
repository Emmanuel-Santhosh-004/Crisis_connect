import express from "express";
import {
  assignVolunteersToReport,
  createAdminLostFound,
  createAdminReport,
  deleteAdminLostFound,
  deleteAdminReport,
  deleteAdminUser,
  deleteAdminVolunteer,
  getAdminActivities,
  getAdminLostFound,
  getAdminOverview,
  getAdminReports,
  getAdminUserById,
  getAdminUsers,
  getAdminVolunteers,
  updateAdminLostFound,
  updateAdminReport,
  updateAdminUser,
  updateAdminVolunteer,
  updateReportStatus,
  updateVolunteerStatus
} from "../controllers/adminController.js";
import { authMiddleware, roleMiddleware } from "../middleware/authMiddleware.js";
import { uploadImage } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.use(authMiddleware, roleMiddleware("admin"));

router.get("/overview", getAdminOverview);

// A. User Management
router.get("/users", getAdminUsers);
router.get("/users/:id", getAdminUserById);
router.put("/users/:id", updateAdminUser);
router.delete("/users/:id", deleteAdminUser);

// B. Emergency Management
router.get("/reports", getAdminReports);
router.post("/reports", uploadImage.single("image"), createAdminReport);
router.put("/reports/:id", uploadImage.single("image"), updateAdminReport);
router.patch("/reports/:id/status", updateReportStatus);
router.patch("/reports/:id/assign", assignVolunteersToReport);
router.delete("/reports/:id", deleteAdminReport);

// C. Volunteer Management
router.get("/volunteers", getAdminVolunteers);
router.patch("/volunteers/:id/status", updateVolunteerStatus);
router.put("/volunteers/:id", updateAdminVolunteer);
router.delete("/volunteers/:id", deleteAdminVolunteer);

// D. Lost and Found Management
router.get("/lost-found", getAdminLostFound);
router.post("/lost-found", uploadImage.single("image"), createAdminLostFound);
router.put("/lost-found/:id", uploadImage.single("image"), updateAdminLostFound);
router.delete("/lost-found/:id", deleteAdminLostFound);

// E. Activity Log
router.get("/activities", getAdminActivities);

export default router;
