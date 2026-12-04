import { mkdirSync, unlink } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "express";
import mongoose from "mongoose";
import multer from "multer";
import Course from "../../models/course.js";
import Department from "../../models/department.js";
import Mark from "../../models/mark.js";
import Student from "../../models/student.js";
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
  "alternateMobile",
  "guardianEmail",
  "occupation",
];
function removeUploadedPhoto(file) {
  if (!file) return Promise.resolve();

  return new Promise((resolve) => {
    unlink(file.path, (error) => {
      if (error && error.code !== "ENOENT") {
        console.error("Could not remove rejected student profile photo:", error);
      }
      resolve();
    });
  });
}

async function getNextStudentId(year) {
  const pattern = new RegExp(`^stud-${year}-(\\d+)$`, "i");
  const existingIds = await Student.find({ studentId: pattern }).select("studentId").lean();
  const highestNumber = existingIds.reduce((highest, student) => {
    const match = student.studentId?.match(pattern);
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 0);

  return `stud-${year}-${String(highestNumber + 1).padStart(2, "0")}`;
}

router.get("/", async (request, response) => {
  const query = {};
  if (request.query.departmentId && mongoose.isValidObjectId(request.query.departmentId)) {
    query.$or = [
      { departmentId: request.query.departmentId },
      ...(request.query.department ? [{ department: new RegExp(`^${request.query.department.trim()}$`, "i") }] : []),
    ];
  } else if (request.query.department) {
    query.department = new RegExp(`^${request.query.department.trim()}$`, "i");
  }

  // Auto-populate semester for any legacy records without semester
  const unassigned = await Student.find({ semester: { $exists: false } }).select("_id name rollNo");
  if (unassigned.length > 0) {
    for (const s of unassigned) {
      let sem = 3;
      const lower = (s.name || "").toLowerCase();
      if (lower.includes("abc")) sem = 1;
      else if (lower.includes("kws")) sem = 2;
      else if (lower.includes("drashan")) sem = 3;
      else if (lower.includes("darshan")) sem = 3;
      else if (lower.includes("meet")) sem = 1;
      else if (lower.includes("het")) sem = 2;
      else if (lower.includes("kunj")) sem = 3;
      await Student.updateOne({ _id: s._id }, { $set: { semester: sem } });
    }
  }

  const students = await Student.find(query).sort({ createdAt: -1 }).lean();
  response.json(students);
});

router.patch("/:id/semester", async (request, response) => {
  const { semester } = request.body;
  const numSem = Number(semester);
  if (!Number.isInteger(numSem) || numSem < 1 || numSem > 12) {
    return response.status(400).json({ message: "Invalid semester number. Must be between 1 and 12." });
  }

  const student = await Student.findByIdAndUpdate(
    request.params.id,
    { $set: { semester: numSem } },
    { new: true }
  ).lean();

  if (!student) {
    return response.status(404).json({ message: "Student not found." });
  }
  return response.json(student);
});

router.put("/:id", async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(404).json({ message: "Student not found." });
  }

  try {
    const existing = await Student.findById(request.params.id).lean();
    if (!existing) {
      return response.status(404).json({ message: "Student not found." });
    }

    const values = { ...(request.body || {}) };
    delete values._id;
    delete values.studentId;
    delete values.rollNo;
    delete values.passwordHash;
    delete values.sessionTokenHash;
    delete values.requiresPasswordChange;

    const updates = {};
    const unsetFields = {};

    const directStringFields = [
      "firstName",
      "lastName",
      "gender",
      "emailAddress",
      "mobileNumber",
      "address",
      "city",
      "state",
      "pincode",
      "previousQualification",
      "previousSchoolCollege",
      "fatherName",
      "motherName",
      "guardianMobile",
    ];
    for (const field of directStringFields) {
      if (values[field] !== undefined) {
        const trimmed = String(values[field]).trim();
        if (trimmed) updates[field] = trimmed;
      }
    }

    for (const field of optionalFields) {
      if (values[field] !== undefined) {
        const trimmed = String(values[field]).trim();
        if (trimmed) {
          updates[field] = trimmed;
        } else {
          unsetFields[field] = 1;
        }
      }
    }

    if (values.dateOfBirth !== undefined && String(values.dateOfBirth).trim() !== "") {
      updates.dateOfBirth = values.dateOfBirth;
    }
    if (values.admissionDate !== undefined && String(values.admissionDate).trim() !== "") {
      updates.admissionDate = values.admissionDate;
    }
    if (values.previousPercentage !== undefined && String(values.previousPercentage).trim() !== "") {
      const pct = Number(values.previousPercentage);
      if (Number.isNaN(pct) || pct < 0 || pct > 100) {
        return response.status(400).json({ message: "Previous percentage must be between 0 and 100." });
      }
      updates.previousPercentage = pct;
    }

    if (updates.firstName !== undefined || updates.lastName !== undefined) {
      const first = updates.firstName ?? existing.firstName ?? "";
      const last = updates.lastName ?? existing.lastName ?? "";
      const combined = `${first} ${last}`.trim();
      if (combined) updates.name = combined;
    } else if (values.name !== undefined && String(values.name).trim() !== "") {
      updates.name = String(values.name).trim();
    }

    let resolvedCourse = null;
    if (
      typeof values.departmentId === "string" &&
      mongoose.isValidObjectId(values.departmentId) &&
      typeof values.courseId === "string" &&
      mongoose.isValidObjectId(values.courseId)
    ) {
      const [department, course] = await Promise.all([
        Department.findById(values.departmentId).select("name").lean(),
        Course.findById(values.courseId).select("name department totalSemesters").lean(),
      ]);
      if (!department || !course) {
        return response.status(400).json({
          message: "The selected department or course no longer exists.",
        });
      }
      if (String(course.department) !== String(department._id)) {
        return response.status(400).json({
          message: "The selected course does not belong to this department.",
        });
      }
      resolvedCourse = course;
      updates.departmentId = department._id;
      updates.department = department.name;
      updates.courseId = course._id;
      updates.course = course.name;
    } else {
      if (typeof values.department === "string" && values.department.trim()) {
        updates.department = values.department.trim();
      }
      if (typeof values.course === "string" && values.course.trim()) {
        updates.course = values.course.trim();
      }
    }

    if (values.semester !== undefined && String(values.semester).trim() !== "") {
      const numSem = Number(values.semester);
      const maxSem = resolvedCourse?.totalSemesters || 12;
      if (!Number.isInteger(numSem) || numSem < 1 || numSem > maxSem) {
        return response.status(400).json({
          message: `Choose a valid semester from 1 to ${maxSem}.`,
        });
      }
      updates.semester = numSem;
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

    const updatedStudent = await Student.findByIdAndUpdate(
      request.params.id,
      updateQuery,
      { returnDocument: "after", runValidators: true },
    )
      .select("-passwordHash -sessionTokenHash")
      .lean();

    return response.json(updatedStudent);
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return response.status(400).json({ message: error.message });
    }
    throw error;
  }
});

