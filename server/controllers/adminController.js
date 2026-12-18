import User from "../models/User.js";
import EmergencyReport, {
  EMERGENCY_CATEGORIES,
  EMERGENCY_SEVERITIES,
  EMERGENCY_STATUSES
} from "../models/EmergencyReport.js";
import Volunteer, { VOLUNTEER_CATEGORIES, VOLUNTEER_STATUSES } from "../models/Volunteer.js";
import LostFound, {
  LOST_FOUND_CATEGORIES,
  LOST_FOUND_STATUSES,
  LOST_FOUND_TYPES
} from "../models/LostFound.js";
import AdminActivity from "../models/AdminActivity.js";
import { cleanText, isValidEmail, isValidObjectId, isValidPhone, normalizeSkills, parseCoordinates } from "../utils/validators.js";
import { logAdminActivity } from "../utils/logAdminActivity.js";
import { deleteUploadedFile } from "../middleware/uploadMiddleware.js";
import { broadcastEvent, notifyUsers } from "../utils/realtime.js";

const VALID_ROLES = ["user", "ncc_volunteer", "nss_volunteer", "admin"];
const VALID_USER_STATUS = ["active", "suspended"];

export async function getAdminOverview(_req, res, next) {
  try {
    const [
      totalUsers,
      totalReports,
      pendingReports,
      verifiedReports,
      inProgressReports,
      resolvedReports,
      totalVolunteers,
      approvedVolunteers,
      pendingVolunteers,
      totalLostFound,
      recoveredLostFound,
      reportsByCategory,
      reportsBySeverity,
      volunteersByCategory,
      recentActivities
    ] = await Promise.all([
      User.countDocuments(),
      EmergencyReport.countDocuments(),
      EmergencyReport.countDocuments({ status: "Pending" }),
      EmergencyReport.countDocuments({ status: "Verified" }),
      EmergencyReport.countDocuments({ status: "In Progress" }),
      EmergencyReport.countDocuments({ status: "Resolved" }),
      Volunteer.countDocuments(),
      Volunteer.countDocuments({ applicationStatus: "Approved" }),
      Volunteer.countDocuments({ applicationStatus: "Pending" }),
      LostFound.countDocuments(),
      LostFound.countDocuments({ status: "Recovered" }),
      EmergencyReport.aggregate([
        { $group: { _id: "$category", count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      EmergencyReport.aggregate([
        { $group: { _id: "$severity", count: { $sum: 1 } } }
      ]),
      Volunteer.aggregate([
        { $group: { _id: "$category", count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      AdminActivity.find()
        .sort({ createdAt: -1 })
        .limit(8)
        .populate("admin", "name email")
    ]);

    res.json({
      stats: {
        totalUsers,
        totalReports,
        pendingReports,
        verifiedReports,
        inProgressReports,
        resolvedReports,
        totalVolunteers,
        approvedVolunteers,
        pendingVolunteers,
        totalLostFound,
        recoveredLostFound
      },
      charts: {
        reportsByCategory,
        reportsBySeverity,
        volunteersByCategory
      },
      recentActivities
    });
  } catch (error) {
    next(error);
  }
}

/* ==================== A. USER MANAGEMENT ==================== */

export async function getAdminUsers(req, res, next) {
  try {
    const { q, role, status } = req.query;
    const filter = {};
    if (role && role !== "All") filter.role = role;
    if (status && status !== "All") filter.status = status;
    if (q) {
      const regex = { $regex: cleanText(q, 100), $options: "i" };
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const users = await User.find(filter).select("-password").sort({ createdAt: -1 });
    res.json({ users });
  } catch (error) {
    next(error);
  }
}

export async function getAdminUserById(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    const [reports, volunteer, lostFound] = await Promise.all([
      EmergencyReport.find({ reportedBy: user._id }).sort({ createdAt: -1 }),
      Volunteer.findOne({ user: user._id }),
      LostFound.find({ postedBy: user._id }).sort({ createdAt: -1 })
    ]);

    res.json({ user, reports, volunteer, lostFound });
  } catch (error) {
    next(error);
  }
}

export async function updateAdminUser(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const targetUser = await User.findById(req.params.id);
    if (!targetUser) return res.status(404).json({ message: "User not found" });

    const { name, email, phone, location, role, status } = req.body;

    if (email && !isValidEmail(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }
    if (role && !VALID_ROLES.includes(role)) {
      return res.status(400).json({ message: "Invalid user role" });
    }
    if (status && !VALID_USER_STATUS.includes(status)) {
      return res.status(400).json({ message: "Invalid user status" });
    }

    const isSelf = targetUser._id.toString() === req.user.userId;
    if (isSelf && role && role !== "admin") {
      return res.status(400).json({ message: "You cannot remove your own administrator role" });
    }
    if (isSelf && status === "suspended") {
      return res.status(400).json({ message: "You cannot suspend your own administrator account" });
    }

    if (
      targetUser.role === "admin" &&
      targetUser.status === "active" &&
      ((role && role !== "admin") || status === "suspended")
    ) {
      const activeAdmins = await User.countDocuments({ role: "admin", status: "active" });
      if (activeAdmins <= 1) {
        return res.status(400).json({ message: "Cannot demote or suspend the last active administrator" });
      }
    }

    if (email && email.toLowerCase().trim() !== targetUser.email) {
      const exists = await User.findOne({ email: email.toLowerCase().trim() });
      if (exists) return res.status(409).json({ message: "Email already in use by another user" });
      targetUser.email = email.toLowerCase().trim();
    }

    if (name !== undefined) targetUser.name = cleanText(name, 120);
    if (phone !== undefined) targetUser.phone = cleanText(phone, 40);
    if (location !== undefined) targetUser.location = cleanText(location, 160);
    if (role !== undefined) targetUser.role = role;
    if (status !== undefined) targetUser.status = status;

    await targetUser.save();

    await logAdminActivity({
      adminId: req.user._id,
      action: "USER_UPDATED",
      description: `Updated user ${targetUser.email} (role: ${targetUser.role}, status: ${targetUser.status})`,
      targetModel: "User",
      relatedRecord: targetUser._id
    });

    res.json({ message: "User updated successfully", user: targetUser });
  } catch (error) {
    next(error);
  }
}

export async function deleteAdminUser(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const targetUser = await User.findById(req.params.id);
    if (!targetUser) return res.status(404).json({ message: "User not found" });

    if (targetUser._id.toString() === req.user.userId) {
      return res.status(400).json({ message: "You cannot delete your own administrator account" });
    }

    if (targetUser.role === "admin" && targetUser.status === "active") {
      const activeAdmins = await User.countDocuments({ role: "admin", status: "active" });
      if (activeAdmins <= 1) {
        return res.status(400).json({ message: "Cannot delete the last active administrator" });
      }
    }

    await Volunteer.deleteOne({ user: targetUser._id });
    await targetUser.deleteOne();

    await logAdminActivity({
      adminId: req.user._id,
      action: "USER_DELETED",
      description: `Deleted user account ${targetUser.name} (${targetUser.email})`,
      targetModel: "User",
      relatedRecord: targetUser._id
    });

    res.json({ message: "User deleted successfully" });
  } catch (error) {
    next(error);
  }
}

/* ==================== B. EMERGENCY MANAGEMENT ==================== */

export async function getAdminReports(req, res, next) {
  try {
    const { q, category, severity, status, location } = req.query;
    const filter = {};
    if (category && category !== "All") filter.category = category;
    if (severity && severity !== "All") filter.severity = severity;
    if (status && status !== "All") filter.status = status;
    if (location) filter.location = { $regex: cleanText(location, 100), $options: "i" };
    if (q) {
      const regex = { $regex: cleanText(q, 100), $options: "i" };
      filter.$or = [{ title: regex }, { description: regex }, { location: regex }];
    }

    const reports = await EmergencyReport.find(filter)
      .sort({ createdAt: -1 })
      .populate("reportedBy", "name email role")
      .populate("assignedVolunteers", "fullName category phone organization applicationStatus");

    res.json({ reports });
  } catch (error) {
    next(error);
  }
}

export async function createAdminReport(req, res, next) {
  try {
    const {
      title,
      category,
      description,
      location,
      incidentDate,
      severity,
      status,
      contactInfo,
      adminNotes
    } = req.body;

    if (!title || !category || !description || !location || !contactInfo) {
      return res.status(400).json({
        message: "Title, category, description, location, and contact information are required"
      });
    }
    if (!EMERGENCY_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: "Invalid emergency category" });
    }
    if (severity && !EMERGENCY_SEVERITIES.includes(severity)) {
      return res.status(400).json({ message: "Invalid severity level" });
    }
    if (status && !EMERGENCY_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const report = await EmergencyReport.create({
      title: cleanText(title, 160),
      category,
      description: cleanText(description, 2500),
      location: cleanText(location, 200),
      incidentDate: incidentDate ? new Date(incidentDate) : new Date(),
      severity: severity || "Medium",
      status: status || "Verified",
      contactInfo: cleanText(contactInfo, 160),
      adminNotes: cleanText(adminNotes || "", 500),
      image: req.file ? `/uploads/${req.file.filename}` : "",
      reportedBy: req.user._id
    });

    await logAdminActivity({
      adminId: req.user._id,
      action: "EMERGENCY_CREATED",
      description: `Created emergency report "${report.title}" (${report.severity})`,
      targetModel: "EmergencyReport",
      relatedRecord: report._id
    });

    const populated = await EmergencyReport.findById(report._id).populate("reportedBy", "name email");
    res.status(201).json({ message: "Emergency report created", report: populated });
  } catch (error) {
    next(error);
  }
}

export async function updateAdminReport(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid report ID" });
    }

    const report = await EmergencyReport.findById(req.params.id);
    if (!report) return res.status(404).json({ message: "Emergency report not found" });

    const {
      title,
      category,
      description,
      location,
      incidentDate,
      severity,
      status,
      contactInfo,
      adminNotes,
      assignedVolunteers
    } = req.body;

    if (category && !EMERGENCY_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: "Invalid category" });
    }
    if (severity && !EMERGENCY_SEVERITIES.includes(severity)) {
      return res.status(400).json({ message: "Invalid severity" });
    }
    if (status && !EMERGENCY_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    if (title !== undefined) report.title = cleanText(title, 160);
    if (category !== undefined) report.category = category;
    if (description !== undefined) report.description = cleanText(description, 2500);
    if (location !== undefined) report.location = cleanText(location, 200);
    if (incidentDate !== undefined) report.incidentDate = new Date(incidentDate);
    if (severity !== undefined) report.severity = severity;
    if (status !== undefined) report.status = status;
    if (contactInfo !== undefined) report.contactInfo = cleanText(contactInfo, 160);
    if (adminNotes !== undefined) report.adminNotes = cleanText(adminNotes, 500);
    if (Array.isArray(assignedVolunteers)) {
      report.assignedVolunteers = assignedVolunteers.filter(isValidObjectId);
    }
    if (req.file) report.image = `/uploads/${req.file.filename}`;

    await report.save();

    await logAdminActivity({
      adminId: req.user._id,
      action: "EMERGENCY_UPDATED",
      description: `Updated emergency report "${report.title}" (status: ${report.status}, severity: ${report.severity})`,
      targetModel: "EmergencyReport",
      relatedRecord: report._id
    });

    const populated = await EmergencyReport.findById(report._id)
      .populate("reportedBy", "name email")
      .populate("assignedVolunteers", "fullName category phone organization applicationStatus");

    res.json({ message: "Emergency report updated", report: populated });
  } catch (error) {
    next(error);
  }
}

export async function updateReportStatus(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid report ID" });
    }

    const report = await EmergencyReport.findById(req.params.id);
    if (!report) return res.status(404).json({ message: "Emergency report not found" });

    const { status, severity, adminNotes } = req.body;
    if (status && !EMERGENCY_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    if (severity && !EMERGENCY_SEVERITIES.includes(severity)) {
      return res.status(400).json({ message: "Invalid severity" });
    }

    if (status) report.status = status;
    if (severity) report.severity = severity;
    if (adminNotes !== undefined) report.adminNotes = cleanText(adminNotes, 500);
    report.timeline.push({
      author: req.user._id,
      authorName: req.user.name,
      authorRole: "admin",
      note: `Status updated to ${report.status} (Severity: ${report.severity}).`,
      statusSnapshot: report.status
    });

    await report.save();

    const actionName =
      status === "Verified"
        ? "EMERGENCY_VERIFIED"
        : status === "Rejected"
        ? "EMERGENCY_REJECTED"
        : "EMERGENCY_STATUS_UPDATED";

    await logAdminActivity({
      adminId: req.user._id,
      action: actionName,
      description: `Changed "${report.title}" status to ${report.status} (severity: ${report.severity})`,
      targetModel: "EmergencyReport",
      relatedRecord: report._id
    });

    await notifyUsers([report.reportedBy], {
      type: "emergency",
      title: `Emergency ${report.status}: ${report.title}`,
      message: `An administrator set your report status to ${report.status}.`,
      link: `/emergencies/${report._id}`
    });
    broadcastEvent("report:updated", { id: report._id, status: report.status });

    const populated = await EmergencyReport.findById(report._id)
      .populate("reportedBy", "name email")
      .populate("assignedVolunteers", "fullName category phone organization applicationStatus");

    res.json({ message: "Emergency status updated", report: populated });
  } catch (error) {
    next(error);
  }
}

export async function assignVolunteersToReport(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid report ID" });
    }

    const report = await EmergencyReport.findById(req.params.id);
    if (!report) return res.status(404).json({ message: "Emergency report not found" });

    const { volunteerIds } = req.body;
    if (!Array.isArray(volunteerIds)) {
      return res.status(400).json({ message: "volunteerIds array is required" });
    }

    const validIds = volunteerIds.filter(isValidObjectId);
    const approvedVolunteers = await Volunteer.find({
      _id: { $in: validIds },
      applicationStatus: "Approved"
    }).select("_id user fullName");

    report.assignedVolunteers = approvedVolunteers.map((v) => v._id);
    if (approvedVolunteers.length > 0 && report.status === "Verified") {
      report.status = "In Progress";
    }
    report.timeline.push({
      author: req.user._id,
      authorName: req.user.name,
      authorRole: "admin",
      note: `Assigned ${approvedVolunteers.length} approved volunteer(s) for field response.`,
      statusSnapshot: report.status
    });
    await report.save();

    await logAdminActivity({
      adminId: req.user._id,
      action: "VOLUNTEERS_ASSIGNED",
      description: `Assigned ${approvedVolunteers.length} volunteer(s) to "${report.title}"`,
      targetModel: "EmergencyReport",
      relatedRecord: report._id
    });

    await notifyUsers(
      [report.reportedBy, ...approvedVolunteers.map((v) => v.user)],
      {
        type: "volunteer",
        title: `Dispatch Assigned: ${report.title}`,
        message: `${approvedVolunteers.length} volunteer(s) assigned at ${report.location}.`,
        link: `/emergencies/${report._id}`
      }
    );
    broadcastEvent("report:updated", { id: report._id, status: report.status });

    const populated = await EmergencyReport.findById(report._id)
      .populate("reportedBy", "name email")
      .populate("assignedVolunteers", "fullName category phone organization applicationStatus");

    res.json({ message: "Volunteers assigned successfully", report: populated });
  } catch (error) {
    next(error);
  }
}

