import mongoose from "mongoose";

const noticeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    tag: {
      type: String,
      default: "academic",
      enum: ["exam", "academic", "event", "notice", "urgent"],
    },
    tagLabel: { type: String, default: "Academic", trim: true },
    semester: { type: String, default: "All Semesters", trim: true },
    department: { type: String, trim: true, default: "" },
    course: { type: String, trim: true, default: "" },
    instructor: { type: String, trim: true, default: "Faculty" },
    teacherId: { type: String, trim: true, default: "" },
    date: {
      type: String,
      default: () =>
        new Date().toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
        }),
    },
  },
  { collection: "notices", timestamps: true }
);

export default mongoose.model("Notice", noticeSchema);
