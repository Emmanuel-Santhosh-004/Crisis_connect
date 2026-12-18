import mongoose from "mongoose";

export const LOST_FOUND_TYPES = ["Lost", "Found"];
export const LOST_FOUND_CATEGORIES = [
  "Documents",
  "Electronics",
  "Bags & Wallets",
  "Jewelry",
  "Keys",
  "Clothing",
  "Medical Items",
  "Pets",
  "Other"
];
export const LOST_FOUND_STATUSES = ["Active", "Claimed", "Verified", "Recovered"];

const claimSchema = new mongoose.Schema(
  {
    claimant: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    claimantName: { type: String, required: true, trim: true },
    claimantContact: { type: String, required: true, trim: true },
    proofDetails: { type: String, required: true, trim: true, maxlength: 1000 },
    verificationAnswer: { type: String, trim: true, maxlength: 500, default: "" },
    status: { type: String, enum: ["Pending", "Verified", "Rejected"], default: "Pending" },
    reviewedAt: { type: Date, default: null },
    ownerConfirmedReceipt: { type: Boolean, default: false },
    ownerReceiptNote: { type: String, trim: true, maxlength: 600, default: "" },
    receivedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

const lostFoundSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    type: { type: String, enum: LOST_FOUND_TYPES, required: true },
    category: { type: String, enum: LOST_FOUND_CATEGORIES, required: true },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    location: { type: String, required: true, trim: true, maxlength: 200 },
    coordinates: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null }
    },
    date: { type: Date, default: Date.now },
    contact: { type: String, required: true, trim: true, maxlength: 160 },
    verificationHint: { type: String, trim: true, maxlength: 300, default: "" },
    image: { type: String, default: "" },
    status: { type: String, enum: LOST_FOUND_STATUSES, default: "Active" },
    postedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    claims: [claimSchema],
    recoveredAt: { type: Date, default: null }
  },
  { timestamps: true }
);

lostFoundSchema.index({ type: 1, category: 1, status: 1 });
lostFoundSchema.index({ location: 1 });
lostFoundSchema.index({ createdAt: -1 });
lostFoundSchema.index({ postedBy: 1 });

export default mongoose.model("LostFound", lostFoundSchema);
