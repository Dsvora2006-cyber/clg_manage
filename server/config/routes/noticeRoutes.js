import { Router } from "express";
import Notice from "../../models/notice.js";

const router = Router();

// GET /api/notices - Fetch notices for students or teachers
router.get("/", async (request, response) => {
  try {
    const { department, course, semester } = request.query;
    const filter = {};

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

    const notices = await Notice.find(filter).sort({ createdAt: -1 }).lean();
    return response.json(notices);
  } catch (error) {
    console.error("Could not fetch notices:", error);
    return response.status(500).json({ message: "Unable to load notices." });
  }
});

// POST /api/notices - Publish a new notice
router.post("/", async (request, response) => {
  try {
    const {
      title,
      description,
      tag,
      tagLabel,
      semester,
      department,
      course,
      instructor,
      teacherId,
    } = request.body ?? {};

    if (!title || !description) {
      return response.status(400).json({
        message: "Notice title and message description are required.",
      });
    }

    const tagMap = {
      exam: "Examination",
      academic: "Academic",
      event: "Campus Event",
      urgent: "Urgent Notice",
      notice: "General Circular",
    };

    const cleanTag = tag && tagMap[tag.toLowerCase()] ? tag.toLowerCase() : "academic";
    const label = tagLabel || tagMap[cleanTag] || "Academic";

    const notice = await Notice.create({
      title: title.trim(),
      description: description.trim(),
      tag: cleanTag,
      tagLabel: label,
      semester: semester ? semester.trim() : "All Semesters",
      department: department || "",
      course: course || "",
      instructor: instructor || "Faculty",
      teacherId: teacherId || "",
      date: new Date().toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      }),
    });

    return response.status(201).json({
      message: "Notice published successfully.",
      notice,
    });
  } catch (error) {
    console.error("Could not publish notice:", error);
    return response.status(500).json({ message: error.message || "Failed to publish notice." });
  }
});

// DELETE /api/notices/:id - Delete a notice
router.delete("/:id", async (request, response) => {
  try {
    const { id } = request.params;
    const deleted = await Notice.findByIdAndDelete(id);
    if (!deleted) {
      return response.status(404).json({ message: "Notice not found." });
    }
    return response.json({ message: "Notice deleted successfully." });
  } catch (error) {
    console.error("Could not delete notice:", error);
    return response.status(500).json({ message: "Failed to delete notice." });
  }
});

export default router;