router.delete("/:id", async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(404).json({ message: "Student not found." });
  }

  const student = await Student.findByIdAndDelete(request.params.id).lean();
  if (!student) {
    return response.status(404).json({ message: "Student not found." });
  }

  await Mark.deleteMany({ student: student._id });

  if (typeof student.profilePhoto === "string" && student.profilePhoto.startsWith("/uploads/")) {
    const filename = path.basename(student.profilePhoto);
    if (filename) {
      unlink(path.join(uploadDirectory, filename), (error) => {
        if (error && error.code !== "ENOENT") {
          console.error("Could not remove deleted student profile photo:", error);
        }
      });
    }
  }

  return response.json({ message: "Student removed successfully.", id: student._id });
});

router.post("/", upload.single("profilePhoto"), async (request, response) => {
  const values = { ...request.body };
  delete values.passwordHash;
  delete values.sessionTokenHash;
  delete values.requiresPasswordChange;
  for (const field of optionalFields) {
    if (values[field] === "") delete values[field];
  }

  try {
    if (
      typeof values.departmentId !== "string" ||
      !mongoose.isValidObjectId(values.departmentId) ||
      typeof values.courseId !== "string" ||
      !mongoose.isValidObjectId(values.courseId)
    ) {
      await removeUploadedPhoto(request.file);
      return response.status(400).json({
        message: "Choose a department and course from the available options.",
      });
    }

    const [department, course] = await Promise.all([
      Department.findById(values.departmentId).select("name").lean(),
      Course.findById(values.courseId).select("name department totalSemesters").lean(),
    ]);
    if (!department || !course) {
      await removeUploadedPhoto(request.file);
      return response.status(400).json({
        message: "The selected department or course no longer exists. Refresh and try again.",
      });
    }
    if (String(course.department) !== String(department._id)) {
      await removeUploadedPhoto(request.file);
      return response.status(400).json({
        message: "The selected course does not belong to this department.",
      });
    }

    const semester = values.semester == null || String(values.semester).trim() === ""
      ? undefined
      : Number(values.semester);
    if (semester !== undefined && (!Number.isInteger(semester) || semester < 1 || semester > course.totalSemesters)) {
      await removeUploadedPhoto(request.file);
      return response.status(400).json({
        message: `Choose a semester from 1 to ${course.totalSemesters} for ${course.name}.`,
      });
    }

    const student = new Student({
      ...values,
      departmentId: department._id,
      courseId: course._id,
      department: department.name,
      course: course.name,
      passwordHash: await hashPassword(process.env.DEFAULT_STUDENT_PASSWORD || "123"),
      requiresPasswordChange: false,
      ...(semester !== undefined ? { semester } : {}),
      previousPercentage: Number(values.previousPercentage),
      profilePhoto: request.file ? `/uploads/${request.file.filename}` : undefined,
    });
    student.name = `${values.firstName ?? ""} ${values.lastName ?? ""}`.trim();
    const enrollmentYear = new Date().getFullYear();
    let saved = false;
    for (let attempt = 0; attempt < 5 && !saved; attempt += 1) {
      const generatedStudentId = await getNextStudentId(enrollmentYear);
      student.studentId = generatedStudentId;
      student.rollNo = generatedStudentId;
      try {
        await student.save();
        saved = true;
      } catch (error) {
        if (error.code !== 11000 || attempt === 4) throw error;
      }
    }

    const savedStudent = student.toObject();
    delete savedStudent.passwordHash;
    delete savedStudent.sessionTokenHash;
    return response.status(201).json(savedStudent);
  } catch (error) {
    await removeUploadedPhoto(request.file);

    if (error.code === 11000) {
      return response.status(409).json({
        message: "A student ID conflict occurred. Please submit the enrollment again.",
      });
    }

    if (error.name === "ValidationError" || error.name === "CastError") {
      return response.status(400).json({ message: error.message });
    }

    throw error;
  }
});

export default router;
