import { Router } from "express";
import mongoose from "mongoose";
import Course from "../../models/course.js";
import Department from "../../models/department.js";

const router = Router();

router.get("/departments", async (_request, response) => {
  const departments = await Department.find().sort({ name: 1 }).lean();
  return response.json(departments);
});

router.get("/courses", async (request, response) => {
  const { departmentId } = request.query;
  if (
    departmentId !== undefined &&
    (typeof departmentId !== "string" || !mongoose.isValidObjectId(departmentId))
  ) {
    return response.status(400).json({ message: "Choose a valid department." });
  }

  const courses = await Course.find(departmentId ? { department: departmentId } : {})
    .populate("department", "name")
    .sort({ name: 1 })
    .lean();
  return response.json(courses);
});

export default router;
