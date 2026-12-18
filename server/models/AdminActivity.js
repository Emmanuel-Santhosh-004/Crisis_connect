import mongoose from "mongoose";

const adminActivitySchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    action: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 500 },
    targetModel: {
      type: String,
      enum: ["User", "EmergencyReport", "Volunteer", "LostFound", "System"],
      default: "System"
    },
    relatedRecord: { type: mongoose.Schema.Types.ObjectId, default: null }
  },
  { timestamps: true }
);

adminActivitySchema.index({ createdAt: -1 });
adminActivitySchema.index({ admin: 1 });

export default mongoose.model("AdminActivity", adminActivitySchema);
