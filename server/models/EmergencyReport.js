import mongoose from "mongoose";

export const EMERGENCY_CATEGORIES = [
  "Flood",
  "Fire",
  "Road accident",
  "Medical emergency",
  "Natural disaster",
  "Missing person",
  "Infrastructure damage",
  "Other"
];

export const EMERGENCY_SEVERITIES = ["Low", "Medium", "High", "Critical"];
export const EMERGENCY_STATUSES = ["Pending", "Verified", "In Progress", "Resolved", "Rejected"];

const timelineEntrySchema = new mongoose.Schema(
  {
    authorName: { type: String, required: true, trim: true },
    authorRole: { type: String, default: "user" },
    note: { type: String, required: true, trim: true, maxlength: 800 },
    statusSnapshot: { type: String, default: "Pending" },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: true }
);

const emergencyReportSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    category: { type: String, enum: EMERGENCY_CATEGORIES, required: true },
    description: { type: String, required: true, trim: true, maxlength: 2500 },
    location: { type: String, required: true, trim: true, maxlength: 200 },
    coordinates: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null }
    },
    incidentDate: { type: Date, default: Date.now },
    severity: { type: String, enum: EMERGENCY_SEVERITIES, default: "Medium" },
    status: { type: String, enum: EMERGENCY_STATUSES, default: "Pending" },
    contactInfo: { type: String, required: true, trim: true, maxlength: 160 },
    image: { type: String, default: "" },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assignedVolunteers: [{ type: mongoose.Schema.Types.ObjectId, ref: "Volunteer" }],
    adminNotes: { type: String, trim: true, default: "" },
    timeline: [timelineEntrySchema]
  },
  { timestamps: true }
);

emergencyReportSchema.index({ category: 1, severity: 1, status: 1 });
emergencyReportSchema.index({ location: 1 });
emergencyReportSchema.index({ createdAt: -1 });
emergencyReportSchema.index({ reportedBy: 1 });

export default mongoose.model("EmergencyReport", emergencyReportSchema);