export async function deleteAdminReport(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid report ID" });
    }

    const report = await EmergencyReport.findById(req.params.id);
    if (!report) return res.status(404).json({ message: "Emergency report not found" });

    const title = report.title;
    if (report.image) deleteUploadedFile(report.image);
    for (const entry of report.timeline || []) {
      if (entry.image) deleteUploadedFile(entry.image);
    }
    await report.deleteOne();
    broadcastEvent("report:updated", { id: req.params.id, deleted: true });

    await logAdminActivity({
      adminId: req.user._id,
      action: "EMERGENCY_DELETED",
      description: `Deleted emergency report "${title}"`,
      targetModel: "EmergencyReport",
      relatedRecord: report._id
    });

    res.json({ message: "Emergency report deleted successfully" });
  } catch (error) {
    next(error);
  }
}

/* ==================== C. VOLUNTEER MANAGEMENT ==================== */

export async function getAdminVolunteers(req, res, next) {
  try {
    const { q, category, status } = req.query;
    const filter = {};
    if (category && category !== "All") filter.category = category;
    if (status && status !== "All") filter.applicationStatus = status;
    if (q) {
      const regex = { $regex: cleanText(q, 100), $options: "i" };
      filter.$or = [{ fullName: regex }, { email: regex }, { organization: regex }, { location: regex }];
    }

    const volunteers = await Volunteer.find(filter)
      .sort({ createdAt: -1 })
      .populate("user", "name email role status")
      .populate("reviewedBy", "name");

    const assignments = await EmergencyReport.aggregate([
      { $unwind: "$assignedVolunteers" },
      { $group: { _id: "$assignedVolunteers", count: { $sum: 1 } } }
    ]);
    const assignmentMap = Object.fromEntries(assignments.map((a) => [a._id.toString(), a.count]));

    const enriched = volunteers.map((v) => ({
      ...v.toObject(),
      assignedEmergenciesCount: assignmentMap[v._id.toString()] || 0
    }));

    res.json({ volunteers: enriched });
  } catch (error) {
    next(error);
  }
}

