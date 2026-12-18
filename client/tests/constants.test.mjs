import test from "node:test";
import assert from "node:assert/strict";
import {
  EMERGENCY_CATEGORIES,
  EMERGENCY_SEVERITIES,
  EMERGENCY_STATUSES,
  LOST_FOUND_STATUSES,
  SHELTER_STATUSES,
  SHELTER_TYPES,
  formatDate,
  isValidGmail,
  isValidPhone10,
  roleLabel,
  sanitizePhoneInput
} from "../src/utils/constants.js";

test("Client domain constants and formatting helpers", () => {
  assert.ok(EMERGENCY_CATEGORIES.includes("Flood"));
  assert.deepEqual(EMERGENCY_SEVERITIES, ["Low", "Medium", "High", "Critical"]);
  assert.ok(EMERGENCY_STATUSES.includes("In Progress"));
  assert.ok(LOST_FOUND_STATUSES.includes("Verified"));
  assert.ok(SHELTER_TYPES.includes("Relief Camp"));
  assert.ok(SHELTER_STATUSES.includes("Open"));

  assert.equal(sanitizePhoneInput("98a76-54321099"), "9876543210");
  assert.equal(isValidPhone10("9876543210"), true);
  assert.equal(isValidPhone10("98765"), false);
  assert.equal(isValidPhone10("98765abc12"), false);

  assert.equal(isValidGmail("student.test@gmail.com"), true);
  assert.equal(isValidGmail("student@yahoo.com"), false);
  assert.equal(isValidGmail("student@gmail"), false);
  assert.equal(isValidGmail("bad..name@gmail.com"), false);

  assert.equal(roleLabel("admin"), "Administrator");
  assert.equal(roleLabel("ncc_volunteer"), "NCC Volunteer");
  assert.equal(roleLabel("user"), "User");
  assert.equal(formatDate(null), "—");
  assert.equal(formatDate("invalid-date"), "—");
});
