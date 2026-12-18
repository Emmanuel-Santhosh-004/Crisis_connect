import mongoose from "mongoose";

export async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri || uri === "your_mongodb_atlas_connection_string") {
    throw new Error("MONGO_URI is missing or still set to the placeholder value in .env");
  }
  const conn = await mongoose.connect(uri);
  return conn;
}
