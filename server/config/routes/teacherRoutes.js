import { mkdirSync, unlink } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "express";
import mongoose from "mongoose";
import multer from "multer";
import Course from "../../models/course.js";
import Department from "../../models/department.js";
import Teacher from "../../models/teacher.js";
import { hashPassword } from "../../utils/studentAuth.js";

const router = Router();
const uploadDirectory = fileURLToPath(new URL("../../uploads/", import.meta.url));
const allowedImageTypes = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);

mkdirSync(uploadDirectory, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDirectory,
    filename: (_request, file, callback) => {
      callback(null, `${randomUUID()}${allowedImageTypes.get(file.mimetype)}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (!allowedImageTypes.has(file.mimetype)) {
      const error = new Error("Profile photo must be a JPEG, PNG, or WebP image.");
      error.status = 400;
      callback(error);
      return;
    }

    callback(null, true);
  },
});

const optionalFields = [
  "bloodGroup",
  "alternatePhone",
  "specialization",
  "courseId",
  "experienceYears",
];

function removeUploadedPhoto(file) {
  if (!file) return Promise.resolve();

  return new Promise((resolve) => {
    unlink(file.path, (error) => {
      if (error && error.code !== "ENOENT") {
        console.error("Could not remove rejected teacher profile photo:", error);
      }
      resolve();
    });
  });
}

async function getNextTeacherId(year) {
  const pattern = new RegExp(`^teach-${year}-(\\d+)$`, "i");
  const existingIds = await Teacher.find({ teacherId: pattern }).select("teacherId").lean();
  const highestNumber = existingIds.reduce((highest, teacher) => {
    const match = teacher.teacherId?.match(pattern);
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 0);

  return `teach-${year}-${String(highestNumber + 1).padStart(2, "0")}`;
}

router.get("/", async (_request, response) => {
  const teachers = await Teacher.find().sort({ createdAt: -1 }).lean();
  response.json(teachers);
});

router.get("/:id", async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(404).json({ message: "Teacher not found." });
  }

  const teacher = await Teacher.findById(request.params.id).lean();
  if (!teacher) {
    return response.status(404).json({ message: "Teacher not found." });
  }

  response.json(teacher);
});

router.post("/", upload.single("profilePhoto"), async (request, response) => {
  const values = { ...request.body };
  for (const field of optionalFields) {
    if (values[field] === "") delete values[field];
  }

  try {
    let department = null;
    if (typeof values.departmentId === "string" && mongoose.isValidObjectId(values.departmentId)) {
      department = await Department.findById(values.departmentId).select("name").lean();
    }
    if (!department && (values.department || values.departmentId)) {
      const searchTerm = (values.department || values.departmentId).toString().trim();
      department = await Department.findOne({
        name: new RegExp(`^${searchTerm}$`, "i"),
      }).select("name").lean();
    }
    if (!department) {
      department = await Department.findOne().select("name").lean();
    }

    if (!department) {
      await removeUploadedPhoto(request.file);
      return response.status(400).json({
        message: "Choose a valid department from the available options.",
      });
    }

    let courseName = "";
    if (values.courseId && mongoose.isValidObjectId(values.courseId)) {
      const course = await Course.findById(values.courseId).select("name department").lean();
      if (course) {
        courseName = course.name;
      }
    } else if (values.course) {
      courseName = values.course;
    }

    // Check email uniqueness
    const normalizedEmail = (values.email || "").trim().toLowerCase();
    const existingTeacher = await Teacher.findOne({ email: normalizedEmail }).select("_id").lean();
    if (existingTeacher) {
      await removeUploadedPhoto(request.file);
      return response.status(400).json({
        message: "A faculty member with this email address is already enrolled.",
      });
    }

    const teacher = new Teacher({
      ...values,
      email: normalizedEmail,
      passwordHash: await hashPassword(process.env.DEFAULT_TEACHER_PASSWORD || "123"),
      departmentId: department._id,
      department: department.name,
      course: courseName || values.course || undefined,
      experienceYears: values.experienceYears ? Number(values.experienceYears) : 0,
      profilePhoto: request.file ? `/uploads/${request.file.filename}` : undefined,
    });

    teacher.name = `${values.firstName ?? ""} ${values.lastName ?? ""}`.trim();
    const enrollmentYear = new Date().getFullYear();
    let saved = false;

    for (let attempt = 0; attempt < 5 && !saved; attempt += 1) {
      const generatedTeacherId = await getNextTeacherId(enrollmentYear);
      teacher.teacherId = generatedTeacherId;
      teacher.employeeId = generatedTeacherId.toUpperCase();

      try {
        await teacher.save();
        saved = true;
      } catch (error) {
        if (error.code !== 11000 || attempt === 4) throw error;
      }
    }

    return response.status(201).json({
      message: "Teacher enrolled successfully.",
      teacher: {
        _id: teacher._id,
        teacherId: teacher.teacherId,
        employeeId: teacher.employeeId,
        name: teacher.name,
      },
    });
  } catch (error) {
    await removeUploadedPhoto(request.file);
    if (error.name === "ValidationError") {
      const firstErrorMessage = Object.values(error.errors)?.[0]?.message;
      return response.status(400).json({
        message: firstErrorMessage || "Validation failed. Please review the submitted details.",
      });
    }
    if (error.code === 11000) {
      return response.status(409).json({
        message: "A teacher with this email or ID already exists.",
      });
    }

    console.error("Could not enroll teacher:", error);
    return response.status(500).json({
      message: "Could not enroll teacher. Please try again later.",
    });
  }
});

router.put("/:id", async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(404).json({ message: "Teacher not found." });
  }

  try {
    const existing = await Teacher.findById(request.params.id).lean();
    if (!existing) {
      return response.status(404).json({ message: "Teacher not found." });
    }

    const values = { ...(request.body || {}) };
    delete values._id;
    delete values.teacherId;
    delete values.employeeId;
    delete values.passwordHash;
    delete values.sessionTokenHash;

    const updates = {};
    const unsetFields = {};

    const directStringFields = [
      "firstName",
      "lastName",
      "phone",
      "gender",
      "designation",
      "qualification",
      "address",
      "city",
      "state",
      "pincode",
      "status",
    ];
    for (const field of directStringFields) {
      if (values[field] !== undefined) {
        const trimmed = String(values[field]).trim();
        if (trimmed) updates[field] = trimmed;
      }
    }

    for (const field of ["bloodGroup", "alternatePhone", "specialization"]) {
      if (values[field] !== undefined) {
        const trimmed = String(values[field]).trim();
        if (trimmed) {
          updates[field] = trimmed;
        } else {
          unsetFields[field] = 1;
        }
      }
    }

    if (values.email !== undefined) {
      const normalizedEmail = String(values.email).trim().toLowerCase();
      if (!normalizedEmail) {
        return response.status(400).json({ message: "Institutional email address is required." });
      }
      const duplicate = await Teacher.findOne({
        email: normalizedEmail,
        _id: { $ne: request.params.id },
      })
        .select("_id")
        .lean();
      if (duplicate) {
        return response.status(400).json({
          message: "Another faculty member is already using this email address.",
        });
      }
      updates.email = normalizedEmail;
    }

    if (values.dateOfBirth !== undefined && String(values.dateOfBirth).trim() !== "") {
      updates.dateOfBirth = values.dateOfBirth;
    }
    if (values.joiningDate !== undefined && String(values.joiningDate).trim() !== "") {
      updates.joiningDate = values.joiningDate;
    }
    if (values.experienceYears !== undefined && String(values.experienceYears).trim() !== "") {
      const years = Number(values.experienceYears);
      if (Number.isNaN(years) || years < 0) {
        return response.status(400).json({ message: "Experience years must be 0 or greater." });
      }
      updates.experienceYears = years;
    }

    if (updates.firstName !== undefined || updates.lastName !== undefined) {
      const first = updates.firstName ?? existing.firstName ?? "";
      const last = updates.lastName ?? existing.lastName ?? "";
      const combined = `${first} ${last}`.trim();
      if (combined) updates.name = combined;
    }

    if (typeof values.departmentId === "string" && mongoose.isValidObjectId(values.departmentId)) {
      const department = await Department.findById(values.departmentId).select("name").lean();
      if (!department) {
        return response.status(400).json({ message: "Selected department does not exist." });
      }
      updates.departmentId = department._id;
      updates.department = department.name;
    } else if (typeof values.department === "string" && values.department.trim()) {
      updates.department = values.department.trim();
    }

    if (values.courseId !== undefined) {
      if (typeof values.courseId === "string" && mongoose.isValidObjectId(values.courseId)) {
        const course = await Course.findById(values.courseId).select("name").lean();
        if (!course) {
          return response.status(400).json({ message: "Selected course does not exist." });
        }
        updates.courseId = course._id;
        updates.course = course.name;
      } else if (String(values.courseId).trim() === "") {
        unsetFields.courseId = 1;
        unsetFields.course = 1;
      }
    } else if (typeof values.course === "string") {
      if (values.course.trim()) updates.course = values.course.trim();
      else unsetFields.course = 1;
    }

    const updateQuery = {};
    if (Object.keys(updates).length > 0) updateQuery.$set = updates;
    if (Object.keys(unsetFields).length > 0) updateQuery.$unset = unsetFields;

    if (Object.keys(updateQuery).length === 0) {
      const safeExisting = { ...existing };
      delete safeExisting.passwordHash;
      delete safeExisting.sessionTokenHash;
      return response.json(safeExisting);
    }

    const updatedTeacher = await Teacher.findByIdAndUpdate(
      request.params.id,
      updateQuery,
      { returnDocument: "after", runValidators: true },
    )
      .select("-passwordHash -sessionTokenHash")
      .lean();

    return response.json(updatedTeacher);
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      const firstErrorMessage = error.errors ? Object.values(error.errors)?.[0]?.message : null;
      return response.status(400).json({
        message: firstErrorMessage || error.message || "Validation failed.",
      });
    }
    if (error.code === 11000) {
      return response.status(409).json({ message: "A teacher with this email or ID already exists." });
    }
    console.error("Could not update teacher:", error);
    return response.status(500).json({ message: "Could not update teacher." });
  }
});

router.delete("/:id", async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(404).json({ message: "Teacher not found." });
  }

  const teacher = await Teacher.findByIdAndDelete(request.params.id).lean();
  if (!teacher) {
    return response.status(404).json({ message: "Teacher not found." });
  }

  if (typeof teacher.profilePhoto === "string" && teacher.profilePhoto.startsWith("/uploads/")) {
    const filename = path.basename(teacher.profilePhoto);
    if (filename) {
      unlink(path.join(uploadDirectory, filename), (error) => {
        if (error && error.code !== "ENOENT") {
          console.error("Could not remove deleted teacher profile photo:", error);
        }
      });
    }
  }

  response.json({ message: "Teacher removed successfully." });
});

export default router;
