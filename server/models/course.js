import mongoose from "mongoose";

const courseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    normalizedName: { type: String, required: true, select: false },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      required: true,
      index: true,
    },
    totalSemesters: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
      validate: Number.isInteger,
    },
  },
  { collection: "courses", timestamps: true },
);

courseSchema.index({ department: 1, normalizedName: 1 }, { unique: true });

courseSchema.pre("validate", function normalizeCourseName() {
  if (this.name) {
    this.normalizedName = this.name.trim().replace(/\s+/g, " ").toLocaleLowerCase();
  }
});

export default mongoose.model("Course", courseSchema);
