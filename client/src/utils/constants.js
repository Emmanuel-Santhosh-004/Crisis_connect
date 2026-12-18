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

export const VOLUNTEER_CATEGORIES = [
  "NCC",
  "NSS",
  "Scouts and Guides",
  "Junior Red Cross (JRC)",
  "General Social Volunteers"
];

export const VOLUNTEER_STATUSES = ["Pending", "Approved", "Rejected"];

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

export const SHELTER_TYPES = [
  "Relief Camp",
  "Medical Post",
  "Supply Hub",
  "Blood & Oxygen Bank",
  "Community Kitchen"
];
export const SHELTER_STATUSES = ["Open", "Near Capacity", "Full", "Closed"];

export const USER_ROLES = [
  { value: "user", label: "Community User" },
  { value: "ncc_volunteer", label: "NCC Volunteer" },
  { value: "nss_volunteer", label: "NSS Volunteer" },
  { value: "admin", label: "Administrator" }
];

export function sanitizePhoneInput(value) {
  return String(value || "").replace(/\D/g, "").slice(0, 10);
}

export function isValidPhone10(value) {
  return /^\d{10}$/.test(String(value || "").trim());
}

export function isValidGmail(value) {
  const trimmed = String(value || "").trim();
  if (!trimmed || trimmed.includes("..")) return false;
  return /^[a-zA-Z0-9]([a-zA-Z0-9._%+-]*[a-zA-Z0-9])?@gmail\.com$/i.test(trimmed);
}

export function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

export function roleLabel(role) {
  switch (role) {
    case "admin":
      return "Administrator";
    case "ncc_volunteer":
      return "NCC Volunteer";
    case "nss_volunteer":
      return "NSS Volunteer";
    default:
      return "User";
  }
}
