const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    company: { type: String, required: [true, "Company is required"], trim: true },
    role: { type: String, required: [true, "Role is required"], trim: true },
    jobLink: { type: String, trim: true },
    status: {
      type: String,
      enum: ["Applied", "Online Test", "Interview", "Offer", "Rejected"],
      default: "Applied",
    },
    appliedDate: { type: Date, default: Date.now },
    notes: { type: String, maxlength: [500, "Notes max 500 characters"] },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Application", applicationSchema);