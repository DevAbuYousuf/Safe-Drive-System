import { Schema, model } from "mongoose";

const guardianSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    name: {
      type: String,
      required: [true, "Guardian name is required"],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    phone: {
      type: String,
      required: [true, "Guardian phone number is required"],
      trim: true,
    },

    relation: {
      type: String,
      required: [true, "Relationship is required"],
      trim: true,
      maxlength: 50,
    },

    isVerified: {
      type: Boolean,
      default: false,
    },

    isPrimary: {
      type: Boolean,
      default: false,
    },

    notifyBySMS: {
      type: Boolean,
      default: true,
    },

    notifyByCall: {
      type: Boolean,
      default: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate guardian phone for the same user
guardianSchema.index(
  { userId: 1, phone: 1 },
  { unique: true }
);

const Guardian = model("Guardian", guardianSchema);

export default Guardian;