export async function updateVolunteerStatus(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid volunteer ID" });
    }

    const { applicationStatus } = req.body;
    if (!VOLUNTEER_STATUSES.includes(applicationStatus)) {
      return res.status(400).json({ message: "Invalid volunteer application status" });
    }

    const volunteer = await Volunteer.findById(req.params.id);
    if (!volunteer) return res.status(404).json({ message: "Volunteer record not found" });

    volunteer.applicationStatus = applicationStatus;
    volunteer.reviewedBy = req.user._id;
    volunteer.reviewedAt = new Date();
    await volunteer.save();

    if (applicationStatus === "Approved") {
      const user = await User.findById(volunteer.user);
      if (user && user.role !== "admin") {
        if (volunteer.category === "NCC") user.role = "ncc_volunteer";
        else if (volunteer.category === "NSS") user.role = "nss_volunteer";
        await user.save();
      }
    }

    await logAdminActivity({
      adminId: req.user._id,
      action: applicationStatus === "Approved" ? "VOLUNTEER_APPROVED" : "VOLUNTEER_STATUS_UPDATED",
      description: `Set volunteer ${volunteer.fullName} (${volunteer.category}) to ${applicationStatus}`,
      targetModel: "Volunteer",
      relatedRecord: volunteer._id
    });

    await notifyUsers([volunteer.user], {
      type: "volunteer",
      title: `Volunteer Application ${applicationStatus}`,
      message: `Your ${volunteer.category} volunteer registration is now ${applicationStatus}.`,
      link: "/volunteers"
    });
    broadcastEvent("volunteer:updated", { id: volunteer._id, status: applicationStatus });

    const populated = await Volunteer.findById(volunteer._id)
      .populate("user", "name email role status")
      .populate("reviewedBy", "name");

    res.json({ message: `Volunteer application ${applicationStatus.toLowerCase()}`, volunteer: populated });
  } catch (error) {
    next(error);
  }
}

