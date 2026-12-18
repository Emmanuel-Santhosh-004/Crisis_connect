import express from "express";
import User from "../models/User.js";
import EmergencyReport from "../models/EmergencyReport.js";
import Volunteer from "../models/Volunteer.js";
import LostFound from "../models/LostFound.js";
import Shelter from "../models/Shelter.js";
import { addSseClient } from "../utils/realtime.js";

const router = express.Router();

router.get("/stats", async (_req, res, next) => {
  try {
    const [
      totalUsers,
      totalReports,
      resolvedReports,
      activeEmergencies,
      approvedVolunteers,
      recoveredItems,
      openShelters,
      recentReports
    ] = await Promise.all([
      User.countDocuments({ status: "active" }),
      EmergencyReport.countDocuments(),
      EmergencyReport.countDocuments({ status: "Resolved" }),
      EmergencyReport.countDocuments({ status: { $in: ["Verified", "In Progress"] } }),
      Volunteer.countDocuments({ applicationStatus: "Approved" }),
      LostFound.countDocuments({ status: "Recovered" }),
      Shelter.countDocuments({ status: { $in: ["Open", "Near Capacity"] } }),
      EmergencyReport.find({ status: { $ne: "Rejected" } })
        .sort({ createdAt: -1 })
        .limit(3)
        .select("title category location coordinates severity status createdAt")
    ]);

    res.json({
      stats: {
        totalUsers,
        totalReports,
        resolvedReports,
        activeEmergencies,
        approvedVolunteers,
        recoveredItems,
        openShelters
      },
      recentReports
    });
  } catch (error) {
    next(error);
  }
});

// Server-Sent Events stream for real-time dashboard & feed updates
router.get("/events", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
  const removeClient = addSseClient(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(": heartbeat\n\n");
    } catch {
      clearInterval(heartbeat);
      removeClient();
    }
  }, 25000);

  req.on("close", () => {
    clearInterval(heartbeat);
    removeClient();
  });
});

export default router;
