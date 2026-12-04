import mongoose from "mongoose";

const markSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    subject: { type: String, trim: true, default: "" },
    semester: { type: String, trim: true, default: "" },
    assessment: { type: String, required: true, trim: true, maxlength: 150 },
    assessmentKey: { type: String, required: true, trim: true, lowercase: true },
    score: { type: Number, required: true, min: 0, max: 100 },
  },
  { collection: "marks", timestamps: true },
);

markSchema.index({ student: 1, assessmentKey: 1 }, { unique: true });

export default mongoose.model("Mark", markSchema);
