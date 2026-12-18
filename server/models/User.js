import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    phone: { type: String, trim: true, default: "" },
    location: { type: String, trim: true, default: "" },
    role: {
      type: String,
      enum: ["user", "ncc_volunteer", "nss_volunteer", "admin"],
      default: "user"
    },
    status: {
      type: String,
      enum: ["active", "suspended"],
      default: "active"
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.password;
        return ret;
      }
    }
  }
);

userSchema.index({ role: 1, status: 1 });
userSchema.index({ name: "text", email: "text" });

export default mongoose.model("User", userSchema);
