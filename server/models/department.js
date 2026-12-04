import mongoose from "mongoose";

const departmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    normalizedName: { type: String, required: true, unique: true, select: false },
  },
  { collection: "departments", timestamps: true },
);

departmentSchema.pre("validate", function normalizeDepartmentName() {
  if (this.name) {
    this.normalizedName = this.name.trim().replace(/\s+/g, " ").toLocaleLowerCase();
  }
});

export default mongoose.model("Department", departmentSchema);
