import mongoose from "mongoose";

export const VOLUNTEER_CATEGORIES = [
  "NCC",
  "NSS",
  "Scouts and Guides",
  "Junior Red Cross (JRC)",
  "General Social Volunteers"
];

export const VOLUNTEER_STATUSES = ["Pending", "Approved", "Rejected"];

const volunteerSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true, maxlength: 40 },
    category: { type: String, enum: VOLUNTEER_CATEGORIES, required: true },
    organization: { type: String, required: true, trim: true, maxlength: 180 },
    location: { type: String, required: true, trim: true, maxlength: 180 },
    skills: { type: [String], default: [] },
    availability: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 1500, default: "" },
    applicationStatus: { type: String, enum: VOLUNTEER_STATUSES, default: "Pending" },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

volunteerSchema.index({ category: 1, applicationStatus: 1 });
volunteerSchema.index({ location: 1 });

export default mongoose.model("Volunteer", volunteerSchema);
