import Volunteer, { VOLUNTEER_CATEGORIES } from "../models/Volunteer.js";
import EmergencyReport from "../models/EmergencyReport.js";
import { cleanText, isValidGmail, isValidPhone, normalizeSkills } from "../utils/validators.js";

const VOLUNTEER_UNITS = [
  {
    category: "NCC",
    summary: "National Cadet Corps cadets supporting logistics, crowd safety, and disaster relief."
  },
  {
    category: "NSS",
    summary: "National Service Scheme volunteers coordinating shelter aid, food kits, and outreach."
  },
  {
    category: "Scouts and Guides",
    summary: "Trained youth responders assisting with first aid, camp setup, and evacuation guidance."
  },
  {
    category: "Junior Red Cross (JRC)",
    summary: "Medical triage support, hygiene kits, blood donation drives, and emergency first aid."
  },
  {
    category: "General Social Volunteers",
    summary: "Community members offering transport, local knowledge, supplies, and communication."
  }
];

export async function getVolunteerOpportunities(_req, res, next) {
  try {
    const [activeEmergencies, approvedCount, categoryCounts] = await Promise.all([
      EmergencyReport.find({ status: { $in: ["Verified", "In Progress"] } })
        .sort({ createdAt: -1 })
        .limit(12)
        .select("title category location severity status incidentDate assignedVolunteers")
        .populate("assignedVolunteers", "fullName category"),
      Volunteer.countDocuments({ applicationStatus: "Approved" }),
      Volunteer.aggregate([
        { $match: { applicationStatus: "Approved" } },
        { $group: { _id: "$category", count: { $sum: 1 } } }
      ])
    ]);

    const countsMap = Object.fromEntries(categoryCounts.map((c) => [c._id, c.count]));
    const units = VOLUNTEER_UNITS.map((unit) => ({
      ...unit,
      activeVolunteers: countsMap[unit.category] || 0
    }));

    res.json({
      units,
      activeEmergencies,
      approvedVolunteersCount: approvedCount
    });
  } catch (error) {
    next(error);
  }
}

export async function getMyVolunteerApplication(req, res, next) {
  try {
    const volunteer = await Volunteer.findOne({ user: req.user._id }).populate(
      "reviewedBy",
      "name email"
    );

    let assignedEmergencies = [];
    if (volunteer) {
      assignedEmergencies = await EmergencyReport.find({
        assignedVolunteers: volunteer._id
      })
        .sort({ createdAt: -1 })
        .select("title category location severity status incidentDate");
    }

    res.json({ volunteer, assignedEmergencies });
  } catch (error) {
    next(error);
  }
}

export async function applyVolunteer(req, res, next) {
  try {
    const {
      fullName,
      email,
      phone,
      category,
      organization,
      location,
      skills,
      availability,
      description
    } = req.body;

    if (!fullName || !email || !phone || !category || !organization || !location || !availability) {
      return res.status(400).json({
        message: "Full name, email, phone, category, organization, location, and availability are required"
      });
    }
    if (!isValidGmail(email)) {
      return res.status(400).json({ message: "Please provide a valid Gmail address (e.g., name@gmail.com)" });
    }
    if (!isValidPhone(String(phone))) {
      return res.status(400).json({ message: "Phone number must contain only digits and be exactly 10 digits" });
    }
    if (!VOLUNTEER_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: "Invalid volunteer category" });
    }

    const existing = await Volunteer.findOne({ user: req.user._id });
    if (existing) {
      return res.status(409).json({
        message: "You already have a volunteer registration. You can update your existing application instead."
      });
    }

    const volunteer = await Volunteer.create({
      user: req.user._id,
      fullName: cleanText(fullName, 120),
      email: email.toLowerCase().trim(),
      phone: cleanText(phone, 40),
      category,
      organization: cleanText(organization, 180),
      location: cleanText(location, 180),
      skills: normalizeSkills(skills),
      availability: cleanText(availability, 160),
      description: cleanText(description || "", 1500),
      applicationStatus: "Pending"
    });

    res.status(201).json({
      message: "Volunteer application submitted successfully",
      volunteer
    });
  } catch (error) {
    next(error);
  }
}

export async function updateMyVolunteerApplication(req, res, next) {
  try {
    const volunteer = await Volunteer.findOne({ user: req.user._id });
    if (!volunteer) {
      return res.status(404).json({ message: "No volunteer application found for your account" });
    }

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
      resubmit
    } = req.body;

    if (email && !isValidGmail(email)) {
      return res.status(400).json({ message: "Please provide a valid Gmail address (e.g., name@gmail.com)" });
    }
    if (phone !== undefined && !isValidPhone(String(phone))) {
      return res.status(400).json({ message: "Phone number must contain only digits and be exactly 10 digits" });
    }
    if (category && !VOLUNTEER_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: "Invalid volunteer category" });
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

    if (resubmit && volunteer.applicationStatus === "Rejected") {
      volunteer.applicationStatus = "Pending";
    }

    await volunteer.save();

    res.json({
      message: "Volunteer profile updated successfully",
      volunteer
    });
  } catch (error) {
    next(error);
  }
}
