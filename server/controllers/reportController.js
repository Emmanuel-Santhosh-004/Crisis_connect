import EmergencyReport, {
  EMERGENCY_CATEGORIES,
  EMERGENCY_SEVERITIES
} from "../models/EmergencyReport.js";
import Volunteer from "../models/Volunteer.js";
import { cleanText, isValidObjectId, isValidPhone, maskContact, parseCoordinates } from "../utils/validators.js";
import { deleteUploadedFile } from "../middleware/uploadMiddleware.js";
import { broadcastEvent, notifyAdmins, notifyUsers } from "../utils/realtime.js";

function serializeReport(report, currentUser, myVolunteerId = null) {
  const obj = report.toObject ? report.toObject() : { ...report };
  const isOwner =
    currentUser &&
    (obj.reportedBy?._id?.toString() === currentUser.userId ||
      obj.reportedBy?.toString() === currentUser.userId);
  const isAdmin = currentUser?.role === "admin";
  const isAssignedVolunteer = Boolean(
    myVolunteerId &&
      Array.isArray(obj.assignedVolunteers) &&
      obj.assignedVolunteers.some((v) => (v?._id?.toString() || v?.toString()) === myVolunteerId)
  );

  if (!currentUser) {
    obj.contactInfo = maskContact(obj.contactInfo);
    obj.contactHidden = true;
  } else {
    obj.contactHidden = false;
  }

  obj.canEdit = Boolean((isOwner || isAdmin) && (isAdmin || obj.status === "Pending"));
  obj.canPostUpdate = Boolean(isOwner || isAdmin || isAssignedVolunteer);
  obj.isAssignedVolunteer = isAssignedVolunteer;
  return obj;
}

export async function getReports(req, res, next) {
  try {
    const { q, category, severity, status, location, mine, page = 1, limit = 24 } = req.query;
    const filter = {};

    if (category && category !== "All") filter.category = category;
    if (severity && severity !== "All") filter.severity = severity;
    if (status && status !== "All") filter.status = status;
    if (location) filter.location = { $regex: cleanText(location, 100), $options: "i" };
    if (mine === "true" && req.user) filter.reportedBy = req.user._id;

    if (q) {
      const regex = { $regex: cleanText(q, 100), $options: "i" };
      filter.$or = [{ title: regex }, { description: regex }, { location: regex }, { category: regex }];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(Math.max(1, Number(limit) || 24), 100);
    const skip = (pageNum - 1) * limitNum;

    const [reports, total] = await Promise.all([
      EmergencyReport.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate("reportedBy", "name role")
        .populate("assignedVolunteers", "fullName category organization location applicationStatus"),
      EmergencyReport.countDocuments(filter)
    ]);

    res.json({
      reports: reports.map((r) => serializeReport(r, req.user)),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum))
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function getReportById(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid emergency report ID" });
    }

    const [report, myVol] = await Promise.all([
      EmergencyReport.findById(req.params.id)
        .populate("reportedBy", "name email role")
        .populate("assignedVolunteers", "fullName category organization location phone applicationStatus"),
      req.user ? Volunteer.findOne({ user: req.user._id }).select("_id") : null
    ]);

    if (!report) {
      return res.status(404).json({ message: "Emergency report not found" });
    }

    res.json({ report: serializeReport(report, req.user, myVol?._id?.toString() || null) });
  } catch (error) {
    next(error);
  }
}

export async function createReport(req, res, next) {
  try {
    const {
      title,
      category,
      description,
      location,
      coordinates,
      lat,
      lng,
      latitude,
      longitude,
      incidentDate,
      severity,
      contactInfo
    } = req.body;

    if (!title || !category || !description || !location || !contactInfo) {
      return res.status(400).json({
        message: "Title, category, description, location, and 10-digit contact number are required"
      });
    }
    if (!isValidPhone(String(contactInfo))) {
      return res.status(400).json({
        message: "Contact phone number must contain only digits and be exactly 10 digits"
      });
    }
    if (!EMERGENCY_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: "Invalid emergency category" });
    }
    if (severity && !EMERGENCY_SEVERITIES.includes(severity)) {
      return res.status(400).json({ message: "Invalid severity level" });
    }

    const imagePath = req.file ? `/uploads/${req.file.filename}` : "";
    const parsedCoords = parseCoordinates(coordinates, lat ?? latitude, lng ?? longitude);

    const report = await EmergencyReport.create({
      title: cleanText(title, 160),
      category,
      description: cleanText(description, 2500),
      location: cleanText(location, 200),
      coordinates: parsedCoords || { lat: null, lng: null },
      incidentDate: incidentDate ? new Date(incidentDate) : new Date(),
      severity: severity || "Medium",
      status: "Pending",
      contactInfo: String(contactInfo).trim(),
      image: imagePath,
      reportedBy: req.user._id,
      timeline: [
        {
          authorName: req.user.name,
          authorRole: req.user.role,
          note: "Emergency report submitted and awaiting verification.",
          statusSnapshot: "Pending"
        }
      ]
    });

    const populated = await EmergencyReport.findById(report._id).populate("reportedBy", "name role");

    broadcastEvent("report:created", {
      id: report._id,
      title: report.title,
      severity: report.severity,
      category: report.category
    });

    await notifyAdmins({
      type: "emergency",
      title: `New ${report.severity} ${report.category} Report`,
      message: `${report.title} at ${report.location} (by ${req.user.name})`,
      link: `/emergencies/${report._id}`
    });

    res.status(201).json({
      message: "Emergency report submitted successfully",
      report: serializeReport(populated, req.user)
    });
  } catch (error) {
    next(error);
  }
}

