import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import volunteerRoutes from "./routes/volunteerRoutes.js";
import lostFoundRoutes from "./routes/lostFoundRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import publicRoutes from "./routes/publicRoutes.js";
import shelterRoutes from "./routes/shelterRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import { authMiddleware, roleMiddleware } from "./middleware/authMiddleware.js";
import { uploadsDir } from "./middleware/uploadMiddleware.js";
import { errorHandler, notFoundHandler } from "./middleware/errorMiddleware.js";

export function createApp() {
  const app = express();

  const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((o) => o.trim());

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" }
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error("CORS policy: origin not allowed"));
      },
      credentials: true
    })
  );

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many authentication requests, please try again shortly." }
  });

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.path === "/public/events"
  });

  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use("/uploads", express.static(uploadsDir));
  app.use("/api", apiLimiter);

  app.get("/", (_req, res) => {
    res.json({ message: "Welcome to Crisis Connect API!", status: "Server is running" });
  });

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "crisis-connect-api" });
  });

  app.use("/api/public", publicRoutes);
  app.use("/api/auth", authLimiter, authRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/reports", reportRoutes);
  app.use("/api/volunteers", volunteerRoutes);
  app.use("/api/lost-found", lostFoundRoutes);
  app.use("/api/shelters", shelterRoutes);
  app.use("/api/notifications", notificationRoutes);
  app.use("/api/admin", adminRoutes);

  // Backwards-compatible profile/dashboard endpoints from starter
  app.get("/api/profile", authMiddleware, (req, res) => {
    res.json({ message: "Authenticated profile route", user: req.user });
  });

  app.get("/api/user-dashboard", authMiddleware, roleMiddleware("user", "ncc_volunteer", "nss_volunteer", "admin"), (req, res) => {
    res.json({ message: "Welcome to the User Dashboard", user: req.user });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
