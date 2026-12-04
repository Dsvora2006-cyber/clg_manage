import { Router } from "express";
import Timetable from "../../models/timetable.js";

const router = Router();

// GET /api/timetable - Fetch timetable slots with optional filters
router.get("/", async (request, response) => {
  try {
    const { department, course, semester, teacherId } = request.query;
    const filter = {};

    if (teacherId) {
      filter.teacherId = teacherId;
    }

    if (semester && semester !== "All Semesters" && semester !== "undefined" && semester !== "null") {
      const cleanSem = String(semester).replace(/^semester\s*/i, "").trim();
      filter.semester = new RegExp(`^(Semester\\s*)?${cleanSem}$|^All Semesters$`, "i");
    }

    const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const andConditions = [];

    const hasCourse = course && course !== "All Courses" && course !== "undefined" && course !== "null" && course.trim() !== "";
    const hasDept = department && department !== "All Departments" && department !== "undefined" && department !== "null" && department.trim() !== "";

    if (hasCourse && hasDept) {
      const escapedCourse = escapeRegex(course.trim());
      const escapedDept = escapeRegex(department.trim());
      // Slot belongs to student if it matches their course or department or is universal
      andConditions.push({
        $or: [
          { course: new RegExp(`^${escapedCourse}$`, "i") },
          { department: new RegExp(`^${escapedDept}$`, "i") },
          {
            $and: [
              { department: { $in: ["", null, "All", "All Departments"] } },
              { course: { $in: ["", null, "All", "All Courses"] } },
            ],
          },
        ],
      });
      // Never show a lecture explicitly assigned to a completely different course
      andConditions.push({
        $or: [
          { course: new RegExp(`^${escapedCourse}$`, "i") },
          { course: { $in: ["", null, "All", "All Courses"] } },
          { course: { $exists: false } },
        ],
      });
    } else if (hasCourse) {
      const escapedCourse = escapeRegex(course.trim());
      andConditions.push({
        $or: [
          { course: new RegExp(`^${escapedCourse}$`, "i") },
          { course: { $in: ["", null, "All", "All Courses"] } },
          { course: { $exists: false } },
        ],
      });
    } else if (hasDept) {
      const escapedDept = escapeRegex(department.trim());
      andConditions.push({
        $or: [
          { department: new RegExp(`^${escapedDept}$`, "i") },
          { department: { $in: ["", null, "All", "All Departments"] } },
          { department: { $exists: false } },
        ],
      });
    }

    if (andConditions.length > 0) {
      filter.$and = andConditions;
    }

    const slots = await Timetable.find(filter).sort({ createdAt: 1 }).lean();
    return response.json(slots);
  } catch (error) {
    console.error("Could not fetch timetable:", error);
    return response.status(500).json({ message: "Unable to load timetable records." });
  }
});

// POST /api/timetable - Add one or more lecture timetable slots
router.post("/", async (request, response) => {
  try {
    const rawSlots = Array.isArray(request.body)
      ? request.body
      : Array.isArray(request.body?.slots)
      ? request.body.slots
      : [request.body];

    if (!rawSlots.length) {
      return response.status(400).json({ message: "No timetable slots provided." });
    }

    const validSlots = [];
    for (const item of rawSlots) {
      const {
        day,
        time,
        subject,
        code,
        room,
        instructor,
        teacherId,
        department,
        course,
        semester,
      } = item ?? {};

      if (!day || !time || !subject || !semester) {
        continue;
      }

      const cleanSem = String(semester).trim();
      const formattedSem = cleanSem.toLowerCase().startsWith("semester")
        ? cleanSem
        : `Semester ${cleanSem}`;

      validSlots.push({
        day,
        time,
        subject: String(subject).trim(),
        code: code ? String(code).trim() : "",
        room: room ? String(room).trim() : "Lecture Hall 1",
        instructor: instructor ? String(instructor).trim() : "Faculty",
        teacherId: teacherId || "",
        department: department || "",
        course: course || "",
        semester: formattedSem,
      });
    }

    if (!validSlots.length) {
      return response.status(400).json({
        message: "At least one complete timetable slot with day, time slot, subject, and semester is required.",
      });
    }

    const created = await Timetable.insertMany(validSlots);

    return response.status(201).json({
      message: `Successfully generated ${created.length} lecture timetable ${created.length === 1 ? "slot" : "slots"}.`,
      slots: created,
    });
  } catch (error) {
    console.error("Could not save timetable slots:", error);
    return response.status(500).json({ message: error.message || "Failed to add timetable slots." });
  }
});

// DELETE /api/timetable/:id - Delete a timetable slot
router.delete("/:id", async (request, response) => {
  try {
    const { id } = request.params;
    const deleted = await Timetable.findByIdAndDelete(id);
    if (!deleted) {
      return response.status(404).json({ message: "Timetable slot not found." });
    }
    return response.json({ message: "Timetable slot removed successfully." });
  } catch (error) {
    console.error("Could not delete timetable slot:", error);
    return response.status(500).json({ message: "Failed to delete timetable slot." });
  }
});

export default router;
