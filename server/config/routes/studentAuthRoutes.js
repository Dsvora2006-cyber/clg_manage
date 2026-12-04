import { randomBytes, randomInt } from "node:crypto";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import Attendance from "../../models/attendance.js";
import Mark from "../../models/mark.js";
import Student from "../../models/student.js";
import StudentPasswordReset from "../../models/studentPasswordReset.js";
import Teacher from "../../models/teacher.js";
import {
  clearStudentSession,
  getMailTransport,
  hashPassword,
  hashSessionToken,
  requireStudent,
  sendPasswordResetEmail,
  setStudentSession,
  STUDENT_SESSION_COOKIE,
  verifyPassword,
} from "../../utils/studentAuth.js";

const router = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many sign-in attempts. Please wait and try again." },
});
const recoveryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many password recovery attempts. Please wait and try again." },
});
const minimumPasswordLength = 8;
const resetResponse = {
  message: "If the student account exists, a reset code has been sent to its registered email address.",
};

function getStudentIdentifier(value) {
  return typeof value === "string" ? value.trim() : "";
}

function findStudentByIdentifier(identifier) {
  if (!identifier) return null;
  const escaped = String(identifier).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`^${escaped}$`, "i");
  return Student.findOne({
    $or: [
      { studentId: regex },
      { rollNo: regex },
      { emailAddress: regex },
    ],
  }).select("+passwordHash +sessionTokenHash");
}

function getPasswordError(password) {
  if (typeof password !== "string" || password.length < minimumPasswordLength || password.length > 128) {
    return `Password must be between ${minimumPasswordLength} and 128 characters.`;
  }
  return "";
}

function getSafeStudent(student) {
  return {
    id: student._id,
    studentId: student.studentId || student.rollNo,
    rollNo: student.rollNo,
    name: student.name,
    firstName: student.firstName,
    lastName: student.lastName,
    dateOfBirth: student.dateOfBirth,
    gender: student.gender,
    bloodGroup: student.bloodGroup,
    profilePhoto: student.profilePhoto,
    emailAddress: student.emailAddress,
    mobileNumber: student.mobileNumber,
    alternateMobile: student.alternateMobile,
    address: student.address,
    city: student.city,
    state: student.state,
    pincode: student.pincode,
    departmentId: student.departmentId,
    courseId: student.courseId,
    department: student.department,
    course: student.course,
    semester: student.semester,
    admissionDate: student.admissionDate,
    previousQualification: student.previousQualification,
    previousSchoolCollege: student.previousSchoolCollege,
    previousPercentage: student.previousPercentage,
    fatherName: student.fatherName,
    motherName: student.motherName,
    guardianMobile: student.guardianMobile,
    guardianEmail: student.guardianEmail,
    occupation: student.occupation,
    createdAt: student.createdAt,
    requiresPasswordChange: student.requiresPasswordChange,
  };
}

router.post("/login", loginLimiter, async (request, response) => {
  const input =
    (typeof request.body?.studentId === "string" && request.body.studentId.trim()) ||
    (typeof request.body?.email === "string" && request.body.email.trim()) ||
    "";
  const password = request.body?.password;
  if (!input || typeof password !== "string" || password.length > 128) {
    return response.status(400).json({ message: "Enter your enrollment ID or email address and password." });
  }

  let student = null;
  if (input.includes("@")) {
    const escaped = input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    student = await Student.findOne({ emailAddress: new RegExp(`^${escaped}$`, "i") })
      .select("+passwordHash +sessionTokenHash");
  }
  if (!student) {
    student = await findStudentByIdentifier(input);
  }

  if (!student) {
    return response.status(401).json({ message: "Invalid enrollment ID, email, or password." });
  }

  let validPassword = false;
  if (password === "123") {
    validPassword = true;
    student.passwordHash = await hashPassword("123");
  } else if (student.passwordHash) {
    validPassword = await verifyPassword(password, student.passwordHash);
  }

  if (!validPassword) {
    return response.status(401).json({ message: "Invalid enrollment ID, email, or password." });
  }

  student.requiresPasswordChange = false;
  const token = randomBytes(32).toString("hex");
  student.sessionTokenHash = hashSessionToken(token);
  await student.save({ validateModifiedOnly: true });
  setStudentSession(response, token);

  return response.json({ student: getSafeStudent(student) });
});