export async function updateAdminVolunteer(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid volunteer ID" });
    }

    const volunteer = await Volunteer.findById(req.params.id);
    if (!volunteer) return res.status(404).json({ message: "Volunteer record not found" });

    const {
      fullName,
      email,
      phone,
      category,
      organization,
      location,
      skills,
      availability,
      description,
      applicationStatus
    } = req.body;

    if (email && !isValidEmail(email)) return res.status(400).json({ message: "Invalid email" });
    if (phone !== undefined && !isValidPhone(String(phone))) {
      return res.status(400).json({ message: "Phone number must contain only digits and be exactly 10 digits" });
    }
    if (category && !VOLUNTEER_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: "Invalid category" });
    }
    if (applicationStatus && !VOLUNTEER_STATUSES.includes(applicationStatus)) {
      return res.status(400).json({ message: "Invalid application status" });
    }

    if (fullName !== undefined) volunteer.fullName = cleanText(fullName, 120);
    if (email !== undefined) volunteer.email = email.toLowerCase().trim();
    if (phone !== undefined) volunteer.phone = cleanText(phone, 40);
    if (category !== undefined) volunteer.category = category;
    if (organization !== undefined) volunteer.organization = cleanText(organization, 180);
    if (location !== undefined) volunteer.location = cleanText(location, 180);
    if (skills !== undefined) volunteer.skills = normalizeSkills(skills);
    if (availability !== undefined) volunteer.availability = cleanText(availability, 160);
    if (description !== undefined) volunteer.description = cleanText(description, 1500);
    if (applicationStatus !== undefined) {
      volunteer.applicationStatus = applicationStatus;
      volunteer.reviewedBy = req.user._id;
      volunteer.reviewedAt = new Date();
    }

    await volunteer.save();

    await logAdminActivity({
      adminId: req.user._id,
      action: "VOLUNTEER_UPDATED",
      description: `Updated volunteer profile for ${volunteer.fullName}`,
      targetModel: "Volunteer",
      relatedRecord: volunteer._id
    });

    const populated = await Volunteer.findById(volunteer._id)
      .populate("user", "name email role status")
      .populate("reviewedBy", "name");

    res.json({ message: "Volunteer updated successfully", volunteer: populated });
  } catch (error) {
    next(error);
  }
}

