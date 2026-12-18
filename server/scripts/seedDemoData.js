import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";
import Volunteer from "../models/Volunteer.js";
import EmergencyReport from "../models/EmergencyReport.js";
import LostFound from "../models/LostFound.js";
import Shelter from "../models/Shelter.js";
import Notification from "../models/Notification.js";

dotenv.config();

async function seed() {
  await connectDB();
  console.log("Connected to MongoDB for demo seeding...");

  const existingReports = await EmergencyReport.countDocuments();
  const existingShelters = await Shelter.countDocuments();

  const passwordHash = await bcrypt.hash("DemoPass123!", 10);

  async function upsertUser(data) {
    let user = await User.findOne({ email: data.email });
    if (!user) {
      user = await User.create({ ...data, password: passwordHash });
    }
    return user;
  }

  const adminUser = await upsertUser({
    name: "Dr. Meera Krishnan (Admin)",
    email: "admin.demo@crisisconnect.org",
    role: "admin",
    phone: "+91 98100 11200",
    location: "Central Civic Command, Kochi"
  });

  const citizenUser = await upsertUser({
    name: "Asha Nair",
    email: "asha.demo@crisisconnect.org",
    role: "user",
    phone: "+91 98470 22110",
    location: "Aluva Ward 4, Ernakulam"
  });

  const nccUser = await upsertUser({
    name: "Cadet Arjun Menon",
    email: "arjun.ncc@crisisconnect.org",
    role: "ncc_volunteer",
    phone: "+91 98471 33445",
    location: "MG Road Relief Hub, Kochi"
  });

  const jrcUser = await upsertUser({
    name: "Priya Thomas",
    email: "priya.jrc@crisisconnect.org",
    role: "nss_volunteer",
    phone: "+91 98472 55667",
    location: "Fort Kochi Medical Desk"
  });

  let nccVol = await Volunteer.findOne({ user: nccUser._id });
  if (!nccVol) {
    nccVol = await Volunteer.create({
      user: nccUser._id,
      fullName: nccUser.name,
      email: nccUser.email,
      phone: nccUser.phone,
      category: "NCC",
      organization: "21 Kerala Battalion NCC",
      location: "Ernakulam Central",
      skills: ["Swiftwater Rescue", "Radio Dispatch", "Crowd Management"],
      availability: "24/7 Rapid Deployment",
      description: "Senior cadet trained in flood evacuation and field logistics.",
      applicationStatus: "Approved",
      reviewedBy: adminUser._id,
      reviewedAt: new Date()
    });
  }

  let jrcVol = await Volunteer.findOne({ user: jrcUser._id });
  if (!jrcVol) {
    jrcVol = await Volunteer.create({
      user: jrcUser._id,
      fullName: jrcUser.name,
      email: jrcUser.email,
      phone: jrcUser.phone,
      category: "Junior Red Cross (JRC)",
      organization: "District JRC Medical Unit",
      location: "Fort Kochi",
      skills: ["First Aid", "Medical Triage", "Shelter Registration"],
      availability: "Daytime & Emergency Shifts",
      description: "First-aid certified responder supporting relief shelters.",
      applicationStatus: "Approved",
      reviewedBy: adminUser._id,
      reviewedAt: new Date()
    });
  }

  if (existingReports === 0) {
    await EmergencyReport.insertMany([
      {
        title: "Periyar Riverbank Waterlogging & Evacuation Needed",
        category: "Flood",
        description:
          "Rising water levels near Aluva East ferry crossing have inundated 18 ground-floor homes. Elderly residents require boat transport to Higher Secondary Relief Camp.",
        location: "Aluva East Ferry Road, Ernakulam",
        coordinates: { lat: 10.1076, lng: 76.3516 },
        severity: "Critical",
        status: "In Progress",
        contactInfo: "+91 98470 22110",
        reportedBy: citizenUser._id,
        assignedVolunteers: [nccVol._id, jrcVol._id],
        adminNotes: "Boat unit dispatched with 2 certified responders.",
        timeline: [
          {
            author: citizenUser._id,
            authorName: citizenUser.name,
            authorRole: "reporter",
            note: "Initial flood alert submitted with water level reaching 4 feet.",
            statusSnapshot: "Pending"
          },
          {
            author: adminUser._id,
            authorName: adminUser.name,
            authorRole: "admin",
            note: "Verified with municipal ward desk and assigned NCC & JRC responders.",
            statusSnapshot: "In Progress"
          },
          {
            author: nccUser._id,
            authorName: `${nccVol.fullName} (NCC)`,
            authorRole: "volunteer",
            note: "Arrived on site with inflatable rescue boat; 11 residents evacuated so far.",
            statusSnapshot: "In Progress"
          }
        ]
      },
      {
        title: "Downed 11kV Transformer Line Blocking Ambulance Route",
        category: "Infrastructure damage",
        description:
          "Heavy gust winds uprooted a roadside banyan tree bringing down overhead power cables across Kaloor Link Road. Traffic halted.",
        location: "Kaloor Link Road, Kochi",
        coordinates: { lat: 9.9949, lng: 76.2918 },
        severity: "High",
        status: "Verified",
        contactInfo: "+91 98471 33445",
        reportedBy: nccUser._id,
        assignedVolunteers: [nccVol._id],
        timeline: [
          {
            author: nccUser._id,
            authorName: nccUser.name,
            authorRole: "reporter",
            note: "Perimeter cordoned off; utility crane requested.",
            statusSnapshot: "Verified"
          }
        ]
      },
      {
        title: "Mobile Medical Aid Required at Fort Kochi Relief Tent",
        category: "Medical emergency",
        description:
          "Three evacuees experiencing acute dehydration and insulin shortage at the coastal shelter block B.",
        location: "Fort Kochi Parade Ground",
        coordinates: { lat: 9.9658, lng: 76.2421 },
        severity: "High",
        status: "Resolved",
        contactInfo: "+91 98472 55667",
        reportedBy: jrcUser._id,
        assignedVolunteers: [jrcVol._id],
        timeline: [
          {
            author: jrcUser._id,
            authorName: `${jrcVol.fullName} (JRC)`,
            authorRole: "volunteer",
            note: "Oral rehydration salts and cold-chain insulin delivered; patients stabilized.",
            statusSnapshot: "Resolved"
          }
        ]
      },
      {
        title: "Highway Multi-Vehicle Collision Near Edappally Flyover",
        category: "Road accident",
        description:
          "Low-visibility rain caused a two-car collision blocking the southbound lane. Minor injuries reported; ambulance en route.",
        location: "Edappally Bypass Junction",
        coordinates: { lat: 10.0261, lng: 76.3125 },
        severity: "Medium",
        status: "Pending",
        contactInfo: "+91 98470 22110",
        reportedBy: citizenUser._id,
        timeline: [
          {
            author: citizenUser._id,
            authorName: citizenUser.name,
            authorRole: "reporter",
            note: "Reported from scene; police traffic diversion requested.",
            statusSnapshot: "Pending"
          }
        ]
      }
    ]);
  }

  if (existingShelters === 0) {
    await Shelter.insertMany([
      {
        name: "Aluva Municipal Higher Secondary Relief Camp",
        type: "Relief Camp",
        location: "Subhash Nagar, Aluva, Ernakulam",
        coordinates: { lat: 10.1052, lng: 76.3568 },
        capacity: 250,
        occupied: 142,
        resourcesAvailable: ["Clean Drinking Water", "Hot Meals", "Blankets", "24/7 Power Backup"],
        contactPhone: "+91 484 262 4100",
        status: "Open",
        notes: "Family dormitories and wheelchair-accessible ground wing available.",
        updatedBy: adminUser._id
      },
      {
        name: "Fort Kochi JRC Field Medical Post",
        type: "Medical Post",
        location: "Parade Ground South Canopy, Fort Kochi",
        coordinates: { lat: 9.9642, lng: 76.2449 },
        capacity: 60,
        occupied: 28,
        resourcesAvailable: ["Trauma First Aid", "Insulin & Cold Chain", "ORS Kits", "Ambulance Bay"],
        contactPhone: "+91 484 221 5500",
        status: "Open",
        notes: "Staffed by JRC responders and district paramedics.",
        updatedBy: adminUser._id
      },
      {
        name: "Kaloor Stadium Central Supply & Blood Hub",
        type: "Supply Hub",
        location: "Jawaharlal Nehru Stadium Gate 4, Kaloor",
        coordinates: { lat: 9.9973, lng: 76.3005 },
        capacity: 400,
        occupied: 340,
        resourcesAvailable: ["Dry Rations", "Tarpaulins", "Solar Lanterns", "O-Negative Blood Units"],
        contactPhone: "+91 484 234 9001",
        status: "Near Capacity",
        notes: "Primary staging warehouse for volunteer dispatch.",
        updatedBy: adminUser._id
      }
    ]);
  }

  const existingLf = await LostFound.countDocuments();
  if (existingLf === 0) {
    await LostFound.insertMany([
      {
        title: "Waterproof Pouch with Aadhaar & Bank Cards",
        type: "Found",
        category: "Documents",
        description: "Recovered near Aluva East evacuation boat pier inside a blue zip pouch.",
        location: "Aluva East Boat Pier",
        coordinates: { lat: 10.1088, lng: 76.3502 },
        contact: "+91 98471 33445",
        verificationHint: "Mention the full name and last 4 digits of ID inside pouch",
        status: "Active",
        postedBy: nccUser._id
      },
      {
        title: "Asthma Inhaler & Emergency Medical Kit",
        type: "Lost",
        category: "Medical Items",
        description: "Misplaced a grey zippered pouch containing two inhalers during Kaloor shelter check-in.",
        location: "Kaloor Stadium Gate 4",
        coordinates: { lat: 9.997, lng: 76.3002 },
        contact: "+91 98470 22110",
        verificationHint: "Red medical cross tag on zipper",
        status: "Active",
        postedBy: citizenUser._id
      }
    ]);
  }

  const existingNotifs = await Notification.countDocuments();
  if (existingNotifs === 0) {
    await Notification.create({
      recipient: adminUser._id,
      type: "emergency",
      title: "Critical Emergency Active",
      message: "Periyar Riverbank Waterlogging & Evacuation is In Progress with 2 assigned volunteers.",
      link: "/emergencies"
    });
  }

  console.log("Demo seed completed successfully.");
  console.log("Demo accounts (password: DemoPass123!):");
  console.log("  Admin:     admin.demo@crisisconnect.org");
  console.log("  Volunteer: arjun.ncc@crisisconnect.org");
  console.log("  Citizen:   asha.demo@crisisconnect.org");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Failed to seed demo data:", err);
  process.exit(1);
});
