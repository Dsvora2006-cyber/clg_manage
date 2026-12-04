import { Router } from "express";
import mongoose from "mongoose";
import Mark from "../../models/mark.js";
import Student from "../../models/student.js";

const router = Router();

router.get("/", async (_request, response) => {
  const marks = await Mark.find()
    .sort({ updatedAt: -1 })
    .populate("student", "studentId rollNo name course")
    .lean();
  response.json(marks);
});

router.post("/batch", async (request, response) => {
  const { assessment, subject, semester, marks } = request.body;
  if (typeof assessment !== "string" || !assessment.trim()) {
    return response.status(400).json({ message: "Please enter an examination or test title." });
  }
  if (!Array.isArray(marks) || marks.length === 0) {
    return response.status(400).json({ message: "Please provide marks for students." });
  }

  const cleanAssessment = assessment.trim();
  const cleanSubject = typeof subject === "string" ? subject.trim() : "";
  const cleanSemester = typeof semester === "string" ? semester.trim() : "";
  const displayAssessment = cleanSubject ? `${cleanAssessment} (${cleanSubject})` : cleanAssessment;

  const keyParts = [cleanAssessment.toLowerCase()];
  if (cleanSubject) keyParts.push(cleanSubject.toLowerCase());
  if (cleanSemester) keyParts.push(cleanSemester.toLowerCase());
  const assessmentKey = keyParts.join("__");

  const results = [];
  const errors = [];

  for (const item of marks) {
    const rawScore = Number(item.score);
    if (!Number.isFinite(rawScore) || rawScore < 0 || rawScore > 100) {
      continue; // Skip blank or invalid marks
    }

    let student = null;
    if (mongoose.isValidObjectId(item.studentId)) {
      student = await Student.findById(item.studentId).select("_id name").lean();
    }
    if (!student) {
      student = await Student.findOne({
        $or: [{ studentId: item.studentId }, { rollNo: item.studentId }],
      }).select("_id name").lean();
    }

    if (!student) {
      errors.push(`Student ${item.studentId} not found.`);
      continue;
    }

    try {
      const savedMark = await Mark.findOneAndUpdate(
        {
          student: student._id,
          assessmentKey: assessmentKey,
        },
        {
          $set: {
            subject: cleanSubject,
            semester: cleanSemester,
            assessment: displayAssessment,
            assessmentKey: assessmentKey,
            score: rawScore,
          },
        },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
      ).populate("student", "studentId rollNo name course").lean();

      results.push(savedMark);
    } catch (err) {
      errors.push(`Error saving mark for ${student.name}: ${err.message}`);
    }
  }

  return response.json({
    message: `Successfully saved marks for ${results.length} students.`,
    count: results.length,
    results,
    errors,
  });
});

router.post("/", async (request, response) => {
  const { studentId, assessment, subject, semester } = request.body;
  const numScore = Number(request.body.score);

  if (
    !studentId ||
    typeof assessment !== "string" ||
    !assessment.trim() ||
    !Number.isFinite(numScore) ||
    numScore < 0 ||
    numScore > 100
  ) {
    return response.status(400).json({
      message: "Choose a student, enter an assessment name, and enter a score from 0 to 100.",
    });
  }

  let student = null;
  if (mongoose.isValidObjectId(studentId)) {
    student = await Student.findById(studentId).select("_id").lean();
  }
  if (!student) {
    student = await Student.findOne({
      $or: [{ studentId: studentId }, { rollNo: studentId }],
    }).select("_id").lean();
  }

  if (!student) {
    return response.status(404).json({ message: "Student not found." });
  }

  const cleanAssessment = assessment.trim();
  const cleanSubject = typeof subject === "string" ? subject.trim() : "";
  const cleanSemester = typeof semester === "string" ? semester.trim() : "";
  const displayAssessment = cleanSubject ? `${cleanAssessment} (${cleanSubject})` : cleanAssessment;

  const keyParts = [cleanAssessment.toLowerCase()];
  if (cleanSubject) keyParts.push(cleanSubject.toLowerCase());
  if (cleanSemester) keyParts.push(cleanSemester.toLowerCase());
  const assessmentKey = keyParts.join("__");

  try {
    const mark = await Mark.findOneAndUpdate(
      {
        student: student._id,
        assessmentKey: assessmentKey,
      },
      {
        $set: {
          subject: cleanSubject,
          semester: cleanSemester,
          assessment: displayAssessment,
          assessmentKey: assessmentKey,
          score: numScore,
        },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    )
      .populate("student", "studentId rollNo name course")
      .lean();

    return response.status(200).json(mark);
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({
        message: "This assessment already has a mark for the selected student. Refresh and try again.",
      });
    }

    if (error.name === "ValidationError") {
      return response.status(400).json({ message: error.message });
    }

    throw error;
  }
});

router.delete("/:id", async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: "Invalid mark ID." });
  }

  const mark = await Mark.findByIdAndDelete(request.params.id);
  if (!mark) {
    return response.status(404).json({ message: "Mark not found." });
  }

  return response.status(204).end();
});

export default router;
