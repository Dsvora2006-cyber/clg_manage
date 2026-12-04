import mongoose from "mongoose";

const timetableSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      required: true,
      enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    },
    time: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    code: { type: String, trim: true, default: "" },
    room: { type: String, trim: true, default: "Lecture Hall 1" },
    instructor: { type: String, trim: true, default: "Faculty" },
    teacherId: { type: String, trim: true, default: "" },
    department: { type: String, trim: true, default: "" },
    course: { type: String, trim: true, default: "" },
    semester: { type: String, required: true, trim: true },
  },
  { collection: "timetable", timestamps: true }
);

export default mongoose.model("Timetable", timetableSchema);