export async function deleteAdminVolunteer(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid volunteer ID" });
    }

    const volunteer = await Volunteer.findById(req.params.id);
    if (!volunteer) return res.status(404).json({ message: "Volunteer record not found" });

    await EmergencyReport.updateMany(
      { assignedVolunteers: volunteer._id },
      { $pull: { assignedVolunteers: volunteer._id } }
    );

    const name = volunteer.fullName;
    await volunteer.deleteOne();

    await logAdminActivity({
      adminId: req.user._id,
      action: "VOLUNTEER_DELETED",
      description: `Removed volunteer registration for ${name}`,
      targetModel: "Volunteer",
      relatedRecord: volunteer._id
    });

    res.json({ message: "Volunteer removed successfully" });
  } catch (error) {
    next(error);
  }
}

/* ==================== D. LOST AND FOUND MANAGEMENT ==================== */

export async function getAdminLostFound(req, res, next) {
  try {
    const { q, type, category, status } = req.query;
    const filter = {};
    if (type && type !== "All") filter.type = type;
    if (category && category !== "All") filter.category = category;
    if (status && status !== "All") filter.status = status;
    if (q) {
      const regex = { $regex: cleanText(q, 100), $options: "i" };
      filter.$or = [{ title: regex }, { description: regex }, { location: regex }];
    }

    const items = await LostFound.find(filter)
      .sort({ createdAt: -1 })
      .populate("postedBy", "name email");

    res.json({ items });
  } catch (error) {
    next(error);
  }
}

