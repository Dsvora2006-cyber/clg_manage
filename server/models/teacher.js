import mongoose from "mongoose";

const phonePattern = /^\+?[0-9\s()-]{7,20}$/;

const teacherSchema = new mongoose.Schema(
  {
    teacherId: { type: String, trim: true, index: { unique: true, sparse: true } },
    employeeId: { type: String, trim: true, index: { unique: true, sparse: true } },
    passwordHash: { type: String, select: false },
    name: { type: String, required: true, trim: true },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    phone: { type: String, required: true, trim: true, match: phonePattern },
    alternatePhone: { type: String, trim: true, match: phonePattern },
    gender: {
      type: String,
      required: true,
      enum: ["Female", "Male", "Non-binary", "Prefer not to say"],
    },
    bloodGroup: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
      default: undefined,
    },
    dateOfBirth: { type: Date, required: true },
    joiningDate: { type: Date, required: true, default: Date.now },
    designation: {
      type: String,
      required: true,
      trim: true,
      enum: [
        "Professor",
        "Associate Professor",
        "Assistant Professor",
        "Head of Department",
        "Senior Lecturer",
        "Lecturer",
        "Visiting Faculty",
        "Lab Instructor",
      ],
    },
    qualification: {
      type: String,
      required: true,
      trim: true,
      enum: [
        "Ph.D",
        "Post Doctorate",
        "M.Tech",
        "M.Phil",
        "MCA",
        "M.Sc",
        "B.Tech",
        "Master's Degree",
        "Other",
      ],
    },
    experienceYears: {
      type: Number,
      min: 0,
      default: 0,
    },
    specialization: { type: String, trim: true },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      required: true,
      index: true,
    },
    department: { type: String, required: true, trim: true },
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      index: true,
    },
    course: { type: String, trim: true },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true, match: /^\d{4,10}$/ },
    profilePhoto: { type: String, trim: true },
    status: {
      type: String,
      enum: ["Active", "On Leave", "Inactive"],
      default: "Active",
    },
    passwordHash: { type: String, select: false },
    sessionTokenHash: { type: String, select: false },
  },
  { collection: "teachers", timestamps: true },
);

export default mongoose.model("Teacher", teacherSchema);
