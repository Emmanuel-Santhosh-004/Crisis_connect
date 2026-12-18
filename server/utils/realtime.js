import Notification from "../models/Notification.js";
import User from "../models/User.js";

const sseClients = new Set();

export function addSseClient(res) {
  sseClients.add(res);
  return () => sseClients.delete(res);
}

export function broadcastEvent(event, payload = {}) {
  const data = JSON.stringify({ ...payload, timestamp: Date.now() });
  const frame = `event: ${event}\ndata: ${data}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(frame);
    } catch {
      sseClients.delete(res);
    }
  }
}

export async function notifyUsers(userIds, { type = "system", title, message, link = "" }) {
  try {
    const uniqueIds = [...new Set((userIds || []).filter(Boolean).map((id) => id.toString()))];
    if (uniqueIds.length === 0) return;

    const docs = uniqueIds.map((recipient) => ({
      recipient,
      type,
      title,
      message,
      link
    }));

    await Notification.insertMany(docs);
    broadcastEvent("notification", { recipients: uniqueIds, title, type });
  } catch {
    // Non-fatal notification failure
  }
}

export async function notifyAdmins({ type = "emergency", title, message, link = "/admin" }) {
  try {
    const admins = await User.find({ role: "admin", status: "active" }).select("_id");
    await notifyUsers(
      admins.map((a) => a._id),
      { type, title, message, link }
    );
  } catch {
    // Non-fatal notification failure
  }
}
