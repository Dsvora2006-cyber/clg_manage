import mongoose from "mongoose";

const studentPasswordResetSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      unique: true,
    },
    codeHash: { type: String, required: true },
    salt: { type: String, required: true },
    attempts: { type: Number, required: true, default: 0 },
    expiresAt: { type: Date, required: true },
    resendAfter: { type: Date, required: true },
  },
  { collection: "studentPasswordResets", timestamps: true },
);

studentPasswordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("StudentPasswordReset", studentPasswordResetSchema);
