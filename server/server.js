import dotenv from "dotenv";
import { connectDB } from "./config/db.js";
import { createApp } from "./app.js";

dotenv.config();

const PORT = process.env.PORT || 5000;
const app = createApp();

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is required in environment variables.");
  process.exit(1);
}

connectDB()
  .then(() => {
    console.log("MongoDB Connected Successfully!");
    app.listen(PORT, () => console.log(`Crisis Connect server running on port ${PORT}`));
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
