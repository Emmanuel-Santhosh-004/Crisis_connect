import User from "../models/User.js";
import EmergencyReport from "../models/EmergencyReport.js";
import Volunteer from "../models/Volunteer.js";
import LostFound from "../models/LostFound.js";
import { cleanText, isValidPhone } from "../utils/validators.js";

export async function getProfile(req, res, next) {
  try {
    const [user, myReports, volunteer, myLostFound] = await Promise.all([
      User.findById(req.user._id).select("-password"),
      EmergencyReport.find({ reportedBy: req.user._id }).sort({ createdAt: -1 }),
      Volunteer.findOne({ user: req.user._id }),
      LostFound.find({ postedBy: req.user._id }).sort({ createdAt: -1 })
    ]);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      user,
      volunteer,
      reports: myReports,
      lostFound: myLostFound,
      activitySummary: {
        totalReports: myReports.length,
        resolvedReports: myReports.filter((r) => r.status === "Resolved").length,
        totalLostFound: myLostFound.length,
        recoveredLostFound: myLostFound.filter((item) => item.status === "Recovered").length,
        volunteerStatus: volunteer ? volunteer.applicationStatus : "Not Applied"
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const { name, phone, location } = req.body;
    const cleanedName = cleanText(name, 120);
    if (!cleanedName) {
      return res.status(400).json({ message: "Name cannot be empty" });
    }
    if (phone !== undefined && String(phone).trim() !== "" && !isValidPhone(String(phone))) {
      return res.status(400).json({ message: "Phone number must contain exactly 10 digits (numbers 0-9 only)" });
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      {
        name: cleanedName,
        phone: cleanText(phone || "", 40),
        location: cleanText(location || "", 160)
      },
      { new: true, runValidators: true }
    ).select("-password");

    res.json({ message: "Profile updated successfully", user: updated });
  } catch (error) {
    next(error);
  }
}

export async function getUserDashboard(req, res, next) {
  try {
    const [
      user,
      recentReports,
      myReports,
      volunteer,
      recentLostFound,
      myLostFoundCount,
      communityCounts
    ] = await Promise.all([
      User.findById(req.user._id).select("-password"),
      EmergencyReport.find({ status: { $ne: "Rejected" } })
        .sort({ createdAt: -1 })
        .limit(6)
        .populate("reportedBy", "name role"),
      EmergencyReport.find({ reportedBy: req.user._id }).sort({ createdAt: -1 }).limit(5),
      Volunteer.findOne({ user: req.user._id }),
      LostFound.find().sort({ createdAt: -1 }).limit(6).populate("postedBy", "name"),
      LostFound.countDocuments({ postedBy: req.user._id }),
      Promise.all([
        EmergencyReport.countDocuments({ status: { $in: ["Verified", "In Progress"] } }),
        Volunteer.countDocuments({ applicationStatus: "Approved" }),
        LostFound.countDocuments({ status: { $ne: "Recovered" } })
      ])
    ]);

    let assignedEmergencies = [];
    if (volunteer && volunteer.applicationStatus === "Approved") {
      assignedEmergencies = await EmergencyReport.find({ assignedVolunteers: volunteer._id })
        .sort({ createdAt: -1 })
        .limit(5);
    }

    const myReportsTotal = await EmergencyReport.countDocuments({ reportedBy: req.user._id });
    const myResolvedReports = await EmergencyReport.countDocuments({
      reportedBy: req.user._id,
      status: "Resolved"
    });

    res.json({
      user,
      volunteer,
      assignedEmergencies,
      recentReports,
      myReports,
      recentLostFound: recentLostFound.map((item) => ({
        _id: item._id,
        title: item.title,
        type: item.type,
        category: item.category,
        location: item.location,
        status: item.status,
        date: item.date,
        createdAt: item.createdAt,
        postedByName: item.postedBy?.name || "Community Member"
      })),
      activitySummary: {
        myReportsTotal,
        myResolvedReports,
        myLostFoundCount,
        volunteerStatus: volunteer ? volunteer.applicationStatus : "Not Applied",
        activeCommunityEmergencies: communityCounts[0],
        activeVolunteers: communityCounts[1],
        openLostFoundNotices: communityCounts[2]
      }
    });
  } catch (error) {
    next(error);
  }
}
