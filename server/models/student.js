import mongoose from "mongoose";

const phonePattern = /^\+?[0-9\s()-]{7,20}$/;

const studentSchema = new mongoose.Schema(
  {
    studentId: { type: String, trim: true, index: { unique: true, sparse: true } },
    rollNo: { type: String, required: true, unique: true, trim: true },
    passwordHash: { type: String, select: false },
    sessionTokenHash: { type: String, select: false },
    requiresPasswordChange: { type: Boolean, default: true },
    name: { type: String, required: true, trim: true },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    dateOfBirth: { type: Date, required: true },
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
    profilePhoto: { type: String, trim: true },
    emailAddress: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    mobileNumber: { type: String, required: true, trim: true, match: phonePattern },
    alternateMobile: { type: String, trim: true, match: phonePattern },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true, match: /^\d{4,10}$/ },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      index: true,
    },
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      index: true,
    },
    course: {
      type: String,
      required: true,
      trim: true,
    },
    department: { type: String, required: true, trim: true },
    semester: {
      type: Number,
      min: 1,
      max: 12,
      validate: Number.isInteger,
    },
    admissionDate: { type: Date, required: true },
    previousQualification: {
      type: String,
      required: true,
      enum: ["10th", "12th", "Diploma", "Bachelor's Degree", "Postgraduate Degree", "Other"],
    },
    previousSchoolCollege: { type: String, required: true, trim: true },
    previousPercentage: { type: Number, required: true, min: 0, max: 100 },
    fatherName: { type: String, required: true, trim: true },
    motherName: { type: String, required: true, trim: true },
    guardianMobile: { type: String, required: true, trim: true, match: phonePattern },
    guardianEmail: {
      type: String,
      trim: true,
      lowercase: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    occupation: { type: String, trim: true },
  },
  { collection: "students", timestamps: true },
);

export default mongoose.model("Student", studentSchema);
