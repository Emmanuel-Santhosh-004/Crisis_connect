import mongoose from "mongoose";

export const SHELTER_TYPES = [
  "Relief Camp",
  "Medical Post",
  "Supply Hub",
  "Blood & Oxygen Bank",
  "Community Kitchen"
];

export const SHELTER_STATUSES = ["Open", "Near Capacity", "Full", "Closed"];

const shelterSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    type: { type: String, enum: SHELTER_TYPES, required: true },
    location: { type: String, required: true, trim: true, maxlength: 200 },
    coordinates: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null }
    },
    capacity: { type: Number, required: true, min: 0, default: 100 },
    occupied: { type: Number, min: 0, default: 0 },
    resourcesAvailable: { type: [String], default: [] },
    contactPhone: { type: String, required: true, trim: true, maxlength: 40 },
    status: { type: String, enum: SHELTER_STATUSES, default: "Open" },
    notes: { type: String, trim: true, maxlength: 1000, default: "" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
  },
  { timestamps: true }
);

shelterSchema.index({ type: 1, status: 1 });
shelterSchema.index({ location: 1 });

export default mongoose.model("Shelter", shelterSchema);
