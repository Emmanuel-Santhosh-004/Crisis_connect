import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createApp } from "../app.js";
import User from "../models/User.js";

let mongoServer;
let server;
let baseUrl;

async function api(path, { method = "GET", body, token } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

test.before(async () => {
  process.env.JWT_SECRET = "test-jwt-secret-crisis-connect-2026";
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });

  // Seed one administrator directly like createAdmin.js does
  const hashedPassword = await bcrypt.hash("AdminPass123!", 10);
  await User.create({
    name: "Primary Admin",
    email: "admin@crisisconnect.test",
    password: hashedPassword,
    role: "admin",
    status: "active"
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

test("Full Crisis Connect workflows (Auth, Emergencies, Volunteers, Lost & Found, Admin, RBAC)", async () => {
  // 1. Public registration cannot create admin
  const adminRegAttempt = await api("/api/auth/register", {
    method: "POST",
    body: {
      name: "Fake Admin",
      email: "fakeadmin@test.com",
      password: "password123",
      confirmPassword: "password123",
      role: "admin"
    }
  });
  assert.equal(adminRegAttempt.status, 403);

  // Invalid Gmail rejected on public registration
  const badGmailRes = await api("/api/auth/register", {
    method: "POST",
    body: {
      name: "Bad Gmail",
      email: "asha@yahoo.com",
      password: "password123",
      confirmPassword: "password123"
    }
  });
  assert.equal(badGmailRes.status, 400);

  // Invalid phone (>10 digits or letters) rejected
  const badPhoneRes = await api("/api/auth/register", {
    method: "POST",
    body: {
      name: "Bad Phone",
      email: "badphone@gmail.com",
      phone: "98765abc12",
      password: "password123",
      confirmPassword: "password123"
    }
  });
  assert.equal(badPhoneRes.status, 400);

  // Workflow 1: User registration & login
  const regRes = await api("/api/auth/register", {
    method: "POST",
    body: {
      name: "Asha Nair",
      email: "asha@gmail.com",
      password: "password123",
      confirmPassword: "password123",
      phone: "9876543210",
      location: "Kochi"
    }
  });
  assert.equal(regRes.status, 201);
  assert.equal(regRes.data.user.role, "user");
  assert.equal(regRes.data.user.password, undefined);

  // Duplicate email rejected
  const dupRes = await api("/api/auth/register", {
    method: "POST",
    body: { name: "Asha Two", email: "asha@gmail.com", password: "password123" }
  });
  assert.equal(dupRes.status, 409);

  // Login as normal user
  const loginRes = await api("/api/auth/login", {
    method: "POST",
    body: { email: "asha@gmail.com", password: "password123" }
  });
  assert.equal(loginRes.status, 200);
  assert.ok(loginRes.data.token);
  const userToken = loginRes.data.token;

  // User dashboard & profile update
  const dashRes = await api("/api/users/dashboard", { token: userToken });
  assert.equal(dashRes.status, 200);
  assert.equal(dashRes.data.user.email, "asha@gmail.com");

  const profUpdate = await api("/api/users/profile", {
    method: "PUT",
    token: userToken,
    body: { name: "Asha K. Nair", phone: "9876500000", location: "Ernakulam" }
  });
  assert.equal(profUpdate.status, 200);
  assert.equal(profUpdate.data.user.name, "Asha K. Nair");

  // Workflow 2: Emergency reporting
  const createReport = await api("/api/reports", {
    method: "POST",
    token: userToken,
    body: {
      title: "Riverbank Flooding Near Ward 4",
      category: "Flood",
      description: "Water level rising rapidly near residential lane.",
      location: "Ward 4, Aluva",
      severity: "High",
      contactInfo: "9876500000"
    }
  });
  assert.equal(createReport.status, 201);
  const reportId = createReport.data.report._id;
  assert.equal(createReport.data.report.status, "Pending");

  // Unauthenticated view hides direct contact
  const publicReports = await api("/api/reports?category=Flood");
  assert.equal(publicReports.status, 200);
  assert.equal(publicReports.data.reports.length, 1);
  assert.equal(publicReports.data.reports[0].contactHidden, true);

  // Authenticated view shows full details
  const detailRes = await api(`/api/reports/${reportId}`, { token: userToken });
  assert.equal(detailRes.status, 200);
  assert.equal(detailRes.data.report.contactInfo, "9876500000");

  // Workflow 6: Authorization checks before admin login
  const unauthAdmin = await api("/api/admin/overview");
  assert.equal(unauthAdmin.status, 401);

  const userAdminAttempt = await api("/api/admin/overview", { token: userToken });
  assert.equal(userAdminAttempt.status, 403);

  // Workflow 4: Volunteer registration (NCC/NSS)
  const volRegUser = await api("/api/auth/register", {
    method: "POST",
    body: {
      name: "Rahul Menon",
      email: "rahul@gmail.com",
      password: "password123",
      confirmPassword: "password123",
      role: "ncc_volunteer"
    }
  });
  assert.equal(volRegUser.status, 201);
  assert.equal(volRegUser.data.user.role, "ncc_volunteer");

  const volLogin = await api("/api/auth/login", {
    method: "POST",
    body: { email: "rahul@gmail.com", password: "password123" }
  });
  const volToken = volLogin.data.token;

  const volApply = await api("/api/volunteers/apply", {
    method: "POST",
    token: volToken,
    body: {
      fullName: "Rahul Menon",
      email: "rahul@gmail.com",
      phone: "9123456789",
      category: "NCC",
      organization: "Model Engineering College",
      location: "Kochi",
      skills: "First Aid, Boat Evacuation",
      availability: "Immediate / Weekends",
      description: "Senior division NCC cadet"
    }
  });
  assert.equal(volApply.status, 201);
  const volunteerId = volApply.data.volunteer._id;
  assert.equal(volApply.data.volunteer.applicationStatus, "Pending");

  // Admin Login (Workflow 3)
  const adminLogin = await api("/api/auth/login", {
    method: "POST",
    body: { email: "admin@crisisconnect.test", password: "AdminPass123!" }
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.data.token;

  // Approve volunteer as admin
  const approveVol = await api(`/api/admin/volunteers/${volunteerId}/status`, {
    method: "PATCH",
    token: adminToken,
    body: { applicationStatus: "Approved" }
  });
  assert.equal(approveVol.status, 200);
  assert.equal(approveVol.data.volunteer.applicationStatus, "Approved");

  // Verify, change status, edit, assign volunteer, and delete report as admin
  const verifyReport = await api(`/api/admin/reports/${reportId}/status`, {
    method: "PATCH",
    token: adminToken,
    body: { status: "Verified", severity: "Critical" }
  });
  assert.equal(verifyReport.status, 200);
  assert.equal(verifyReport.data.report.status, "Verified");
  assert.equal(verifyReport.data.report.severity, "Critical");

  const assignVol = await api(`/api/admin/reports/${reportId}/assign`, {
    method: "PATCH",
    token: adminToken,
    body: { volunteerIds: [volunteerId] }
  });
  assert.equal(assignVol.status, 200);
  assert.equal(assignVol.data.report.status, "In Progress");
  assert.equal(assignVol.data.report.assignedVolunteers.length, 1);

  const editReport = await api(`/api/admin/reports/${reportId}`, {
    method: "PUT",
    token: adminToken,
    body: { title: "Riverbank Flooding Near Ward 4 (Updated)", status: "Resolved" }
  });
  assert.equal(editReport.status, 200);
  assert.equal(editReport.data.report.status, "Resolved");

  // Workflow 5: Lost & Found + Authentic Verification + Unmasked Contact + Owner Receipt Confirmation
  const createFound = await api("/api/lost-found", {
    method: "POST",
    token: volToken,
    body: {
      title: "Blue Backpack with College ID",
      type: "Found",
      category: "Bags & Wallets",
      description: "Found near relief camp entrance.",
      location: "Aluva Camp Gate 2",
      coordinates: { lat: 10.1076, lng: 76.3516 },
      contact: "9123456789",
      verificationHint: "Name on ID card inside pocket"
    }
  });
  assert.equal(createFound.status, 201);
  assert.equal(createFound.data.item.coordinates.lat, 10.1076);
  const lfId = createFound.data.item._id;

  // Public view masks private contact
  const publicLf = await api(`/api/lost-found/${lfId}`);
  assert.equal(publicLf.status, 200);
  assert.equal(publicLf.data.item.contactProtected, true);

  // User submits authentic ownership claim
  const claimRes = await api(`/api/lost-found/${lfId}/claim`, {
    method: "POST",
    token: userToken,
    body: {
      proofDetails: "Silver keychain attached and emergency kit inside",
      verificationAnswer: "Asha Nair",
      claimantContact: "9876500000"
    }
  });
  assert.equal(claimRes.status, 201);
  assert.equal(claimRes.data.item.status, "Claimed");
  assert.equal(claimRes.data.item.contactProtected, true);

  // Founder views claims and verifies ownership
  const ownerLf = await api(`/api/lost-found/${lfId}`, { token: volToken });
  assert.equal(ownerLf.status, 200);
  const claimId = ownerLf.data.item.claims[0]._id;

  const verifyClaim = await api(`/api/lost-found/${lfId}/claims/${claimId}`, {
    method: "PATCH",
    token: volToken,
    body: { decision: "Verified" }
  });
  assert.equal(verifyClaim.status, 200);
  assert.equal(verifyClaim.data.item.status, "Verified");

  // Verified owner now receives notification AND unmasked contact of the founder!
  const ownerNotifs = await api("/api/notifications", { token: userToken });
  assert.equal(ownerNotifs.status, 200);
  assert.ok(ownerNotifs.data.notifications.some((n) => n.title === "You Are Verified!"));

  const verifiedOwnerView = await api(`/api/lost-found/${lfId}`, { token: userToken });
  assert.equal(verifiedOwnerView.status, 200);
  assert.equal(verifiedOwnerView.data.item.contactProtected, false);
  assert.equal(verifiedOwnerView.data.item.contact, "9123456789");

  // Verified owner confirms receipt after obtaining the item
  const confirmReceiptRes = await api(`/api/lost-found/${lfId}/confirm-receipt`, {
    method: "PATCH",
    token: userToken,
    body: { ownerReceiptNote: "I verify that I have received my backpack safely from Rahul." }
  });
  assert.equal(confirmReceiptRes.status, 200);
  assert.equal(confirmReceiptRes.data.item.status, "Recovered");
  assert.equal(confirmReceiptRes.data.item.myClaim.ownerConfirmedReceipt, true);

  // Founder receives confirmation notification
  const founderNotifs = await api("/api/notifications", { token: volToken });
  assert.equal(founderNotifs.status, 200);
  assert.ok(founderNotifs.data.notifications.some((n) => n.title.includes("Item Receipt Confirmed")));

  // Admin edits and deletes Lost & Found notice, deletes report
  const adminEditLf = await api(`/api/admin/lost-found/${lfId}`, {
    method: "PUT",
    token: adminToken,
    body: { title: "Blue Backpack (Verified Recovery)" }
  });
  assert.equal(adminEditLf.status, 200);

  const adminDelLf = await api(`/api/admin/lost-found/${lfId}`, {
    method: "DELETE",
    token: adminToken
  });
  assert.equal(adminDelLf.status, 200);

  const adminDelReport = await api(`/api/admin/reports/${reportId}`, {
    method: "DELETE",
    token: adminToken
  });
  assert.equal(adminDelReport.status, 200);

  // Admin cannot delete own account
  const usersList = await api("/api/admin/users", { token: adminToken });
  const adminUser = usersList.data.users.find((u) => u.email === "admin@crisisconnect.test");
  const selfDelete = await api(`/api/admin/users/${adminUser._id}`, {
    method: "DELETE",
    token: adminToken
  });
  assert.equal(selfDelete.status, 400);

  // Activity log recorded actions
  const activities = await api("/api/admin/activities", { token: adminToken });
  assert.equal(activities.status, 200);
  assert.ok(activities.data.activities.length >= 5);

  // Admin overview returns live stats
  const overview = await api("/api/admin/overview", { token: adminToken });
  assert.equal(overview.status, 200);
  assert.equal(overview.data.stats.totalUsers, 3);
  assert.equal(overview.data.stats.approvedVolunteers, 1);

  // Workflow 6: Coordinates, Field Timeline Updates, Notifications, Shelters, Pagination & Password Change
  const geoReportRes = await api("/api/reports", {
    method: "POST",
    token: userToken,
    body: {
      title: "Bridge Approach Flooding",
      category: "Flood",
      description: "Water rising near bridge approach.",
      location: "Kochi Ward 9",
      coordinates: { lat: 9.9816, lng: 76.2999 },
      severity: "Critical",
      contactInfo: "9876500000"
    }
  });
  assert.equal(geoReportRes.status, 201);
  assert.equal(geoReportRes.data.report.coordinates.lat, 9.9816);
  const geoReportId = geoReportRes.data.report._id;

  // Pagination metadata present on list
  const pagedReports = await api("/api/reports?page=1&limit=5");
  assert.equal(pagedReports.status, 200);
  assert.ok(pagedReports.data.pagination);
  assert.equal(pagedReports.data.pagination.page, 1);

  // Assign approved volunteer and verify volunteer can post field update
  const volListForAssign = await api("/api/admin/volunteers", { token: adminToken });
  const approvedVolId = volListForAssign.data.volunteers[0]._id;
  await api(`/api/admin/reports/${geoReportId}/status`, {
    method: "PATCH",
    token: adminToken,
    body: { status: "Verified" }
  });
  await api(`/api/admin/reports/${geoReportId}/assign`, {
    method: "PATCH",
    token: adminToken,
    body: { volunteerIds: [approvedVolId] }
  });

  const volFieldUpdate = await api(`/api/reports/${geoReportId}/updates`, {
    method: "POST",
    token: volToken,
    body: {
      note: "Team arrived on site and opened water pumps.",
      status: "Resolved"
    }
  });
  assert.equal(volFieldUpdate.status, 201);
  assert.equal(volFieldUpdate.data.report.status, "Resolved");
  assert.ok(volFieldUpdate.data.report.timeline.length >= 3);

  // Notifications delivered to admin/user
  const adminNotifs = await api("/api/notifications", { token: adminToken });
  assert.equal(adminNotifs.status, 200);
  assert.ok(adminNotifs.data.notifications.length >= 1);
  const markAllRead = await api("/api/notifications/read-all", {
    method: "PATCH",
    token: adminToken
  });
  assert.equal(markAllRead.status, 200);

  // Shelters CRUD & RBAC
  const userCreateShelter = await api("/api/shelters", {
    method: "POST",
    token: userToken,
    body: {
      name: "Unauthorized Camp",
      type: "Relief Camp",
      location: "Kochi",
      contactPhone: "9999999999"
    }
  });
  assert.equal(userCreateShelter.status, 403);

  const adminCreateShelter = await api("/api/shelters", {
    method: "POST",
    token: adminToken,
    body: {
      name: "Ward 9 Relief Camp",
      type: "Relief Camp",
      location: "Kochi Ward 9",
      coordinates: { lat: 9.985, lng: 76.302 },
      capacity: 150,
      occupied: 40,
      resourcesAvailable: ["Clean Water", "Meals"],
      contactPhone: "04842223344",
      status: "Open"
    }
  });
  assert.equal(adminCreateShelter.status, 201);

  const publicShelters = await api("/api/shelters");
  assert.equal(publicShelters.status, 200);
  assert.equal(publicShelters.data.shelters.length, 1);

  // Password change workflow
  const passChange = await api("/api/auth/change-password", {
    method: "PUT",
    token: userToken,
    body: { currentPassword: "password123", newPassword: "newPassword456" }
  });
  assert.equal(passChange.status, 200);

  const relogin = await api("/api/auth/login", {
    method: "POST",
    body: { email: "asha@gmail.com", password: "newPassword456" }
  });
  assert.equal(relogin.status, 200);
});
