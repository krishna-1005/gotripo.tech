const mongoose = require("mongoose");

const jobApplicationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    phone: {
      type: String,
    },
    location: {
      type: String,
    },
    experience: {
      type: String,
    },
    noticePeriod: {
      type: String,
    },
    linkedinUrl: {
      type: String,
    },
    portfolioUrl: {
      type: String,
    },
    resume: {
      type: String,
      default: "",
    },
    resumeFileName: {
      type: String,
    },
    resumeMimeType: {
      type: String,
    },
    resumeFileSize: {
      type: Number,
    },
    resumeData: {
      type: Buffer,
      select: false,
    },
    note: {
      type: String,
    },
    jobId: {
      type: String,
      required: true, // "open" for open applications
    },
    jobTitle: {
      type: String,
      required: true,
    },
    department: {
      type: String,
    },
    level: {
      type: String,
    },
    status: {
      type: String,
      enum: ["pending", "reviewed", "shortlisted", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("JobApplication", jobApplicationSchema);
