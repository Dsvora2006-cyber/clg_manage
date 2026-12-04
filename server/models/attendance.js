import mongoose from "mongoose";

const studentAttendanceItemSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: false,
    },
    studentId: { type: String, trim: true, default: "" },
    name: { type: String, trim: true, default: "" },
    rollNo: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["Present", "Absent", "Late"],
      required: true,
      default: "Present",
    },
    remarks: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
  },
  { _id: false },
);

const attendanceSchema = new mongoose.Schema(
  {
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Teacher",
      required: false,
    },
    teacherName: { type: String, trim: true, default: "" },
    teacherId: { type: String, trim: true, default: "" },
    department: { type: String, trim: true, default: "" },
    course: { type: String, trim: true, default: "" },
    subject: { type: String, required: true, trim: true },
    semester: { type: String, required: true, trim: true },
    timeSlot: { type: String, trim: true, default: "" },
    date: { type: String, required: true, trim: true }, // YYYY-MM-DD
    records: [studentAttendanceItemSchema],
    totalPresent: { type: Number, default: 0 },
    totalAbsent: { type: Number, default: 0 },
    totalLate: { type: Number, default: 0 },
    totalStudents: { type: Number, default: 0 },
  },
  { collection: "attendance", timestamps: true },
);

attendanceSchema.index({ date: 1, subject: 1, semester: 1, department: 1 });

export default mongoose.model("Attendance", attendanceSchema);