export async function createAdminLostFound(req, res, next) {
  try {
    const { title, type, category, description, location, coordinates, lat, lng, date, contact, verificationHint, status } = req.body;
    if (!title || !type || !category || !description || !location || !contact) {
      return res.status(400).json({ message: "All required notice fields must be provided" });
    }
    if (!isValidPhone(String(contact))) {
      return res.status(400).json({ message: "Contact phone number must be exactly 10 digits" });
    }
    if (!LOST_FOUND_TYPES.includes(type) || !LOST_FOUND_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: "Invalid type or category" });
    }
    if (status && !LOST_FOUND_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const parsedCoords = parseCoordinates(coordinates, lat, lng);

    const item = await LostFound.create({
      title: cleanText(title, 160),
      type,
      category,
      description: cleanText(description, 2000),
      location: cleanText(location, 200),
      coordinates: parsedCoords || { lat: null, lng: null },
      date: date ? new Date(date) : new Date(),
      contact: String(contact).trim(),
      verificationHint: cleanText(verificationHint || "", 300),
      status: status || "Active",
      image: req.file ? `/uploads/${req.file.filename}` : "",
      postedBy: req.user._id
    });

    await logAdminActivity({
      adminId: req.user._id,
      action: "LOST_FOUND_CREATED",
      description: `Created ${item.type} notice "${item.title}"`,
      targetModel: "LostFound",
      relatedRecord: item._id
    });

    res.status(201).json({ message: "Lost & Found notice created", item });
  } catch (error) {
    next(error);
  }
}

