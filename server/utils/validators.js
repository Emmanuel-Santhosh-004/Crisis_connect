import mongoose from "mongoose";

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const GMAIL_REGEX = /^[a-zA-Z0-9]([a-zA-Z0-9._%+-]*[a-zA-Z0-9])?@gmail\.com$/i;
const PHONE_10_DIGIT_REGEX = /^\d{10}$/;

export function isValidEmail(email) {
  if (typeof email !== "string") return false;
  const trimmed = email.trim();
  if (trimmed.includes("..")) return false;
  return EMAIL_REGEX.test(trimmed);
}

export function isValidGmail(email) {
  if (typeof email !== "string") return false;
  const trimmed = email.trim();
  if (trimmed.includes("..")) return false;
  return GMAIL_REGEX.test(trimmed);
}

export function isValidPhone(phone) {
  if (typeof phone !== "string") return false;
  return PHONE_10_DIGIT_REGEX.test(phone.trim());
}

export function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

export function cleanText(value, maxLength = 2000) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

export function normalizeSkills(skillsInput) {
  if (Array.isArray(skillsInput)) {
    return skillsInput
      .map((item) => cleanText(String(item), 60))
      .filter(Boolean)
      .slice(0, 15);
  }
  if (typeof skillsInput === "string") {
    return skillsInput
      .split(",")
      .map((item) => cleanText(item, 60))
      .filter(Boolean)
      .slice(0, 15);
  }
  return [];
}

export function maskContact(contact) {
  if (!contact || typeof contact !== "string") return "Protected";
  const trimmed = contact.trim();
  if (trimmed.includes("@")) {
    const [local, domain] = trimmed.split("@");
    const visible = local.slice(0, 2);
    return `${visible}***@${domain}`;
  }
  if (trimmed.length >= 6) {
    return `${trimmed.slice(0, 2)}******${trimmed.slice(-2)}`;
  }
  return "Protected (verify claim to view)";
}

export function parseCoordinates(input, latFallback, lngFallback) {
  let raw = input;
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      raw = null;
    }
  }
  const latVal = raw?.lat ?? latFallback;
  const lngVal = raw?.lng ?? lngFallback;
  if (latVal === undefined || latVal === null || latVal === "" || lngVal === undefined || lngVal === null || lngVal === "") {
    return null;
  }
  const lat = Number(latVal);
  const lng = Number(lngVal);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
}
