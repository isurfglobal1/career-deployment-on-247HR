import mongoose from "mongoose";

// Schema only. Nothing outside src/repositories may import this file.
const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    // Bumped to invalidate every token issued before (password change / forced logout).
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true, strict: true },
);

export const User = mongoose.model("User", userSchema);