export async function updateAdminLostFound(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid notice ID" });
    }

    const item = await LostFound.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Notice not found" });

    const { title, type, category, description, location, date, contact, verificationHint, status } = req.body;
    if (type && !LOST_FOUND_TYPES.includes(type)) return res.status(400).json({ message: "Invalid type" });
    if (category && !LOST_FOUND_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: "Invalid category" });
    }
    if (status && !LOST_FOUND_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    if (contact !== undefined && !isValidPhone(String(contact))) {
      return res.status(400).json({ message: "Contact phone number must be exactly 10 digits" });
    }

    if (title !== undefined) item.title = cleanText(title, 160);
    if (type !== undefined) item.type = type;
    if (category !== undefined) item.category = category;
    if (description !== undefined) item.description = cleanText(description, 2000);
    if (location !== undefined) item.location = cleanText(location, 200);
    if (date !== undefined) item.date = new Date(date);
    if (contact !== undefined) item.contact = cleanText(contact, 160);
    if (verificationHint !== undefined) item.verificationHint = cleanText(verificationHint, 300);
    if (status !== undefined) {
      item.status = status;
      if (status === "Recovered" && !item.recoveredAt) item.recoveredAt = new Date();
    }
    if (req.file) item.image = `/uploads/${req.file.filename}`;

    await item.save();

    await logAdminActivity({
      adminId: req.user._id,
      action: "LOST_FOUND_UPDATED",
      description: `Updated ${item.type} notice "${item.title}" (status: ${item.status})`,
      targetModel: "LostFound",
      relatedRecord: item._id
    });

    const populated = await LostFound.findById(item._id).populate("postedBy", "name email");
    res.json({ message: "Notice updated successfully", item: populated });
  } catch (error) {
    next(error);
  }
}

export async function deleteAdminLostFound(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid notice ID" });
    }

    const item = await LostFound.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Notice not found" });

    const title = item.title;
    if (item.image) deleteUploadedFile(item.image);
    await item.deleteOne();
    broadcastEvent("lostfound:updated", { id: req.params.id, deleted: true });

    await logAdminActivity({
      adminId: req.user._id,
      action: "LOST_FOUND_DELETED",
      description: `Deleted Lost & Found notice "${title}"`,
      targetModel: "LostFound",
      relatedRecord: item._id
    });

    res.json({ message: "Notice deleted successfully" });
  } catch (error) {
    next(error);
  }
}

/* ==================== E. ADMIN ACTIVITY LOG ==================== */

export async function getAdminActivities(req, res, next) {
  try {
    const { limit = 50, targetModel } = req.query;
    const filter = {};
    if (targetModel && targetModel !== "All") filter.targetModel = targetModel;

    const activities = await AdminActivity.find(filter)
      .sort({ createdAt: -1 })
      .limit(Math.min(Number(limit) || 50, 200))
      .populate("admin", "name email");

    res.json({ activities });
  } catch (error) {
    next(error);
  }
}
