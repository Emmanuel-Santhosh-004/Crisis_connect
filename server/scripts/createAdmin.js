import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import readline from "readline";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";
import { isValidEmail } from "../utils/validators.js";

dotenv.config();

function askQuestion(rl, prompt) {
  return new Promise((resolve) => rl.question(prompt, (answer) => resolve(answer.trim())));
}

async function run() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  try {
    await connectDB();
    console.log("Connected to MongoDB.");

    const existingAdmin = await User.findOne({ role: "admin" });
    if (existingAdmin) {
      console.log(`An administrator account already exists (${existingAdmin.email}).`);
      console.log("Skipping creation to prevent accidental duplicate admins.");
      return;
    }

    const name = process.env.ADMIN_NAME || (await askQuestion(rl, "Administrator full name: ")) || "Crisis Connect Admin";
    const email = process.env.ADMIN_EMAIL || (await askQuestion(rl, "Administrator email: "));
    let password = process.env.ADMIN_PASSWORD;

    if (!password) {
      password = await askQuestion(rl, "Administrator password (min 8 chars recommended): ");
    }

    if (!email || !isValidEmail(email)) {
      throw new Error("A valid administrator email is required.");
    }
    if (!password || password.length < 6) {
      throw new Error("Administrator password must be at least 6 characters.");
    }

    const normalizedEmail = email.toLowerCase().trim();
    const emailTaken = await User.findOne({ email: normalizedEmail });
    if (emailTaken) {
      throw new Error(`A user with email ${normalizedEmail} already exists.`);
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const admin = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "admin",
      status: "active"
    });

    console.log(`Administrator created successfully: ${admin.email} (ID: ${admin._id})`);
  } finally {
    rl.close();
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error("Failed to create administrator:", err.message);
  process.exit(1);
});
