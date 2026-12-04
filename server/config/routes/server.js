import dotenv from "dotenv";
import express from "express";
import multer from "multer";
import connectDatabase from "../db.js";
import studentRoutes from "./studentRoutes.js";
import studentAuthRoutes from "./studentAuthRoutes.js";
import markRoutes from "./markRoutes.js";
import catalogRoutes from "./catalogRoutes.js";
import teacherRoutes from "./teacherRoutes.js";
import teacherAuthRoutes from "./teacherAuthRoutes.js";
import attendanceRoutes from "./attendanceRoutes.js";
import timetableRoutes from "./timetableRoutes.js";
import noticeRoutes from "./noticeRoutes.js";
import { fileURLToPath } from "node:url";

dotenv.config({ path: fileURLToPath(new URL("../../.env", import.meta.url)) });

const app = express();
const port = Number(process.env.PORT) || 5000;
const uploadDirectory = fileURLToPath(new URL("../../uploads/", import.meta.url));

app.use(express.json());
app.use("/uploads", express.static(uploadDirectory));
app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});
app.use("/api/students", studentRoutes);
app.use("/api/student-auth", studentAuthRoutes);
app.use("/api/marks", markRoutes);
app.use("/api/catalog", catalogRoutes);
app.use("/api/teachers", teacherRoutes);
app.use("/api/teacher-auth", teacherAuthRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/timetable", timetableRoutes);
app.use("/api/notices", noticeRoutes);

app.use((error, _request, response, _next) => {
  console.error(error);
  if (error instanceof multer.MulterError) {
    const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    return response.status(status).json({
      message: status === 413 ? "Profile photo must be smaller than 5 MB." : error.message,
    });
  }
  if (Number.isInteger(error.status) && error.status >= 400 && error.status < 600) {
    return response.status(error.status).json({ message: error.message });
  }
  response.status(500).json({ message: "Server error." });
});

async function startServer() {
  let attempt = 0;
  while (true) {
    attempt += 1;
    try {
      await connectDatabase();
      app.listen(port, () => {
        console.log(`Server running at http://localhost:${port}`);
      });
      return;
    } catch (error) {
      const retryDelay = Math.min(attempt * 2000, 15000);
      console.error(
        `Could not connect to MongoDB (attempt ${attempt}); retrying in ${retryDelay / 1000}s:`,
        error.message || error,
      );
      await new Promise((resolve) => setTimeout(resolve, retryDelay));
    }
  }
}

await startServer();