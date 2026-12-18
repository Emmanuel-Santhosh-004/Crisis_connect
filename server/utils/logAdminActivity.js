import AdminActivity from "../models/AdminActivity.js";

export async function logAdminActivity({ adminId, action, description, targetModel = "System", relatedRecord = null }) {
  try {
    if (!adminId) return;
    await AdminActivity.create({
      admin: adminId,
      action,
      description,
      targetModel,
      relatedRecord
    });
  } catch (err) {
    console.error("Failed to log admin activity:", err.message);
  }
}