export async function updateReport(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid emergency report ID" });
    }

    const report = await EmergencyReport.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ message: "Emergency report not found" });
    }

    const isOwner = report.reportedBy.toString() === req.user.userId;
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "You are not authorized to edit this report" });
    }
    if (!isAdmin && report.status !== "Pending") {
      return res.status(400).json({ message: "Only Pending reports can be edited by the submitter" });
    }

    const { title, category, description, location, coordinates, lat, lng, latitude, longitude, incidentDate, severity, contactInfo } = req.body;

    if (category && !EMERGENCY_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: "Invalid emergency category" });
    }
    if (severity && !EMERGENCY_SEVERITIES.includes(severity)) {
      return res.status(400).json({ message: "Invalid severity level" });
    }
    if (contactInfo !== undefined && !isValidPhone(String(contactInfo))) {
      return res.status(400).json({ message: "Contact phone number must be exactly 10 digits" });
    }

    if (title !== undefined) report.title = cleanText(title, 160);
    if (category !== undefined) report.category = category;
    if (description !== undefined) report.description = cleanText(description, 2500);
    if (location !== undefined) report.location = cleanText(location, 200);
    const parsedCoords = parseCoordinates(coordinates, lat ?? latitude, lng ?? longitude);
    if (parsedCoords) report.coordinates = parsedCoords;
    if (incidentDate !== undefined) report.incidentDate = new Date(incidentDate);
    if (severity !== undefined) report.severity = severity;
    if (contactInfo !== undefined) report.contactInfo = String(contactInfo).trim();
    if (req.file) {
      deleteUploadedFile(report.image);
      report.image = `/uploads/${req.file.filename}`;
    }

    await report.save();
    const populated = await EmergencyReport.findById(report._id)
      .populate("reportedBy", "name role")
      .populate("assignedVolunteers", "fullName category organization location applicationStatus");

    broadcastEvent("report:updated", { id: report._id, status: report.status });
    res.json({
      message: "Emergency report updated successfully",
      report: serializeReport(populated, req.user)
    });
  } catch (error) {
    next(error);
  }
}

export async function addFieldUpdate(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid emergency report ID" });
    }

    const [report, myVol] = await Promise.all([
      EmergencyReport.findById(req.params.id),
      Volunteer.findOne({ user: req.user._id }).select("_id")
    ]);
    if (!report) return res.status(404).json({ message: "Emergency report not found" });

    const isOwner = report.reportedBy.toString() === req.user.userId;
    const isAdmin = req.user.role === "admin";
    const isAssigned = Boolean(
      myVol && report.assignedVolunteers.some((v) => v.toString() === myVol._id.toString())
    );

    if (!isOwner && !isAdmin && !isAssigned) {
      return res.status(403).json({ message: "Only the reporter, assigned volunteers, or admin can post updates" });
    }

    const note = cleanText(req.body.note, 800);
    if (!note) {
      return res.status(400).json({ message: "Update note cannot be empty" });
    }

    const requestedStatus = req.body.status;
    if (requestedStatus && (isAdmin || isAssigned)) {
      const allowedByVol = ["In Progress", "Resolved"];
      if (isAdmin || allowedByVol.includes(requestedStatus)) {
        report.status = requestedStatus;
      }
    }

    report.timeline.push({
      authorName: req.user.name,
      authorRole: req.user.role,
      note,
      statusSnapshot: report.status
    });

    await report.save();
    const populated = await EmergencyReport.findById(report._id)
      .populate("reportedBy", "name email role")
      .populate("assignedVolunteers", "fullName category organization location phone applicationStatus");

    broadcastEvent("report:updated", { id: report._id, status: report.status });
    await notifyUsers([report.reportedBy], {
      type: "emergency",
      title: `Field Update: ${report.title}`,
      message: `${req.user.name}: ${note}`,
      link: `/emergencies/${report._id}`
    });

    res.status(201).json({
      message: "Field update posted",
      report: serializeReport(populated, req.user, myVol?._id?.toString() || null)
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteReport(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid emergency report ID" });
    }

    const report = await EmergencyReport.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ message: "Emergency report not found" });
    }

    const isOwner = report.reportedBy.toString() === req.user.userId;
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "You are not authorized to delete this report" });
    }
    if (!isAdmin && report.status !== "Pending") {
      return res.status(400).json({ message: "Only Pending reports can be deleted by the submitter" });
    }

    deleteUploadedFile(report.image);
    await report.deleteOne();
    broadcastEvent("report:updated", { id: req.params.id, deleted: true });
    res.json({ message: "Emergency report deleted successfully" });
  } catch (error) {
    next(error);
  }
}
