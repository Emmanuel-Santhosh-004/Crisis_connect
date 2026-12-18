import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Volunteer from "../models/Volunteer.js";
import { cleanText, isValidEmail, isValidGmail, isValidPhone } from "../utils/validators.js";

const PUBLIC_REGISTER_ROLES = new Set(["user", "ncc_volunteer", "nss_volunteer"]);

export async function register(req, res, next) {
  try {
    const { name, email, password, confirmPassword, phone, location, role } = req.body;

    if (role && role === "admin") {
      return res.status(403).json({ message: "Administrator accounts cannot be created via public registration" });
    }
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, Gmail address, and password are required" });
    }
    if (!isValidGmail(email)) {
      return res.status(400).json({ message: "Please enter a valid Gmail address (e.g., name@gmail.com)" });
    }
    if (phone !== undefined && String(phone).trim() !== "" && !isValidPhone(String(phone))) {
      return res.status(400).json({
        message: "Phone number must contain only digits (maximum 10 digits, e.g., 9876543210)"
      });
    }
    if (typeof password !== "string" || password.length < 6) {
      return res.status(400).json({ message: "Password must contain at least 6 characters" });
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({ message: "Passwords do not match" });
    }

    const assignedRole = role && PUBLIC_REGISTER_ROLES.has(role) ? role : "user";
    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: "Email is already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: cleanText(name, 120),
      email: normalizedEmail,
      password: hashedPassword,
      phone: phone ? String(phone).trim() : "",
      location: cleanText(location || "", 160),
      role: assignedRole
    });

    return res.status(201).json({
      message: "Registration successful. Please sign in to continue.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        location: user.location,
        role: user.role,
        status: user.status
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: "Please provide a valid email address" });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (user.status === "suspended") {
      return res.status(403).json({ message: "Your account is currently suspended. Contact an administrator." });
    }

    const passwordMatches = await bcrypt.compare(password, user.password);
    if (!passwordMatches) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = jwt.sign(
      { userId: user._id.toString(), role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    const volunteer = await Volunteer.findOne({ user: user._id }).select("category applicationStatus");

    return res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        location: user.location,
        role: user.role,
        status: user.status,
        volunteerStatus: volunteer ? volunteer.applicationStatus : null,
        volunteerCategory: volunteer ? volunteer.category : null
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function getMe(req, res, next) {
  try {
    const volunteer = await Volunteer.findOne({ user: req.user._id }).select(
      "category organization applicationStatus location availability"
    );
    return res.json({
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone,
        location: req.user.location,
        role: req.user.role,
        status: req.user.status
      },
      volunteer
    });
  } catch (error) {
    next(error);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Current password and new password are required" });
    }
    if (typeof newPassword !== "string" || newPassword.length < 6) {
      return res.status(400).json({ message: "New password must contain at least 6 characters" });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "Account not found" });

    const matches = await bcrypt.compare(currentPassword, user.password);
    if (!matches) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: "Password updated successfully" });
  } catch (error) {
    next(error);
  }
}
