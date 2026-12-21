
import { Schema, model } from "mongoose";

// Blood group options
const bloodGroups = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

// User database structure
const userSchema = new Schema(
  {
    // User's full name
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    // User's email address
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },

    // User's phone number
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      unique: true,
      trim: true,
    },

    // Hashed password (never store plain password)
    passwordHash: {
      type: String,
      required: [true, "Password hash is required"],
      select: false,
    },

    // Optional blood group
    bloodGroup: {
      type: String,
      enum: bloodGroups,
      default: undefined,
    },

    // User permission level
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    // Email/phone verification status
    isVerified: {
      type: Boolean,
      default: false,
    },

    // Account active status
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Create User model
const User = model("User", userSchema);

export default User;
