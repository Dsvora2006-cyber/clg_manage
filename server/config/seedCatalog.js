import dotenv from "dotenv";
import mongoose from "mongoose";
import { fileURLToPath } from "node:url";
import connectDatabase from "./db.js";
import Course from "../models/course.js";
import Department from "../models/department.js";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

const catalog = [
  {
    name: "Applied Sciences",
    courses: [
      { name: "B.Sc.", totalSemesters: 6 },
      { name: "M.Sc.", totalSemesters: 4 },
    ],
  },
  {
    name: "Architecture",
    courses: [
      { name: "B.Arch", totalSemesters: 10 },
    ],
  },
  {
    name: "Business Management",
    courses: [
      { name: "BBA", totalSemesters: 6 },
      { name: "iMBA", totalSemesters: 10 },
      { name: "MBA", totalSemesters: 4 },
    ],
  },
  {
    name: "Business Administration",
    courses: [
      { name: "BBA", totalSemesters: 6 },
      { name: "MBA", totalSemesters: 4 },
    ],
  },
  {
    name: "Commerce",
    courses: [
      { name: "B.Com", totalSemesters: 6 },
    ],
  },
  {
    name: "Computer Applications",
    courses: [
      { name: "BCA", totalSemesters: 6 },
      { name: "MCA", totalSemesters: 4 },
      { name: "BSc-IT", totalSemesters: 6 },
      { name: "MSc-IT", totalSemesters: 4 },
    ],
  },
  {
    name: "Computer Science & IT",
    courses: [
      { name: "BCA", totalSemesters: 6 },
      { name: "MCA", totalSemesters: 4 },
      { name: "B.Tech CSE", totalSemesters: 8 },
      { name: "M.Tech CSE", totalSemesters: 4 },
    ],
  },
  {
    name: "Diploma Engineering (LJ Polytechnic)",
    courses: [
      { name: "Diploma Engineering", totalSemesters: 6 },
    ],
  },
  {
    name: "Doctoral Program (Ph.D.)",
    courses: [
      { name: "Ph.D.", totalSemesters: 6 },
    ],
  },
  {
    name: "Engineering",
    courses: [
      { name: "B.E.", totalSemesters: 8 },
      { name: "M.E.", totalSemesters: 4 },
      { name: "BTECH", totalSemesters: 8 },
      { name: "MTECH", totalSemesters: 4 },
    ],
  },
  {
    name: "Event Management",
    courses: [
      { name: "BBA (Event Management)", totalSemesters: 6 },
    ],
  },
  {
    name: "Information Technology",
    courses: [
      { name: "Bscit", totalSemesters: 6 },
      { name: "Mscit", totalSemesters: 4 },
    ],
  },
  {
    name: "Integrated Bachelor's Programme (After 10th)",
    courses: [
      { name: "Integrated Bachelor's Programme (After 10th)", totalSemesters: 8 },
    ],
  },
  {
    name: "Media and Communication",
    courses: [
      { name: "BA (Media & Communication)", totalSemesters: 6 },
      { name: "MA (Media & Communication)", totalSemesters: 4 },
    ],
  },
  {
    name: "Pharmacy",
    courses: [
      { name: "B.Pharm.", totalSemesters: 8 },
      { name: "M.Pharm.", totalSemesters: 4 },
    ],
  },
  {
    name: "Physiotherapy",
    courses: [
      { name: "BPT", totalSemesters: 8 },
      { name: "MPT", totalSemesters: 4 },
    ],
  },
  {
    name: "Planning",
    courses: [
      { name: "M.Plan", totalSemesters: 4 },
    ],
  },
  {
    name: "Sports Management",
    courses: [
      { name: "BBA (Sports Management)", totalSemesters: 6 },
    ],
  },
];

function normalizeName(name) {
  return name.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

try {
  await connectDatabase();

  for (const entry of catalog) {
    const normalizedDepartmentName = normalizeName(entry.name);
    let department = await Department.findOne({ normalizedName: normalizedDepartmentName });
    if (!department) {
      department = await Department.create({
        name: entry.name,
        normalizedName: normalizedDepartmentName,
      });
    }

    for (const courseEntry of entry.courses) {
      const normalizedCourseName = normalizeName(courseEntry.name);
      await Course.findOneAndUpdate(
        { department: department._id, normalizedName: normalizedCourseName },
        {
          $set: {
            name: courseEntry.name,
            normalizedName: normalizedCourseName,
            department: department._id,
            totalSemesters: courseEntry.totalSemesters,
          },
        },
        { upsert: true, new: true, runValidators: true },
      );
    }
  }

  console.log("Starter department and course catalog is ready.");
} catch (error) {
  console.error("Could not seed the department and course catalog:", error);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