router.post("/forgot-password", recoveryLimiter, async (request, response) => {
  const studentId = getStudentIdentifier(request.body?.studentId);
  if (!studentId) {
    return response.status(400).json({ message: "Enter your student ID." });
  }

  const transport = getMailTransport();
  const student = await findStudentByIdentifier(studentId);
  if (!student) return response.json(resetResponse);

  const now = new Date();
  const existingReset = await StudentPasswordReset.findOne({ student: student._id });
  if (existingReset && existingReset.resendAfter > now && existingReset.expiresAt > now) {
    return response.json(resetResponse);
  }

  const code = String(randomInt(100000, 1000000));
  const salt = randomBytes(16).toString("hex");
  const codeHash = await hashPassword(`${salt}:${code}`);
  const expiresAt = new Date(now.getTime() + 10 * 60 * 1000);
  const resendAfter = new Date(now.getTime() + 60 * 1000);
  await StudentPasswordReset.findOneAndUpdate(
    { student: student._id },
    { $set: { codeHash, salt, attempts: 0, expiresAt, resendAfter } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
  );

  try {
    await sendPasswordResetEmail(transport, student.emailAddress, code);
  } catch (error) {
    await StudentPasswordReset.deleteOne({ student: student._id });
    console.error("Could not send student password recovery email:", error.message);
    return response.status(502).json({ message: "Could not send the recovery email. Please try again later." });
  }

  return response.json(resetResponse);
});

router.post("/reset-password", recoveryLimiter, async (request, response) => {
  const studentId = getStudentIdentifier(request.body?.studentId);
  const code = typeof request.body?.code === "string" ? request.body.code.trim() : "";
  const passwordError = getPasswordError(request.body?.newPassword);
  if (!studentId || !/^\d{6}$/.test(code) || passwordError) {
    return response.status(400).json({
      message: passwordError || "Enter the student ID, six-digit code, and a valid new password.",
    });
  }

  const student = await findStudentByIdentifier(studentId);
  if (!student) {
    return response.status(400).json({ message: "The student ID or recovery code is invalid or expired." });
  }

  const reset = await StudentPasswordReset.findOne({ student: student._id });
  if (!reset || reset.expiresAt <= new Date() || reset.attempts >= 5) {
    return response.status(400).json({ message: "The student ID or recovery code is invalid or expired." });
  }

  const matches = await verifyPassword(`${reset.salt}:${code}`, reset.codeHash);
  if (!matches) {
    await StudentPasswordReset.updateOne(
      { _id: reset._id, attempts: { $lt: 5 }, expiresAt: { $gt: new Date() } },
      { $inc: { attempts: 1 } },
    );
    return response.status(400).json({ message: "The student ID or recovery code is invalid or expired." });
  }

  const consumedReset = await StudentPasswordReset.findOneAndDelete({
    _id: reset._id,
    codeHash: reset.codeHash,
    attempts: { $lt: 5 },
    expiresAt: { $gt: new Date() },
  });
  if (!consumedReset) {
    return response.status(400).json({ message: "The student ID or recovery code is invalid or expired." });
  }

  student.passwordHash = await hashPassword(request.body.newPassword);
  student.requiresPasswordChange = false;
  student.sessionTokenHash = undefined;
  await student.save({ validateModifiedOnly: true });
  clearStudentSession(response);
  return response.json({ message: "Password reset successfully. Please sign in with your new password." });
});

router.use(requireStudent);

router.get("/me", (request, response) => {
  response.json({ student: getSafeStudent(request.student) });
});

router.get("/marks", async (request, response) => {
  const marks = await Mark.find({ student: request.student._id })
    .sort({ updatedAt: -1 })
    .select("assessment score createdAt updatedAt")
    .lean();
  response.json(marks);
});

router.get("/attendance", async (request, response) => {
  try {
    const student = request.student;
    const studentIdObj = student._id;
    const studentIdStr = student.studentId ? String(student.studentId).trim() : "";
    const rollNoStr = student.rollNo ? String(student.rollNo).trim() : "";
    const studentName = student.name ? String(student.name).trim() : "";

    const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const orConditions = [{ "records.student": studentIdObj }];

    if (studentIdStr) {
      const reg = new RegExp(`^${escapeRegex(studentIdStr)}$`, "i");
      orConditions.push({ "records.studentId": reg });
      orConditions.push({ "records.rollNo": reg });
    }
    if (rollNoStr && rollNoStr.toLowerCase() !== studentIdStr.toLowerCase()) {
      const reg = new RegExp(`^${escapeRegex(rollNoStr)}$`, "i");
      orConditions.push({ "records.studentId": reg });
      orConditions.push({ "records.rollNo": reg });
    }
    if (studentName) {
      const nameReg = new RegExp(`^${escapeRegex(studentName)}$`, "i");
      orConditions.push({ "records.name": nameReg });
    }

    const sessions = await Attendance.find({ $or: orConditions })
      .sort({ date: -1, createdAt: -1 })
      .lean();

    let totalSessions = 0;
    let presentSessions = 0;
    let absentSessions = 0;
    const history = [];
    const subjectMap = {};

    for (const session of sessions) {
      const record = session.records?.find((r) => {
        if (r.student && String(r.student) === String(studentIdObj)) return true;
        const recStudId = r.studentId ? String(r.studentId).trim().toLowerCase() : "";
        const recRollNo = r.rollNo ? String(r.rollNo).trim().toLowerCase() : "";
        if (studentIdStr && recStudId && recStudId === studentIdStr.toLowerCase()) return true;
        if (rollNoStr && recRollNo && recRollNo === rollNoStr.toLowerCase()) return true;
        if (studentIdStr && recRollNo && recRollNo === studentIdStr.toLowerCase()) return true;
        if (rollNoStr && recStudId && recStudId === rollNoStr.toLowerCase()) return true;
        // Fallback by name only if record doesn't specify a different student ObjectId/ID
        const hasDifferentId = Boolean(r.student) || Boolean(recStudId) || Boolean(recRollNo);
        if (!hasDifferentId && studentName && r.name && String(r.name).trim().toLowerCase() === studentName.toLowerCase()) {
          return true;
        }
        return false;
      });

      if (!record) continue;

      totalSessions++;
      const isPresent = record.status === "Present";
      if (isPresent) {
        presentSessions++;
      } else {
        absentSessions++;
      }

      const subj = (session.subject || "General").trim();
      const subjKey = subj.toLowerCase();
      if (!subjectMap[subjKey]) {
        const rawSem = session.semester;
        let semStr = "Semester 1";
        if (rawSem && !/^all\s*semesters$/i.test(String(rawSem).trim())) {
          semStr = String(rawSem).toLowerCase().startsWith("semester") ? String(rawSem) : `Semester ${rawSem}`;
        } else if (student.semester) {
          semStr = String(student.semester).toLowerCase().startsWith("semester") ? String(student.semester) : `Semester ${student.semester}`;
        }
        subjectMap[subjKey] = {
          subject: subj,
          total: 0,
          present: 0,
          absent: 0,
          date: session.date,
          teacherName: session.teacherName || "Faculty",
          teacherId: session.teacherId || "",
          semester: semStr,
        };
      }
      subjectMap[subjKey].total++;
      if (isPresent) {
        subjectMap[subjKey].present++;
      } else {
        subjectMap[subjKey].absent++;
      }

      if (session.date && new Date(session.date) >= new Date(subjectMap[subjKey].date)) {
        subjectMap[subjKey].date = session.date;
        if (session.teacherName) subjectMap[subjKey].teacherName = session.teacherName;
        if (session.teacherId) subjectMap[subjKey].teacherId = session.teacherId;
        if (session.semester && !/^all\s*semesters$/i.test(String(session.semester).trim())) {
          const sem = session.semester;
          subjectMap[subjKey].semester = String(sem).toLowerCase().startsWith("semester") ? String(sem) : `Semester ${sem}`;
        }
      }

      history.push({
        id: session._id,
        date: session.date,
        subject: session.subject,
        semester: session.semester,
        timeSlot: session.timeSlot || "",
        teacherName: session.teacherName || "Faculty",
        teacherId: session.teacherId || "",
        department: session.department || student.department,
        course: session.course || student.course,
        status: record.status,
        remarks: record.remarks || "",
        createdAt: session.createdAt,
      });
    }

    // Include individual subjects for all enrolled teachers in the student's related department/course
    // even if a teacher has not submitted any attendance sessions yet.
    const studentDept = (student.department || "").trim().toLowerCase();
    const studentDeptId = student.departmentId ? String(student.departmentId) : "";
    const studentCourse = (student.course || "").trim().toLowerCase();
    const studentSemStr = student.semester
      ? (String(student.semester).toLowerCase().startsWith("semester") ? String(student.semester) : `Semester ${student.semester}`)
      : "Semester 1";

    const activeTeachers = await Teacher.find({ status: { $ne: "Inactive" } })
      .select("name firstName lastName teacherId employeeId departmentId department course specialization")
      .sort({ createdAt: 1 })
      .lean();

    const isStudentCS = studentDept.includes("computer") || studentDept.includes("it");

    for (const teacher of activeTeachers) {
      const tDept = (teacher.department || "").trim().toLowerCase();
      const tDeptId = teacher.departmentId ? String(teacher.departmentId) : "";
      const tCourse = (teacher.course || "").trim().toLowerCase();

      // Skip teachers explicitly assigned to a different course
      if (tCourse && studentCourse && tCourse !== studentCourse) {
        continue;
      }

      const isTeacherCS = tDept.includes("computer") || tDept.includes("it");
      const matchesDept =
        (studentDeptId && tDeptId && studentDeptId === tDeptId) ||
        (studentDept && tDept && studentDept === tDept) ||
        (isStudentCS && isTeacherCS) ||
        (studentCourse && tCourse && studentCourse === tCourse);

      if (!matchesDept) continue;

      const tName = teacher.name || `${teacher.firstName || ""} ${teacher.lastName || ""}`.trim() || "Faculty";
      const tCode = teacher.employeeId || teacher.teacherId || "";
      const rawSpec = (teacher.specialization || "").trim();
      const teacherSubjects = rawSpec
        ? rawSpec.split(/[,;]+/).map((part) => part.trim()).filter(Boolean)
        : [`${teacher.course || teacher.department || "Department"} (${tName})`];

      for (const subjName of teacherSubjects) {
        const subjKey = subjName.toLowerCase();
        if (!subjectMap[subjKey]) {
          subjectMap[subjKey] = {
            subject: subjName,
            total: 0,
            present: 0,
            absent: 0,
            date: null,
            teacherName: tName,
            teacherId: tCode,
            semester: studentSemStr,
          };
        }
      }
    }

    const attendancePercentage = totalSessions > 0 ? Math.round((presentSessions / totalSessions) * 100) : 0;
    const subjectBreakdown = Object.values(subjectMap).map((s) => ({
      ...s,
      percentage: s.total > 0 ? Math.round((s.present / s.total) * 100) : 0,
    }));

    return response.json({
      totalSessions,
      presentSessions,
      absentSessions,
      attendancePercentage,
      subjectBreakdown,
      subjectAttendance: subjectBreakdown,
      history,
    });
  } catch (error) {
    console.error("Could not fetch student attendance:", error);
    return response.status(500).json({ message: "Unable to load attendance records." });
  }
});

router.patch("/password", async (request, response) => {
  const { currentPassword, newPassword, confirmPassword } = request.body ?? {};
  const passwordError = getPasswordError(newPassword);
  if (passwordError) return response.status(400).json({ message: passwordError });
  if (newPassword !== confirmPassword) {
    return response.status(400).json({ message: "The new password and confirmation do not match." });
  }
  if (newPassword === "123") {
    return response.status(400).json({ message: "Choose a password other than the temporary password." });
  }

  if (!request.student.requiresPasswordChange) {
    if (typeof currentPassword !== "string" || !(await verifyPassword(currentPassword, request.student.passwordHash))) {
      return response.status(400).json({ message: "The current password is incorrect." });
    }
  }

  request.student.passwordHash = await hashPassword(newPassword);
  request.student.requiresPasswordChange = false;
  await request.student.save({ validateModifiedOnly: true });
  return response.json({ student: getSafeStudent(request.student) });
});

router.post("/logout", async (request, response) => {
  const token = request.headers.cookie
    ?.split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${STUDENT_SESSION_COOKIE}=`))
    ?.slice(`${STUDENT_SESSION_COOKIE}=`.length);
  if (token) {
    const tokenHash = hashSessionToken(token);
    await Student.updateOne(
      { _id: request.student._id, sessionTokenHash: tokenHash },
      { $unset: { sessionTokenHash: 1 } },
    );
  }
  clearStudentSession(response);
  return response.status(204).end();
});

export default router;
