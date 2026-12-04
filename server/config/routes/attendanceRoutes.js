import { Router } from "express";
import mongoose from "mongoose";
import Attendance from "../../models/attendance.js";

const router = Router();

// GET /api/attendance - fetch attendance records with filters
router.get("/", async (request, response) => {
  try {
    const { date, subject, semester, department, teacherId } = request.query;
    const filter = {};

    if (date) filter.date = date;
    if (subject) filter.subject = subject;
    if (semester) filter.semester = semester;
    if (department) filter.department = new RegExp(`^${department}$`, "i");
    if (teacherId) filter.teacherId = teacherId;

    const records = await Attendance.find(filter)
      .populate("records.student", "name rollNo studentId course semester emailAddress")
      .sort({ date: -1, createdAt: -1 })
      .lean();

    return response.json(records);
  } catch (error) {
    console.error("Could not fetch attendance records:", error);
    return response.status(500).json({ message: "Unable to load attendance records." });
  }
});

// GET /api/attendance/recent - fetch recent sessions for department or teacher
router.get("/recent", async (request, response) => {
  try {
    const { department, teacherId, limit } = request.query;
    const filter = {};
    if (department) {
      const escapedDept = String(department).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.department = new RegExp(`^${escapedDept}$`, "i");
    }
    if (teacherId) filter.teacherId = teacherId;

    const maxLimit = Math.min(Math.max(Number(limit) || 25, 1), 100);
    const recent = await Attendance.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .limit(maxLimit)
      .lean();

    return response.json(recent);
  } catch (error) {
    console.error("Could not fetch recent attendance:", error);
    return response.status(500).json({ message: "Unable to load recent attendance." });
  }
});

// POST /api/attendance - record a new attendance session or update an explicitly loaded session
router.post("/", async (request, response) => {
  try {
    const {
      sessionId,
      date,
      subject,
      semester,
      timeSlot,
      teacherId,
      teacherName,
      department,
      course,
      records,
    } = request.body;

    if (!date || !subject || !semester) {
      return response.status(400).json({ message: "Date, subject, and semester are required." });
    }

    if (!Array.isArray(records) || records.length === 0) {
      return response.status(400).json({ message: "At least one student attendance record is required." });
    }

    let totalPresent = 0;
    let totalAbsent = 0;

    const validatedRecords = records.map((item) => {
      const status = item.status === "Absent" ? "Absent" : "Present";
      if (status === "Present") totalPresent++;
      else if (status === "Absent") totalAbsent++;

      let studentRef = null;
      if (item.student && mongoose.Types.ObjectId.isValid(String(item.student)) && String(item.student).length === 24) {
        studentRef = item.student;
      } else if (item._id && mongoose.Types.ObjectId.isValid(String(item._id)) && String(item._id).length === 24) {
        studentRef = item._id;
      }

      return {
        student: studentRef,
        studentId: item.studentId || item.rollNo || "",
        name: item.name || "",
        rollNo: item.rollNo || "",
        status,
        remarks: item.remarks || "",
      };
    });

    const totalStudents = validatedRecords.length;

    const trimmedSubject = String(subject).trim();
    const trimmedSemester = String(semester).trim();
    const trimmedDate = String(date).trim();
    const trimmedDepartment = department ? String(department).trim() : "";
    const trimmedTeacherId = teacherId ? String(teacherId).trim() : "";
    const trimmedTimeSlot = timeSlot ? String(timeSlot).trim() : "";

    const sessionPayload = {
      date: trimmedDate,
      subject: trimmedSubject,
      semester: trimmedSemester,
      timeSlot: trimmedTimeSlot,
      teacherId: trimmedTeacherId,
      teacherName: teacherName ? String(teacherName).trim() : "",
      department: trimmedDepartment,
      course: course ? String(course).trim() : "",
      records: validatedRecords,
      totalPresent,
      totalAbsent,
      totalLate: 0,
      totalStudents,
    };

    let savedAttendance;
    if (sessionId && mongoose.Types.ObjectId.isValid(String(sessionId))) {
      savedAttendance = await Attendance.findByIdAndUpdate(
        sessionId,
        { $set: sessionPayload },
        { returnDocument: "after", runValidators: true },
      );
      if (!savedAttendance) {
        savedAttendance = await Attendance.create(sessionPayload);
      }
    } else {
      // Always insert a new session so 2nd, 3rd, ... submissions increment student attendance totals
      savedAttendance = await Attendance.create(sessionPayload);
    }

    return response.status(200).json({
      message: `Attendance saved successfully for ${trimmedSubject} (${totalPresent} Present, ${totalAbsent} Absent out of ${totalStudents} students).`,
      attendance: savedAttendance,
      totalPresent,
      totalAbsent,
      totalStudents,
    });
  } catch (error) {
    console.error("Could not save attendance:", error);
    return response.status(500).json({ message: error.message || "Failed to record attendance." });
  }
});

export default router;

