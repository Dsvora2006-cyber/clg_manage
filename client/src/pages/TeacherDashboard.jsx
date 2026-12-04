import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const currentDate = new Date();
const todayDateString = currentDate.toLocaleDateString("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
});

function getInitials(name) {
  if (!name) return "TC";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatDate(dateValue) {
  if (!dateValue) return "—";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

function BarcodeDisplay({ value }) {
  const bars = [3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 1, 3, 4, 1, 2, 3, 1, 4, 2, 1, 3, 2, 4, 1, 2, 3, 1, 2];
  return (
    <div className="sp-idcard-barcode" aria-label={`Barcode: ${value}`}>
      <div className="sp-barcode-lines">
        {bars.map((width, idx) => (
          <span
            key={idx}
            className="sp-barcode-bar"
            style={{
              width: `${width}px`,
              opacity: idx % 2 === 0 ? 1 : 0.85,
            }}
          />
        ))}
      </div>
      <span className="sp-barcode-num">{value || "FACULTY-ID"}</span>
    </div>
  );
}

const mockSchedule = [
  { day: "Monday", time: "09:30 - 11:00 AM", subject: "Full Stack Web Development", room: "Computer Lab 4", code: "MCA-301", semester: "Sem 3" },
  { day: "Monday", time: "01:30 - 03:00 PM", subject: "Advanced Database Systems", room: "Hall B-10", code: "MCA-302", semester: "Sem 3" },
  { day: "Tuesday", time: "10:30 - 12:00 PM", subject: "Cloud Application Deployment", room: "Server Lab", code: "MCA-305", semester: "Sem 3" },
  { day: "Wednesday", time: "09:00 - 10:30 AM", subject: "Full Stack Web Development", room: "Computer Lab 4", code: "MCA-301", semester: "Sem 3" },
  { day: "Wednesday", time: "02:00 - 04:00 PM", subject: "Capstone Project Mentorship", room: "Faculty Room 12", code: "PR-310", semester: "Sem 4" },
  { day: "Thursday", time: "11:00 - 12:30 PM", subject: "Advanced Database Systems Lab", room: "DB Lab 2", code: "MCA-302P", semester: "Sem 3" },
  { day: "Friday", time: "10:00 - 11:30 AM", subject: "Emerging Tech Seminar", room: "Auditorium 2", code: "SEM-401", semester: "All Faculty" },
];

const ALL_SUBJECTS = [
  "Full Stack Web Development",
  "Advanced Database Systems",
  "Cloud Application Deployment",
  "Data Structures & Algorithms",
  "Database Management Systems (DBMS)",
  "Operating Systems",
  "Software Engineering",
  "Computer Networks & Security",
  "Object Oriented Programming (Java)",
  "Python Programming & Data Science",
  "Web Architecture & UI/UX Design",
  "Artificial Intelligence & Machine Learning",
  "Advanced Database Systems Lab",
  "Full Stack Web Development Lab",
  "Cloud & DevOps Practical Lab",
  "Capstone Project Mentorship",
  "Financial Accounting",
  "Business Economics & Statistics",
  "Corporate Law & Governance",
  "Marketing Management",
  "Human Resource Management",
  "Taxation & Auditing",
  "Banking & Financial Services",
  "Discrete Mathematics",
  "Mathematics",
  "Digital Electronics & Logic Design",
  "Computer Organization & Architecture",
  "Theory of Computation",
  "Technical Communication & Soft Skills",
  "Cyber Law & Professional Ethics",
  "Custom / Other Subject...",
];

const ALL_SEMESTERS = [
  "Semester 1",
  "Semester 2",
  "Semester 3",
  "Semester 4",
  "Semester 5",
  "Semester 6",
  "Semester 7",
  "Semester 8",
];

const ATTENDANCE_SEMESTERS = [
  "All Semesters",
  "Semester 1",
  "Semester 2",
  "Semester 3",
  "Semester 4",
  "Semester 5",
  "Semester 6",
  "Semester 7",
  "Semester 8",
];

const ATTENDANCE_TIME_SLOTS = [
  "08:30 - 09:30 AM",
  "09:30 - 10:30 AM",
  "10:30 - 11:30 AM",
  "11:45 - 12:45 PM",
  "01:30 - 02:30 PM",
  "02:30 - 03:30 PM",
  "03:30 - 04:30 PM",
];

function getScoreEvaluation(val) {
  if (val === undefined || val === null || String(val).trim() === "") {
    return { label: "Not Entered", badgeClass: "sp-badge-pending", isPass: null };
  }
  const n = Number(val);
  if (Number.isNaN(n) || n < 0 || n > 100) {
    return { label: "Invalid Score", badgeClass: "sp-badge-fail", isPass: false };
  }
  if (n >= 85) return { label: "A+ Distinction", badgeClass: "sp-badge-grade-aplus", isPass: true };
  if (n >= 70) return { label: "A First Class", badgeClass: "sp-badge-grade-a", isPass: true };
  if (n >= 55) return { label: "B Second Class", badgeClass: "sp-badge-grade-b", isPass: true };
  if (n >= 40) return { label: "Pass", badgeClass: "sp-badge-pass", isPass: true };
  return { label: "Needs Retest", badgeClass: "sp-badge-fail", isPass: false };
}

function TeacherDashboard({ initialTab = "attendance" }) {
  const navigate = useNavigate();

  // Instant render from localStorage cache
  const [teacher, setTeacher] = useState(() => {
    try {
      const saved = localStorage.getItem("teacher_session");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState(initialTab); // "idcard" | "students" | "marks" | "schedule" | "attendance"
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState([]);
  const [isLoading, setIsLoading] = useState(!teacher);
  const [studentSearch, setStudentSearch] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Batch mark entry modal state
  const [showMarkModal, setShowMarkModal] = useState(false);
  const [examTitle, setExamTitle] = useState("Midterm Exam");
  const [selectedSubject, setSelectedSubject] = useState("Full Stack Web Development");
  const [customSubject, setCustomSubject] = useState("");
  const [selectedSemester, setSelectedSemester] = useState("Semester 3");
  const [batchScores, setBatchScores] = useState({});
  const [batchFilter, setBatchFilter] = useState("");
  const [batchSaving, setBatchSaving] = useState(false);
  const [batchFeedback, setBatchFeedback] = useState({ text: "", isError: false });

  // Attendance Page State
  const [attendanceDate, setAttendanceDate] = useState(() => {
    const d = new Date();
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0"),
    ].join("-");
  });
  const [attendanceSubject, setAttendanceSubject] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("teacher_session") || "null");
      const spec = saved?.specialization?.trim();
      return spec || ALL_SUBJECTS[0];
    } catch {
      return ALL_SUBJECTS[0];
    }
  });
  const hasEditedAttendanceSubjectRef = useRef(false);
  const [attendanceCustomSubject, setAttendanceCustomSubject] = useState("");
  const [attendanceSemester, setAttendanceSemester] = useState("All Semesters");
  const [attendanceTimeSlot, setAttendanceTimeSlot] = useState("09:30 - 10:30 AM");
  const [attendanceSearch, setAttendanceSearch] = useState("");
  // Radio button attendance map: studentId -> "Present" | "Absent"
  const [attendanceRadioMap, setAttendanceRadioMap] = useState({});
  const [attendanceRemarksMap, setAttendanceRemarksMap] = useState({});
  const [isSavingAttendance, setIsSavingAttendance] = useState(false);
  const [attendanceFeedback, setAttendanceFeedback] = useState(null);
  const [recentAttendanceSessions, setRecentAttendanceSessions] = useState([]);
  const [isLoadingAttendanceHistory, setIsLoadingAttendanceHistory] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState(null);

  // Schedule & Notices Management State
  const [scheduleSubTab, setScheduleSubTab] = useState("timetable"); // "timetable" | "notices"
  const [timetableSlots, setTimetableSlots] = useState([]);
  const [notices, setNotices] = useState([]);
  // Batch Multi-Subject Timetable Builder State
  const createBlankSlotRow = (day = "Monday", sem = "Semester 3", dept = "", crs = "") => ({
    id: Date.now() + Math.random().toString(36).slice(2, 7),
    day,
    time: ATTENDANCE_TIME_SLOTS[0] || "09:30 - 10:30 AM",
    subject: ALL_SUBJECTS[0] || "Full Stack Web Development",
    customSubject: "",
    code: "",
    room: "Lecture Hall 1",
    department: dept,
    course: crs,
    semester: sem,
  });

  const [departmentsList, setDepartmentsList] = useState([]);
  const [coursesList, setCoursesList] = useState([]);
  const [generatorDepartment, setGeneratorDepartment] = useState("");
  const [generatorCourse, setGeneratorCourse] = useState("");
  const [generatorSemester, setGeneratorSemester] = useState("Semester 3");
  const [batchRows, setBatchRows] = useState(() => [
    createBlankSlotRow("Monday", "Semester 3"),
    createBlankSlotRow("Tuesday", "Semester 3"),
    createBlankSlotRow("Wednesday", "Semester 3"),
  ]);
  const [ttFilterDepartment, setTtFilterDepartment] = useState("All Departments");
  const [ttFilterSemester, setTtFilterSemester] = useState("All Semesters");
  const [isSavingBatchSlots, setIsSavingBatchSlots] = useState(false);
  const [slotFeedback, setSlotFeedback] = useState(null);

  // Notice Form State
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeTag, setNoticeTag] = useState("academic");
  const [noticeDepartment, setNoticeDepartment] = useState("All Departments");
  const [noticeSemester, setNoticeSemester] = useState("All Semesters");
  const [noticeDescription, setNoticeDescription] = useState("");
  const [isPublishingNotice, setIsPublishingNotice] = useState(false);
  const [noticeFeedback, setNoticeFeedback] = useState(null);

  // Fetch live teacher session and academic data
  useEffect(() => {
    let isMounted = true;

    // 1. Fetch teacher session from backend
    fetch("/api/teacher-auth/me")
      .then((res) => {
        if (!res.ok) throw new Error("Not authenticated");
        return res.json();
      })
      .then((data) => {
        if (isMounted && data.teacher) {
          setTeacher(data.teacher);
          localStorage.setItem("teacher_session", JSON.stringify(data.teacher));
          if (data.teacher.department) {
            setGeneratorDepartment(data.teacher.department);
            setNoticeDepartment(data.teacher.department);
          }
          if (data.teacher.course) {
            setGeneratorCourse(data.teacher.course);
          }
          if (data.teacher.specialization?.trim() && !hasEditedAttendanceSubjectRef.current) {
            setAttendanceSubject(data.teacher.specialization.trim());
          }
        }
      })
      .catch(() => {
        const saved = localStorage.getItem("teacher_session");
        if (!saved && isMounted) {
          navigate("/login", { replace: true });
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    // 2. Fetch students
    fetch("/api/students")
      .then((r) => r.json())
      .then((data) => {
        if (isMounted && Array.isArray(data)) setStudents(data);
      })
      .catch(() => { });

    // 3. Fetch marks
    fetch("/api/marks")
      .then((r) => r.json())
      .then((data) => {
        if (isMounted && Array.isArray(data)) setMarks(data);
      })
      .catch(() => { });

    // 4. Fetch catalog departments and courses for timetable & notice targeting
    fetch("/api/catalog/departments")
      .then((r) => r.json())
      .then((data) => {
        if (isMounted && Array.isArray(data)) setDepartmentsList(data);
      })
      .catch(() => { });

    fetch("/api/catalog/courses")
      .then((r) => r.json())
      .then((data) => {
        if (isMounted && Array.isArray(data)) setCoursesList(data);
      })
      .catch(() => { });

    return () => {
      isMounted = false;
    };
  }, [navigate]);

  const handleLogout = async () => {
    try {
      await fetch("/api/teacher-auth/logout", { method: "POST" });
    } catch {
      // Ignore
    }
    localStorage.removeItem("teacher_session");
    navigate("/login", { replace: true });
  };

  const handlePrint = () => {
    window.print();
  };

  const fetchTimetable = useCallback(async () => {
    try {
      const res = await fetch("/api/timetable");
      const data = await res.json();
      if (Array.isArray(data)) setTimetableSlots(data);
    } catch (e) {
      console.error("Could not fetch timetable:", e);
    }
  }, []);

  const fetchNotices = useCallback(async () => {
    try {
      const res = await fetch("/api/notices");
      const data = await res.json();
      if (Array.isArray(data)) setNotices(data);
    } catch (e) {
      console.error("Could not fetch notices:", e);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "schedule") {
      fetchTimetable();
      fetchNotices();
    }
  }, [activeTab, fetchTimetable, fetchNotices]);

  const handleAddBatchRow = (day = "Monday") => {
    setBatchRows((prev) => [
      ...prev,
      createBlankSlotRow(day, generatorSemester, generatorDepartment, generatorCourse),
    ]);
  };

  const handleAddWeekTemplate = () => {
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    const newRows = days.map((d) =>
      createBlankSlotRow(d, generatorSemester, generatorDepartment, generatorCourse)
    );
    setBatchRows((prev) => [...prev, ...newRows]);
  };

  const handleUpdateBatchRow = (id, field, value) => {
    setBatchRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    );
  };

  const handleRemoveBatchRow = (id) => {
    setBatchRows((prev) => prev.filter((r) => r.id !== id));
  };

  const handleClearBatchRows = () => {
    setBatchRows([
      createBlankSlotRow("Monday", generatorSemester, generatorDepartment, generatorCourse),
    ]);
  };

  const handleSaveAllBatchSlots = async (e) => {
    e?.preventDefault();
    if (!batchRows.length) {
      setSlotFeedback({ text: "Please add at least one lecture row to generate the timetable.", isError: true });
      return;
    }

    const formattedSlots = [];
    for (const row of batchRows) {
      const effSubj = row.subject === "Custom / Other Subject..." ? row.customSubject.trim() : row.subject;
      if (!effSubj) {
        setSlotFeedback({ text: `Please specify a subject for the ${row.day} (${row.time}) row.`, isError: true });
        return;
      }
      const effDept = (row.department || generatorDepartment || teacher?.department || "").trim();
      const effCourse = (row.course || generatorCourse || teacher?.course || "").trim();

      formattedSlots.push({
        day: row.day,
        time: row.time,
        subject: effSubj,
        code: (row.code || "").trim(),
        room: (row.room || "").trim() || "Lecture Hall 1",
        instructor: teacher?.name || "Faculty",
        teacherId: teacher?.teacherId || teacher?.employeeId || "",
        department: effDept === "All Departments" ? "" : effDept,
        course: effCourse === "All Courses" ? "" : effCourse,
        semester: row.semester || generatorSemester,
      });
    }

    setIsSavingBatchSlots(true);
    setSlotFeedback(null);
    try {
      const res = await fetch("/api/timetable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slots: formattedSlots }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to generate timetable slots.");

      setSlotFeedback({
        text: `✓ Successfully generated ${formattedSlots.length} lecture timetable slots!`,
        isError: false,
      });
      setBatchRows([
        createBlankSlotRow("Monday", generatorSemester, generatorDepartment, generatorCourse),
        createBlankSlotRow("Tuesday", generatorSemester, generatorDepartment, generatorCourse),
      ]);
      fetchTimetable();
    } catch (err) {
      setSlotFeedback({ text: err.message || "Error generating timetable slots.", isError: true });
    } finally {
      setIsSavingBatchSlots(false);
    }
  };

  const handleDeleteSlot = async (slotId) => {
    if (!window.confirm("Remove this lecture slot from the schedule?")) return;
    try {
      const res = await fetch(`/api/timetable/${slotId}`, { method: "DELETE" });
      if (res.ok) {
        setTimetableSlots((prev) => prev.filter((s) => s._id !== slotId));
      }
    } catch (err) {
      console.error("Could not delete slot:", err);
    }
  };

  const handlePublishNotice = async (e) => {
    e?.preventDefault();
    if (!noticeTitle.trim() || !noticeDescription.trim()) {
      setNoticeFeedback({ text: "Please enter both a title and description for the notice.", isError: true });
      return;
    }
    setIsPublishingNotice(true);
    setNoticeFeedback(null);
    try {
      const res = await fetch("/api/notices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: noticeTitle.trim(),
          description: noticeDescription.trim(),
          tag: noticeTag,
          semester: noticeSemester,
          department: noticeDepartment === "All Departments" ? "" : (noticeDepartment || teacher?.department || ""),
          course: teacher?.course || "",
          instructor: teacher?.name || "Faculty",
          teacherId: teacher?.teacherId || teacher?.employeeId || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to publish notice.");
      setNoticeFeedback({ text: "Notice broadcast successfully to students!", isError: false });
      setNoticeTitle("");
      setNoticeDescription("");
      fetchNotices();
    } catch (err) {
      setNoticeFeedback({ text: err.message || "Error publishing notice.", isError: true });
    } finally {
      setIsPublishingNotice(false);
    }
  };

  const handleDeleteNotice = async (noticeId) => {
    if (!window.confirm("Delete this notice? Students will no longer see it.")) return;
    try {
      const res = await fetch(`/api/notices/${noticeId}`, { method: "DELETE" });
      if (res.ok) {
        setNotices((prev) => prev.filter((n) => n._id !== noticeId));
      }
    } catch (err) {
      console.error("Could not delete notice:", err);
    }
  };

  const teacherDepartment = teacher?.department || "Computer Science & IT";
  const teacherCourse = teacher?.course || "MCA";
  const teacherId = teacher?.employeeId || teacher?.teacherId || "TEACH-2026-01";
  const teacherName = teacher?.name || (teacher?.firstName ? `${teacher.firstName} ${teacher.lastName}` : "Faculty Member");
  const initials = getInitials(teacherName);
  const photoUrl = teacher?.profilePhoto;

  // Filter students so teacher ONLY sees students of their own department
  const departmentStudents = useMemo(() => {
    if (!teacher) return [];
    const tDept = (teacher.department || "").trim().toLowerCase();
    const tDeptId = teacher.departmentId ? String(teacher.departmentId) : "";
    const tCourse = (teacher.course || "").trim().toLowerCase();

    return students.filter((s) => {
      const sDept = (s.department || "").trim().toLowerCase();
      const sDeptId = s.departmentId ? String(s.departmentId) : "";
      const sCourse = (s.course || "").trim().toLowerCase();

      // 1. Direct departmentId match
      if (tDeptId && sDeptId && sDeptId === tDeptId) {
        return true;
      }
      // 2. Department name match
      if (tDept && sDept && sDept === tDept) {
        return true;
      }
      // 3. Related Computer Science / IT / Applications alias match
      const isTeacherCS = tDept.includes("computer") || tDept.includes("it");
      const isStudentCS = sDept.includes("computer") || sDept.includes("it");
      if (isTeacherCS && isStudentCS) {
        return true;
      }
      // 4. Course match (e.g. teacher teaches MCA, student is MCA)
      if (tCourse && sCourse && sCourse === tCourse) {
        return true;
      }
      // 5. Fallback for older records without department field: check if course matches
      if (!sDept && tCourse && sCourse === tCourse) {
        return true;
      }
      return false;
    });
  }, [students, teacher]);

  // Search filter within department students only
  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return departmentStudents.filter((s) => {
      if (!q) return true;
      return [s.name, s.studentId, s.rollNo, s.course, s.emailAddress].some(
        (v) => v && String(v).toLowerCase().includes(q),
      );
    });
  }, [departmentStudents, studentSearch]);

  // Only show marks of students from the teacher's department
  const departmentMarks = useMemo(() => {
    if (!departmentStudents.length) return [];
    const deptStudentIds = new Set(
      departmentStudents.map((s) => s.studentId || s.rollNo || s._id).filter(Boolean),
    );
    const deptStudentNames = new Set(
      departmentStudents.map((s) => (s.name || "").trim().toLowerCase()).filter(Boolean),
    );
    return marks.filter((m) => {
      const sId = m.student?.studentId || m.student?.rollNo || m.student?._id;
      const sName = (m.student?.name || "").trim().toLowerCase();
      return (sId && deptStudentIds.has(sId)) || (sName && deptStudentNames.has(sName));
    });
  }, [marks, departmentStudents]);

  // Derived effective subject name
  const effectiveSubject = useMemo(() => {
    if (selectedSubject === "Custom / Other Subject...") {
      return customSubject.trim();
    }
    return selectedSubject;
  }, [selectedSubject, customSubject]);

  // Filter students within modal strictly by the selected semester and search query
  const modalFilteredStudents = useMemo(() => {
    const targetSem = Number(String(selectedSemester || "").replace(/\D/g, "")) || 0;

    const semStudents = departmentStudents.filter((s) => {
      if (!targetSem) return true;
      const sSem = Number(String(s.semester || "").replace(/\D/g, "")) || 1;
      return sSem === targetSem;
    });

    const q = batchFilter.trim().toLowerCase();
    if (!q) return semStudents;
    return semStudents.filter((s) => {
      return [s.name, s.studentId, s.rollNo, s.course].some(
        (v) => v && String(v).toLowerCase().includes(q),
      );
    });
  }, [departmentStudents, selectedSemester, batchFilter]);

  // Count how many students in the selected semester have an entered score
  const filledCount = useMemo(() => {
    return modalFilteredStudents.filter((s) => {
      const v = batchScores[s._id];
      return v !== undefined && v !== null && String(v).trim() !== "" && !Number.isNaN(Number(v));
    }).length;
  }, [modalFilteredStudents, batchScores]);

  // Load existing recorded scores for a given exam title, subject, and semester
  const loadExamScores = (title, subject, semester) => {
    const tKey = (title || "").trim().toLowerCase();
    const sKey = (subject || "").trim().toLowerCase();
    const semKey = (semester || "").trim().toLowerCase();
    const loaded = {};

    departmentStudents.forEach((student) => {
      const sId = student._id;
      const roll = student.rollNo || student.studentId;

      const found = marks.find((m) => {
        const mStudentId = m.student?._id;
        const mRoll = m.student?.rollNo || m.student?.studentId;
        const matchesStudent =
          (mStudentId && String(mStudentId) === String(sId)) ||
          (mRoll && roll && String(mRoll).toLowerCase() === String(roll).toLowerCase());
        if (!matchesStudent) return false;

        const mKey = (m.assessmentKey || "").trim().toLowerCase();
        const mAssessment = (m.assessment || "").trim().toLowerCase();
        const mSubject = (m.subject || "").trim().toLowerCase();
        const mSemester = (m.semester || "").trim().toLowerCase();

        if (tKey && sKey && semKey) {
          const expectedKey = `${tKey}__${sKey}__${semKey}`;
          if (mKey === expectedKey) return true;
          if (mKey.includes(tKey) && mKey.includes(sKey) && (mSemester === semKey || mKey.includes(semKey))) return true;
        } else if (tKey && sKey) {
          if (mKey.includes(tKey) && (mSubject === sKey || mKey.includes(sKey))) return true;
        } else if (tKey) {
          if (mAssessment.includes(tKey) || mKey.includes(tKey)) return true;
        }
        return false;
      });

      if (found && found.score !== undefined && found.score !== null) {
        loaded[sId] = String(found.score);
      } else {
        loaded[sId] = "";
      }
    });

    setBatchScores(loaded);
  };

  const handleOpenBatchModal = () => {
    setBatchFilter("");
    setBatchFeedback({ text: "", isError: false });
    loadExamScores(examTitle, effectiveSubject, selectedSemester);
    setShowMarkModal(true);
  };

  const handleExamTitleChange = (val) => {
    setExamTitle(val);
    loadExamScores(val, effectiveSubject, selectedSemester);
  };

  const handleSubjectChange = (newSubj) => {
    setSelectedSubject(newSubj);
    const targetSubj = newSubj === "Custom / Other Subject..." ? customSubject.trim() : newSubj;
    loadExamScores(examTitle, targetSubj, selectedSemester);
  };

  const handleCustomSubjectChange = (val) => {
    setCustomSubject(val);
    loadExamScores(examTitle, val.trim(), selectedSemester);
  };

  const handleSemesterChange = (newSem) => {
    setSelectedSemester(newSem);
    loadExamScores(examTitle, effectiveSubject, newSem);
  };

  const handleScoreChange = (studentId, val) => {
    setBatchScores((prev) => ({
      ...prev,
      [studentId]: val,
    }));
  };

  const handleFillPassToBlanks = () => {
    setBatchScores((prev) => {
      const updated = { ...prev };
      modalFilteredStudents.forEach((s) => {
        if (!updated[s._id] || String(updated[s._id]).trim() === "") {
          updated[s._id] = "40";
        }
      });
      return updated;
    });
  };

  const handleClearAllScores = () => {
    setBatchScores((prev) => {
      const cleared = { ...prev };
      modalFilteredStudents.forEach((s) => {
        cleared[s._id] = "";
      });
      return cleared;
    });
  };

  const handleBatchSubmit = async (e) => {
    e.preventDefault();
    setBatchFeedback({ text: "", isError: false });

    const cleanTitle = examTitle.trim();
    if (!cleanTitle) {
      setBatchFeedback({ text: "Please enter an examination or test title.", isError: true });
      return;
    }
    if (!effectiveSubject) {
      setBatchFeedback({ text: "Please select or enter a subject.", isError: true });
      return;
    }
    if (!selectedSemester) {
      setBatchFeedback({ text: "Please select a semester.", isError: true });
      return;
    }

    const payloadMarks = [];
    for (const student of modalFilteredStudents) {
      const val = batchScores[student._id];
      if (val !== undefined && val !== null && String(val).trim() !== "") {
        const num = Number(val);
        if (!Number.isFinite(num) || num < 0 || num > 100) {
          setBatchFeedback({
            text: `Invalid score "${val}" for ${student.name}. Must be between 0 and 100.`,
            isError: true,
          });
          return;
        }
        payloadMarks.push({
          studentId: student._id,
          score: num,
        });
      }
    }

    if (payloadMarks.length === 0) {
      setBatchFeedback({
        text: `Please enter marks for at least one student in ${selectedSemester} before saving.`,
        isError: true,
      });
      return;
    }

    setBatchSaving(true);
    try {
      const response = await fetch("/api/marks/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assessment: cleanTitle,
          subject: effectiveSubject,
          semester: selectedSemester,
          marks: payloadMarks,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to record marks.");
      }

      // Refresh marks list from database
      const marksRes = await fetch("/api/marks").then((r) => r.json());
      if (Array.isArray(marksRes)) setMarks(marksRes);

      setBatchFeedback({
        text: `Successfully recorded marks for ${data.count || payloadMarks.length} students in ${cleanTitle} (${effectiveSubject} - ${selectedSemester})!`,
        isError: false,
      });

      // Switch to marks tab so teacher sees the updated table
      setActiveTab("marks");

      // Auto close after brief notification
      setTimeout(() => {
        setShowMarkModal(false);
        setBatchFeedback({ text: "", isError: false });
      }, 1000);
    } catch (err) {
      setBatchFeedback({
        text: err.message || "An error occurred while saving marks.",
        isError: true,
      });
    } finally {
      setBatchSaving(false);
    }
  };

  // ==========================================
  // ATTENDANCE METHODS & STATE LOGIC
  // ==========================================

  // Available subjects (teacher's specialization appears first so new teachers default to their own subject)
  const availableSubjects = useMemo(() => {
    const spec = teacher?.specialization?.trim();
    if (!spec) return ALL_SUBJECTS;
    const withoutSpec = ALL_SUBJECTS.filter((s) => s.toLowerCase() !== spec.toLowerCase());
    return [spec, ...withoutSpec];
  }, [teacher?.specialization]);

  // Effective Subject for attendance
  const effectiveAttendanceSubject = useMemo(() => {
    if (attendanceSubject === "Custom / Other Subject...") {
      return attendanceCustomSubject.trim();
    }
    return attendanceSubject;
  }, [attendanceSubject, attendanceCustomSubject]);

  // Filter students within the teacher's department and selected semester for attendance
  const attendanceFilteredStudents = useMemo(() => {
    const isAll = !attendanceSemester || attendanceSemester === "All Semesters";
    const targetSem = isAll ? 0 : (Number(String(attendanceSemester || "").replace(/\D/g, "")) || 0);

    const semStudents = departmentStudents.filter((s) => {
      if (!targetSem) return true;
      const sSem = Number(String(s.semester || "").replace(/\D/g, "")) || 1;
      return sSem === targetSem;
    });

    const q = attendanceSearch.trim().toLowerCase();
    if (!q) return semStudents;
    return semStudents.filter((s) => {
      return [s.name, s.studentId, s.rollNo, s.course, s.emailAddress].some(
        (v) => v && String(v).toLowerCase().includes(q),
      );
    });
  }, [departmentStudents, attendanceSemester, attendanceSearch]);

  // Live Attendance Metric Counts (Only Present and Absent)
  const attendanceStats = useMemo(() => {
    const total = attendanceFilteredStudents.length;
    let present = 0;
    let absent = 0;

    attendanceFilteredStudents.forEach((s) => {
      const st = attendanceRadioMap[s._id];
      if (st === "Present") present++;
      else if (st === "Absent") absent++;
    });

    const marked = present + absent;
    const unmarked = Math.max(0, total - marked);
    const presentPercent = total > 0 ? Math.round((present / total) * 100) : 0;
    const absentPercent = total > 0 ? Math.round((absent / total) * 100) : 0;

    return {
      total,
      present,
      absent,
      unmarked,
      marked,
      presentPercent,
      absentPercent,
    };
  }, [attendanceFilteredStudents, attendanceRadioMap]);

  // Fetch recent attendance history taken by this faculty
  const fetchRecentSessions = useCallback(async () => {
    if (!teacher) return;
    setIsLoadingAttendanceHistory(true);
    try {
      const params = new URLSearchParams({
        department: teacherDepartment,
        teacherId: teacherId,
        limit: "10",
      });
      const res = await fetch(`/api/attendance/recent?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setRecentAttendanceSessions(data);
        }
      }
    } catch {
      // Ignore
    } finally {
      setIsLoadingAttendanceHistory(false);
    }
  }, [teacher, teacherDepartment, teacherId]);

  // Refresh recent attendance history when opening the attendance tab
  useEffect(() => {
    let isCancelled = false;
    if (activeTab === "attendance" && teacher) {
      const histParams = new URLSearchParams({
        department: teacherDepartment,
        teacherId: teacherId,
        limit: "25",
      });
      fetch(`/api/attendance/recent?${histParams.toString()}`)
        .then((res) => (res.ok ? res.json() : []))
        .then((data) => {
          if (!isCancelled && Array.isArray(data)) {
            setRecentAttendanceSessions(data);
          }
        })
        .catch(() => { });
    }

    return () => {
      isCancelled = true;
    };
  }, [activeTab, teacher, teacherDepartment, teacherId]);

  // Handle radio button toggle for a student
  const handleRadioChange = (studentId, status) => {
    setAttendanceRadioMap((prev) => ({
      ...prev,
      [studentId]: status,
    }));
  };

  // Handle remarks change for a student
  const handleRemarkChange = (studentId, remarks) => {
    setAttendanceRemarksMap((prev) => ({
      ...prev,
      [studentId]: remarks,
    }));
  };

  // Mark all students currently visible with one click
  const markAllStatus = (status) => {
    setAttendanceRadioMap((prev) => {
      const updated = { ...prev };
      attendanceFilteredStudents.forEach((s) => {
        updated[s._id] = status;
      });
      return updated;
    });
  };

  // Reset all marks
  const resetAllStatus = () => {
    setAttendanceRadioMap((prev) => {
      const updated = { ...prev };
      attendanceFilteredStudents.forEach((s) => {
        delete updated[s._id];
      });
      return updated;
    });
  };

  // Submit / save attendance sheet to MongoDB
  const handleSaveAttendance = async (e) => {
    if (e) e.preventDefault();
    setAttendanceFeedback(null);

    if (!effectiveAttendanceSubject) {
      setAttendanceFeedback({ isError: true, text: "Please specify a subject for attendance." });
      return;
    }
    if (!attendanceDate) {
      setAttendanceFeedback({ isError: true, text: "Please pick an attendance date." });
      return;
    }
    if (attendanceFilteredStudents.length === 0) {
      setAttendanceFeedback({ isError: true, text: `No students found in ${attendanceSemester} to mark attendance.` });
      return;
    }

    const records = attendanceFilteredStudents.map((s) => {
      const currentStatus = attendanceRadioMap[s._id] || "Present";
      return {
        student: s._id,
        studentId: s.studentId || s.rollNo,
        name: s.name,
        rollNo: s.rollNo || s.studentId,
        status: currentStatus,
        remarks: attendanceRemarksMap[s._id] || "",
      };
    });

    setIsSavingAttendance(true);
    try {
      const response = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingSessionId ? { sessionId: editingSessionId } : {}),
          teacher: teacher?._id,
          teacherName,
          teacherId,
          department: teacherDepartment,
          course: teacherCourse,
          subject: effectiveAttendanceSubject,
          semester: attendanceSemester,
          timeSlot: attendanceTimeSlot,
          date: attendanceDate,
          records,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to save attendance.");
      }

      const wasEditing = Boolean(editingSessionId);
      setEditingSessionId(null);
      setAttendanceRadioMap({});
      setAttendanceRemarksMap({});

      setAttendanceFeedback({
        isError: false,
        text: wasEditing
          ? `✓ Attendance session updated for ${effectiveAttendanceSubject}! (${data.totalPresent} Present, ${data.totalAbsent} Absent out of ${data.totalStudents} students)`
          : `✓ New attendance session recorded for ${effectiveAttendanceSubject}! (${data.totalPresent} Present, ${data.totalAbsent} Absent out of ${data.totalStudents} students)`,
      });

      fetchRecentSessions();
    } catch (err) {
      setAttendanceFeedback({
        isError: true,
        text: err.message || "Could not save attendance sheet. Please try again.",
      });
    } finally {
      setIsSavingAttendance(false);
    }
  };

  // Load a session from recent history table for editing
  const handleLoadSession = (session) => {
    if (!session) return;
    setEditingSessionId(session._id || null);
    setAttendanceFeedback(null);
    if (session.date) {
      setAttendanceDate(session.date.slice(0, 10));
    }
    if (session.subject) {
      hasEditedAttendanceSubjectRef.current = true;
      if (availableSubjects.includes(session.subject)) {
        setAttendanceSubject(session.subject);
        setAttendanceCustomSubject("");
      } else {
        setAttendanceSubject("Custom / Other Subject...");
        setAttendanceCustomSubject(session.subject);
      }
    }
    if (session.semester) {
      setAttendanceSemester(session.semester);
    }
    if (session.timeSlot) {
      setAttendanceTimeSlot(session.timeSlot);
    }

    const newRadioMap = {};
    const newRemarksMap = {};
    (session.records || []).forEach((rec) => {
      const sId = typeof rec.student === "object" ? rec.student?._id : rec.student;
      if (sId) {
        newRadioMap[sId] = rec.status;
        if (rec.remarks) newRemarksMap[sId] = rec.remarks;
      }
    });
    setAttendanceRadioMap(newRadioMap);
    setAttendanceRemarksMap(newRemarksMap);
    setActiveTab("attendance");
    window.scrollTo({ top: 300, behavior: "smooth" });
  };

  if (isLoading && !teacher) {
    return (
      <div className="student-portal-shell" style={{ display: "grid", placeItems: "center", minHeight: "100vh" }}>
        <div style={{ textAlign: "center", color: "#64748b" }}>
          <div style={{ fontSize: 24, marginBottom: 12 }}>✦</div>
          <p>Loading Faculty Portal...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="student-portal-shell">
      {/* Mobile drawer overlay */}
      <div
        className={`sp-mobile-overlay ${mobileMenuOpen ? "is-open" : ""}`}
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden="true"
      />

      {/* 1. PROFESSIONAL SIDEBAR NAVIGATION */}
      <aside className={`sp-sidebar ${mobileMenuOpen ? "is-open" : ""}`}>
        <div className="sp-sidebar-header">
          <Link className="sp-brand" to="/teacher/dashboard">
            <div className="sp-brand-logo">
              <img src="/lj-logo.jpg" alt="LJ College logo" />
            </div>
            <div className="sp-brand-info">
              <h2>LJ COLLEGE</h2>
              <span>Faculty Portal</span>
            </div>
          </Link>
        </div>

        {/* Sidebar Teacher Profile Card */}
        <div className="sp-sidebar-profile">
          <div className="sp-sidebar-avatar">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={teacherName}
                onError={(e) => { e.currentTarget.style.display = "none"; }}
              />
            ) : (
              <span>{initials}</span>
            )}
          </div>
          <div className="sp-sidebar-user-details">
            <h4 className="sp-sidebar-user-name" title={teacherName}>{teacherName}</h4>
            <span className="sp-sidebar-user-id">ID: {teacherId}</span>
            <div>
              <span className="sp-sidebar-user-course">{teacher?.designation || "Assistant Professor"}</span>
            </div>
          </div>
        </div>

        <p className="sp-sidebar-nav-label">FACULTY WORKSPACE</p>
        <nav className="sp-nav" aria-label="Portal tabs">
          <button
            type="button"
            className={`sp-nav-item ${activeTab === "attendance" ? "is-active" : ""}`}
            onClick={() => { setActiveTab("attendance"); setMobileMenuOpen(false); }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M9 11l3 3L22 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
            <span>Attendance Portal</span>
            <span className="sp-nav-badge" style={{ background: "#10b981", color: "#fff" }}>
              Live
            </span>
          </button>

          <button
            type="button"
            className={`sp-nav-item ${activeTab === "idcard" ? "is-active" : ""}`}
            onClick={() => { setActiveTab("idcard"); setMobileMenuOpen(false); }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <circle cx="9" cy="10" r="2" />
              <line x1="15" y1="8" x2="17" y2="8" />
              <line x1="15" y1="12" x2="17" y2="12" />
              <line x1="7" y1="16" x2="17" y2="16" />
            </svg>
            <span>Faculty ID & Profile</span>
          </button>

          <button
            type="button"
            className={`sp-nav-item ${activeTab === "students" ? "is-active" : ""}`}
            onClick={() => { setActiveTab("students"); setMobileMenuOpen(false); }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            <span>Dept Students</span>
            <span className="sp-nav-badge">{departmentStudents.length}</span>
          </button>

          <button
            type="button"
            className={`sp-nav-item ${activeTab === "marks" ? "is-active" : ""}`}
            onClick={() => { setActiveTab("marks"); setMobileMenuOpen(false); }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
            <span>Marks & Evaluation</span>
            <span className="sp-nav-badge">{departmentMarks.length}</span>
          </button>

          <button
            type="button"
            className={`sp-nav-item ${activeTab === "schedule" ? "is-active" : ""}`}
            onClick={() => { setActiveTab("schedule"); setMobileMenuOpen(false); }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>Schedule & Notices</span>
          </button>
        </nav>

        {/* Sidebar Footer */}
        <div className="sp-sidebar-footer">
          <div className="sp-status-indicator">
            <span className="sp-status-dot" />
            <span>Academic Term: 2026-27</span>
          </div>

          <Link
            className="sp-footer-btn"
            to="/dashboard"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
            <span>Admin Workspace</span>
          </Link>

          <button
            type="button"
            className="sp-footer-btn sp-footer-btn-danger"
            onClick={handleLogout}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* 2. MAIN CONTENT AREA (Takes remaining 100% full width) */}
      <div className="sp-main">
        {/* Mobile Header */}
        <header className="sp-mobile-header">
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button
              type="button"
              className="sp-mobile-menu-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation menu"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
              <img src="/lj-logo.jpg" alt="LJ College logo" style={{ width: "26px", height: "26px", objectFit: "contain", borderRadius: "6px", background: "#fff" }} />
              <strong style={{ fontSize: "15px", color: "#0f172a" }}>LJ College</strong>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ fontSize: "12px", fontWeight: 600, color: "#475569" }}>{teacherName}</span>
            <div className="sp-sidebar-avatar" style={{ width: "32px", height: "32px", fontSize: "12px" }}>
              {photoUrl ? <img src={photoUrl} alt={teacherName} /> : initials}
            </div>
          </div>
        </header>

        {/* Desktop Sticky Topbar */}
        <header className="sp-topbar">
          <div className="sp-breadcrumb">
            <span>Faculty Portal</span>
            <span aria-hidden="true">/</span>
            <strong>
              {activeTab === "attendance" && "Student Attendance & Roll Call"}
              {activeTab === "idcard" && "Faculty Identity & Profile"}
              {activeTab === "students" && "Enrolled Students Directory"}
              {activeTab === "marks" && "Student Assessment & Marks"}
              {activeTab === "schedule" && "Academic Schedule & Student Notices"}
            </strong>
          </div>

          <div className="sp-topbar-actions">
            <div className="sp-date-badge">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <span>{todayDateString}</span>
            </div>

            {activeTab === "idcard" && (
              <button type="button" className="sp-btn-print" onClick={handlePrint}>
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="6 9 6 2 18 2 18 9" />
                  <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                  <rect x="6" y="14" width="12" height="8" />
                </svg>
                <span>Print ID Card</span>
              </button>
            )}

            <button
              type="button"
              className="sp-btn-print"
              onClick={() => setActiveTab("attendance")}
              style={{ background: "#059669", color: "#fff", borderColor: "#047857" }}
            >
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>Take Attendance</span>
            </button>

            <button
              type="button"
              className="sp-btn-print"
              onClick={() => handleOpenBatchModal()}
              style={{ background: "#2563eb", color: "#fff", borderColor: "#1d4ed8" }}
            >
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2Z" />
              </svg>
              <span>+ Record Marks</span>
            </button>
          </div>
        </header>

        {/* Workspace Body Content */}
        <main className="sp-content">
          {/* Simplest Hero Welcome Banner */}
          <section className="sp-hero">
            <div className="sp-hero-body">
              <div className="sp-hero-info">
                <h1>Welcome, {teacherName}</h1>
                <p className="sp-hero-meta">
                  <span>Department: <strong>{teacherDepartment}</strong></span>
                  <span className="sp-hero-meta-divider">•</span>
                  <span>Course: <strong>{teacherCourse}</strong></span>
                  <span className="sp-hero-meta-divider">•</span>
                  <span>ID: <strong>{teacherId}</strong></span>
                  <span className="sp-hero-meta-divider">•</span>
                  <span className="sp-hero-status">
                    <span className="sp-hero-status-dot" /> Active
                  </span>
                </p>
              </div>

              <div className="sp-hero-actions">
                <button
                  type="button"
                  className="sp-hero-btn sp-hero-btn-primary"
                  onClick={() => setActiveTab("attendance")}
                >
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M9 11l3 3L22 4" />
                    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                  </svg>
                  <span>Take Attendance</span>
                </button>
                <button
                  type="button"
                  className="sp-hero-btn sp-hero-btn-outline"
                  onClick={() => handleOpenBatchModal()}
                >
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor">
                    <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2Z" />
                  </svg>
                  <span>Record Marks</span>
                </button>
                <Link className="sp-hero-btn sp-hero-btn-outline" to="/dashboard">
                  <span>Admin Workspace →</span>
                </Link>
              </div>
            </div>
          </section>

          {/* Key Stat Cards Strip */}
          <section className="sp-stats-grid" aria-label="Faculty key statistics">
            <article className="sp-stat-card">
              <div className="sp-stat-top">
                <span className="sp-stat-label">Department Students</span>
                <span className="sp-stat-icon blue" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
                </span>
              </div>
              <strong className="sp-stat-value">{departmentStudents.length}</strong>
              <span style={{ fontSize: "12px", color: "#64748b" }}>{teacherDepartment} students</span>
            </article>

            <article className="sp-stat-card">
              <div className="sp-stat-top">
                <span className="sp-stat-label">Teaching Program</span>
                <span className="sp-stat-icon purple" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" /></svg>
                </span>
              </div>
              <strong className="sp-stat-value">{teacherCourse}</strong>
              <span style={{ fontSize: "12px", color: "#64748b" }}>{teacherDepartment}</span>
            </article>

            <article className="sp-stat-card">
              <div className="sp-stat-top">
                <span className="sp-stat-label">Assessments Evaluated</span>
                <span className="sp-stat-icon emerald" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /></svg>
                </span>
              </div>
              <strong className="sp-stat-value">{departmentMarks.length}</strong>
              <span style={{ fontSize: "12px", color: "#64748b" }}>Department evaluated marks</span>
            </article>

            <article className="sp-stat-card">
              <div className="sp-stat-top">
                <span className="sp-stat-label">Qualification & Exp</span>
                <span className="sp-stat-icon amber" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="7" /><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" /></svg>
                </span>
              </div>
              <strong className="sp-stat-value">{teacher?.qualification || "MCA"}</strong>
              <span style={{ fontSize: "12px", color: "#64748b" }}>{teacher?.experienceYears ? `${teacher.experienceYears} Years Exp` : "Faculty Member"}</span>
            </article>
          </section>

          {/* TAB 1: FACULTY ID CARD & OFFICIAL PROFILE */}
          {activeTab === "idcard" && (
            <div className="sp-idcard-layout">
              {/* Official Physical Badge Style Card */}
              <article className="sp-idcard-badge" id="printable-idcard">
                <div className="sp-idcard-lanyard-slot" />
                <div className="sp-idcard-header">
                  <div className="sp-idcard-logo">
                    <img src="/lj-logo.jpg" alt="LJ College logo" />
                  </div>
                  <h3>LJ COLLEGE OF HIGHER EDUCATION</h3>
                  <p>OFFICIAL FACULTY & TEACHING STAFF CREDENTIAL</p>
                </div>

                <div className="sp-idcard-body">
                  <div className="sp-idcard-photo">
                    {photoUrl ? (
                      <img
                        src={photoUrl}
                        alt={teacherName}
                        onError={(e) => { e.currentTarget.style.display = "none"; }}
                      />
                    ) : (
                      initials
                    )}
                  </div>

                  <h4 className="sp-idcard-name">{teacherName}</h4>
                  <span className="sp-idcard-role">{teacher?.designation || "Assistant Professor"}</span>

                  <div className="sp-idcard-details">
                    <span>Faculty ID</span><strong>{teacherId}</strong>
                    <span>Department</span><strong>{teacherDepartment}</strong>
                    <span>Program</span><strong>{teacherCourse}</strong>
                    <span>Degree</span><strong>{teacher?.qualification || "Ph.D / Master's"}</strong>
                    <span>Date of Joining</span><strong>{formatDate(teacher?.joiningDate)}</strong>
                    <span>Blood Group</span><strong>{teacher?.bloodGroup || "A+"}</strong>
                    <span>Contact</span><strong>{teacher?.phone || "—"}</strong>
                  </div>

                  <div className="sp-idcard-footer">
                    <BarcodeDisplay value={teacherId} />
                    <div className="sp-idcard-signature">
                      <div className="sp-signature-font">Registrar Office</div>
                      <div className="sp-signature-label">Institutional Seal</div>
                    </div>
                  </div>
                </div>
              </article>

              {/* Complete Employment & Residence Information Record */}
              <div className="sp-panel" style={{ flex: 1 }}>
                <div className="sp-panel-header">
                  <div>
                    <h2 style={{ fontSize: "17px", fontWeight: 700, margin: "0 0 4px", color: "#0f172a" }}>
                      Institutional Faculty Records
                    </h2>
                    <p style={{ margin: 0, fontSize: "12.5px", color: "#64748b" }}>
                      Academic affiliations, research specialization, and contact coordinates
                    </p>
                  </div>
                  <span className="sp-badge sp-badge-pass">Verified Faculty</span>
                </div>

                <div className="sp-panel-body">
                  <h4 style={{ fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.06em", color: "#64748b", margin: "0 0 14px", fontWeight: 700 }}>
                    Academic & Employment Credentials
                  </h4>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px", marginBottom: "24px" }}>
                    <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                      <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>Primary Department</span>
                      <strong style={{ fontSize: "13px", color: "#0f172a" }}>{teacherDepartment}</strong>
                    </div>
                    <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                      <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>Teaching Course / Program</span>
                      <strong style={{ fontSize: "13px", color: "#0f172a" }}>{teacherCourse}</strong>
                    </div>
                    <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                      <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>Academic Designation</span>
                      <strong style={{ fontSize: "13px", color: "#0f172a" }}>{teacher?.designation || "Assistant Professor"}</strong>
                    </div>
                    <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                      <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>Highest Qualification</span>
                      <strong style={{ fontSize: "13px", color: "#0f172a" }}>{teacher?.qualification || "Ph.D"}</strong>
                    </div>
                    <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                      <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>Teaching Experience</span>
                      <strong style={{ fontSize: "13px", color: "#0f172a" }}>{teacher?.experienceYears ? `${teacher.experienceYears} Years` : "Fresher"}</strong>
                    </div>
                    <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                      <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>Research Specialization</span>
                      <strong style={{ fontSize: "13px", color: "#0f172a" }}>{teacher?.specialization || "Full Stack & Web Architecture"}</strong>
                    </div>
                  </div>

                  <h4 style={{ fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.06em", color: "#64748b", margin: "0 0 14px", fontWeight: 700 }}>
                    Official Contact & Residential Address
                  </h4>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px" }}>
                    <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                      <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>Institutional Email</span>
                      <strong style={{ fontSize: "13px", color: "#2563eb" }}>{teacher?.email || "faculty@college.edu"}</strong>
                    </div>
                    <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                      <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>Mobile Contact</span>
                      <strong style={{ fontSize: "13px", color: "#0f172a" }}>{teacher?.phone || "—"}</strong>
                    </div>
                    {teacher?.alternatePhone && (
                      <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                        <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>Alternate Phone</span>
                        <strong style={{ fontSize: "13px", color: "#0f172a" }}>{teacher.alternatePhone}</strong>
                      </div>
                    )}
                    <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "10px", border: "1px solid #e2e8f0", gridColumn: "1 / -1" }}>
                      <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>Residential Address</span>
                      <strong style={{ fontSize: "13px", color: "#0f172a" }}>
                        {[teacher?.address, teacher?.city, teacher?.state, teacher?.pincode].filter(Boolean).join(", ") || "—"}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CLASS STUDENTS DIRECTORY */}
          {activeTab === "students" && (
            <div className="sp-panel">
              <div className="sp-panel-header">
                <div>
                  <h2 style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", margin: "0 0 4px" }}>
                    Enrolled Class Students - {teacherDepartment}
                  </h2>
                  <p style={{ margin: 0, fontSize: "12.5px", color: "#64748b" }}>
                    Showing only students enrolled in your department: {teacherDepartment} ({departmentStudents.length} Students)
                  </p>
                </div>

                <div className="sp-toolbar" style={{ margin: 0 }}>
                  <div className="sp-search-box">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="11" cy="11" r="8" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <input
                      type="search"
                      placeholder="Search student by name, roll no, course..."
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="sp-panel-body" style={{ padding: 0 }}>
                <div className="sp-table-wrap">
                  <table className="sp-table">
                    <thead>
                      <tr>
                        <th>Student Name</th>
                        <th>Enrollment / Roll No</th>
                        <th>Program</th>
                        <th>Institutional Email</th>
                        <th>Contact</th>
                        <th>Admitted Date</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStudents.length === 0 ? (
                        <tr>
                          <td colSpan="7" style={{ textAlign: "center", padding: "36px", color: "#64748b" }}>
                            {studentSearch ? "No students match your search query." : "No student records found."}
                          </td>
                        </tr>
                      ) : (
                        filteredStudents.map((s) => (
                          <tr key={s._id || s.rollNo}>
                            <td>
                              <div className="sp-table-student-cell">
                                <div className="sp-sidebar-avatar" style={{ width: "34px", height: "34px", fontSize: "12px" }}>
                                  {getInitials(s.name)}
                                </div>
                                <strong style={{ color: "#0f172a" }}>{s.name}</strong>
                              </div>
                            </td>
                            <td><span className="sp-badge sp-badge-grade-a">{s.studentId || s.rollNo}</span></td>
                            <td>
                              <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                                <span className="sp-badge sp-badge-grade-aplus">{s.course || "MCA"}</span>
                                <span className="sp-badge sp-badge-grade-b">Sem {s.semester || 1}</span>
                              </div>
                            </td>
                            <td>{s.emailAddress || "—"}</td>
                            <td>{s.mobileNumber || "—"}</td>
                            <td>{formatDate(s.createdAt || s.admissionDate)}</td>
                            <td>
                              <button
                                type="button"
                                className="sp-btn-print"
                                style={{ padding: "5px 12px", fontSize: "11px" }}
                                onClick={() => {
                                  const semStr = `Semester ${s.semester || 1}`;
                                  setSelectedSemester(semStr);
                                  loadExamScores(examTitle, effectiveSubject, semStr);
                                  setShowMarkModal(true);
                                }}
                              >
                                + Record Mark
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: MARKS & EVALUATION */}
          {activeTab === "marks" && (
            <div className="sp-panel">
              <div className="sp-panel-header">
                <div>
                  <h2 style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", margin: "0 0 4px" }}>
                    Student Assessment Results & Marksheets - {teacherDepartment}
                  </h2>
                  <p style={{ margin: 0, fontSize: "12.5px", color: "#64748b" }}>
                    Verified evaluation records for students in your department ({departmentMarks.length} records)
                  </p>
                </div>

                <button
                  type="button"
                  className="sp-btn-print"
                  style={{ background: "#2563eb", color: "#fff", borderColor: "#1d4ed8" }}
                  onClick={() => handleOpenBatchModal()}
                >
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor">
                    <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2Z" />
                  </svg>
                  <span>+ Enter New Score</span>
                </button>
              </div>

              <div className="sp-panel-body" style={{ padding: 0 }}>
                <div className="sp-table-wrap">
                  <table className="sp-table">
                    <thead>
                      <tr>
                        <th>Student Details</th>
                        <th>Course</th>
                        <th>Assessment Name</th>
                        <th>Score (out of 100)</th>
                        <th>Result Status</th>
                        <th>Evaluation Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {departmentMarks.length === 0 ? (
                        <tr>
                          <td colSpan="6" style={{ textAlign: "center", padding: "36px", color: "#64748b" }}>
                            No marks recorded yet for {teacherDepartment} students. Click &quot;+ Enter New Score&quot; to submit test results.
                          </td>
                        </tr>
                      ) : (
                        departmentMarks.map((m) => {
                          const isPass = m.score >= 40;
                          return (
                            <tr key={m._id}>
                              <td>
                                <strong style={{ color: "#0f172a", display: "block" }}>{m.student?.name || "Student"}</strong>
                                <span style={{ fontSize: "11.5px", color: "#64748b" }}>{m.student?.studentId || m.student?.rollNo}</span>
                              </td>
                              <td>
                                <span className="sp-badge sp-badge-grade-aplus">{m.student?.course || "MCA"}</span>
                                {m.semester && (
                                  <span className="sp-badge sp-badge-grade-b" style={{ display: "block", marginTop: "4px", fontSize: "10.5px" }}>
                                    {m.semester}
                                  </span>
                                )}
                              </td>
                              <td>
                                <strong style={{ color: "#0f172a", display: "block" }}>{m.assessment}</strong>
                                {m.subject && (
                                  <span className="sp-badge sp-badge-grade-a" style={{ marginTop: "4px", fontSize: "11px" }}>
                                    {m.subject}
                                  </span>
                                )}
                              </td>
                              <td>
                                <div className="sp-score-display">
                                  <strong style={{ fontSize: "15px", color: "#0f172a" }}>{m.score}</strong>
                                  <span style={{ fontSize: "11px", color: "#94a3b8" }}>/ 100</span>
                                  <div className="sp-score-bar-mini">
                                    <div
                                      style={{
                                        width: `${Math.min(100, Math.max(0, m.score))}%`,
                                        background: isPass ? "#10b981" : "#ef4444",
                                      }}
                                    />
                                  </div>
                                </div>
                              </td>
                              <td>
                                <span className={isPass ? "sp-badge sp-badge-pass" : "sp-badge sp-badge-fail"}>
                                  {isPass ? "Passed" : "Needs Improvement"}
                                </span>
                              </td>
                              <td>{formatDate(m.createdAt)}</td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: ACADEMIC SCHEDULE & STUDENT NOTICES */}
          {activeTab === "schedule" && (
            <div>
              {/* Header Panel with Sub-Tabs */}
              <div className="sp-panel" style={{ marginBottom: "20px" }}>
                <div className="sp-panel-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "14px" }}>
                  <div>
                    <h2 style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", margin: "0 0 4px" }}>
                      Academic Schedule & Student Notices
                    </h2>
                    <p style={{ margin: 0, fontSize: "12.5px", color: "#64748b" }}>
                      Generate student lecture timetables and publish official notices & circulars for {teacherDepartment || "your department"}
                    </p>
                  </div>

                  {/* Sub-Tab Navigation Switch */}
                  <div style={{ display: "flex", background: "#f1f5f9", padding: "4px", borderRadius: "10px", gap: "4px" }}>
                    <button
                      type="button"
                      onClick={() => setScheduleSubTab("timetable")}
                      style={{
                        padding: "8px 16px",
                        borderRadius: "8px",
                        fontSize: "13px",
                        fontWeight: 700,
                        border: "none",
                        cursor: "pointer",
                        background: scheduleSubTab === "timetable" ? "#ffffff" : "transparent",
                        color: scheduleSubTab === "timetable" ? "#1e40af" : "#64748b",
                        boxShadow: scheduleSubTab === "timetable" ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                      Lecture Timetable ({timetableSlots.length})
                    </button>

                    <button
                      type="button"
                      onClick={() => setScheduleSubTab("notices")}
                      style={{
                        padding: "8px 16px",
                        borderRadius: "8px",
                        fontSize: "13px",
                        fontWeight: 700,
                        border: "none",
                        cursor: "pointer",
                        background: scheduleSubTab === "notices" ? "#ffffff" : "transparent",
                        color: scheduleSubTab === "notices" ? "#1e40af" : "#64748b",
                        boxShadow: scheduleSubTab === "notices" ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                      </svg>
                      Student Notices ({notices.length})
                    </button>
                  </div>
                </div>
              </div>

              {/* SUB-TAB 1: TIMETABLE GENERATOR & MANAGEMENT */}
              {scheduleSubTab === "timetable" && (
                <div>
                  {/* Multi-Subject Timetable Generator Card */}
                  <div className="sp-panel" style={{ marginBottom: "24px" }}>
                    <div
                      className="sp-panel-header"
                      style={{
                        borderBottom: "1px solid #e2e8f0",
                        padding: "16px 20px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "12px",
                      }}
                    >
                      <div>
                        <h3
                          style={{
                            fontSize: "16px",
                            fontWeight: 700,
                            color: "#0f172a",
                            margin: "0 0 4px",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#2563eb" strokeWidth="2.2">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                            <line x1="16" y1="2" x2="16" y2="6" />
                            <line x1="8" y1="2" x2="8" y2="6" />
                            <line x1="3" y1="10" x2="21" y2="10" />
                          </svg>
                          Multi-Subject Timetable Generator
                        </h3>
                        <p style={{ margin: 0, fontSize: "12.5px", color: "#64748b" }}>
                          Add one or multiple subject lecture slots in the table below to generate and publish the student weekly schedule at once.
                        </p>
                      </div>

                      {/* Quick Bulk Actions: Department, Course, Semester */}
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                        {/* Target Department */}
                        <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                          <span style={{ fontSize: "12px", fontWeight: 600, color: "#475569" }}>Department:</span>
                          <select
                            value={generatorDepartment}
                            onChange={(e) => setGeneratorDepartment(e.target.value)}
                            className="att-select"
                            style={{ fontSize: "12px", padding: "6px 8px", maxWidth: "180px" }}
                          >
                            <option value="">-- All / General --</option>
                            <option value="All Departments">All Departments</option>
                            {teacher?.department && (
                              <option value={teacher.department}>⭐ {teacher.department} (My Dept)</option>
                            )}
                            {departmentsList
                              .filter((d) => d.name !== teacher?.department)
                              .map((d) => (
                                <option key={d._id || d.name} value={d.name}>
                                  {d.name}
                                </option>
                              ))}
                          </select>
                        </div>

                        {/* Target Course */}
                        <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                          <span style={{ fontSize: "12px", fontWeight: 600, color: "#475569" }}>Course:</span>
                          <select
                            value={generatorCourse}
                            onChange={(e) => setGeneratorCourse(e.target.value)}
                            className="att-select"
                            style={{ fontSize: "12px", padding: "6px 8px", maxWidth: "140px" }}
                          >
                            <option value="">-- All Courses --</option>
                            <option value="All Courses">All Courses</option>
                            {teacher?.course && (
                              <option value={teacher.course}>⭐ {teacher.course}</option>
                            )}
                            {coursesList
                              .filter((c) => c.name !== teacher?.course)
                              .map((c) => (
                                <option key={c._id || c.name} value={c.name}>
                                  {c.name}
                                </option>
                              ))}
                          </select>
                        </div>

                        {/* Target Semester */}
                        <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                          <span style={{ fontSize: "12px", fontWeight: 600, color: "#475569" }}>Semester:</span>
                          <select
                            value={generatorSemester}
                            onChange={(e) => setGeneratorSemester(e.target.value)}
                            className="att-select"
                            style={{ fontSize: "12px", padding: "6px 8px" }}
                          >
                            {ALL_SEMESTERS.map((sem) => (
                              <option key={sem} value={sem}>{sem}</option>
                            ))}
                          </select>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setBatchRows((prev) =>
                              prev.map((r) => ({
                                ...r,
                                department: generatorDepartment || r.department,
                                course: generatorCourse || r.course,
                                semester: generatorSemester,
                              }))
                            );
                          }}
                          title="Apply selected Department, Course and Semester to all rows below"
                          className="dashboard-secondary-button"
                          style={{ fontSize: "11.5px", padding: "6px 10px" }}
                        >
                          Apply to All Rows
                        </button>
                      </div>
                    </div>

                    <div style={{ padding: "16px 20px" }}>
                      {/* Action Bar Above Table */}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: "14px",
                          flexWrap: "wrap",
                          gap: "10px",
                        }}
                      >
                        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                          <button
                            type="button"
                            onClick={() => handleAddBatchRow("Monday")}
                            className="dashboard-secondary-button"
                            style={{
                              fontSize: "12.5px",
                              padding: "7px 14px",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "6px",
                              fontWeight: 600,
                              borderColor: "#3b82f6",
                              color: "#2563eb",
                              background: "#eff6ff",
                            }}
                          >
                            <span style={{ fontSize: "16px", lineHeight: "1" }}>+</span> Add Row
                          </button>
                          <button
                            type="button"
                            onClick={handleAddWeekTemplate}
                            className="dashboard-secondary-button"
                            style={{
                              fontSize: "12.5px",
                              padding: "7px 14px",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "6px",
                              fontWeight: 600,
                              borderColor: "#cbd5e1",
                              color: "#334155",
                            }}
                          >
                            📅 + Mon–Fri Week (5 Slots)
                          </button>
                          <button
                            type="button"
                            onClick={handleClearBatchRows}
                            className="dashboard-secondary-button"
                            style={{
                              fontSize: "12px",
                              padding: "7px 12px",
                              color: "#64748b",
                            }}
                          >
                            Clear / Reset
                          </button>
                        </div>

                        <div style={{ fontSize: "12.5px", color: "#64748b", fontWeight: 500 }}>
                          Slots in queue: <strong style={{ color: "#2563eb" }}>{batchRows.length}</strong>
                        </div>
                      </div>

                      {/* The Generator Table */}
                      <div
                        style={{
                          overflowX: "auto",
                          borderRadius: "8px",
                          border: "1px solid #e2e8f0",
                          boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                        }}
                      >
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                          <thead>
                            <tr style={{ background: "#f8fafc", borderBottom: "1.5px solid #e2e8f0", textAlign: "left" }}>
                              <th style={{ padding: "10px 12px", width: "40px", color: "#475569", fontWeight: 700 }}>#</th>
                              <th style={{ padding: "10px 12px", minWidth: "125px", color: "#475569", fontWeight: 700 }}>Day</th>
                              <th style={{ padding: "10px 12px", minWidth: "155px", color: "#475569", fontWeight: 700 }}>Time Slot</th>
                              <th style={{ padding: "10px 12px", minWidth: "200px", color: "#475569", fontWeight: 700 }}>Subject / Course</th>
                              <th style={{ padding: "10px 12px", minWidth: "105px", color: "#475569", fontWeight: 700 }}>Subject Code</th>
                              <th style={{ padding: "10px 12px", minWidth: "115px", color: "#475569", fontWeight: 700 }}>Room / Lab</th>
                              <th style={{ padding: "10px 12px", minWidth: "165px", color: "#475569", fontWeight: 700 }}>Target Dept & Course</th>
                              <th style={{ padding: "10px 12px", minWidth: "120px", color: "#475569", fontWeight: 700 }}>Semester</th>
                              <th style={{ padding: "10px 12px", width: "50px", textAlign: "center", color: "#475569", fontWeight: 700 }}>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {batchRows.map((row, index) => {
                              const isCustom = row.subject === "Custom / Other Subject...";
                              return (
                                <tr
                                  key={row.id}
                                  style={{
                                    borderBottom: "1px solid #f1f5f9",
                                    background: index % 2 === 0 ? "#ffffff" : "#fafafa",
                                    transition: "background 0.15s ease",
                                  }}
                                >
                                  {/* Row # */}
                                  <td style={{ padding: "10px 12px", fontWeight: 700, color: "#94a3b8" }}>
                                    {index + 1}
                                  </td>

                                  {/* Day */}
                                  <td style={{ padding: "10px 12px" }}>
                                    <select
                                      value={row.day}
                                      onChange={(e) => handleUpdateBatchRow(row.id, "day", e.target.value)}
                                      className="att-select"
                                      style={{ width: "100%", fontSize: "12.5px", padding: "6px 8px" }}
                                    >
                                      {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((d) => (
                                        <option key={d} value={d}>{d}</option>
                                      ))}
                                    </select>
                                  </td>

                                  {/* Time Slot */}
                                  <td style={{ padding: "10px 12px" }}>
                                    <select
                                      value={row.time}
                                      onChange={(e) => handleUpdateBatchRow(row.id, "time", e.target.value)}
                                      className="att-select"
                                      style={{ width: "100%", fontSize: "12.5px", padding: "6px 8px" }}
                                    >
                                      {ATTENDANCE_TIME_SLOTS.map((t) => (
                                        <option key={t} value={t}>{t}</option>
                                      ))}
                                    </select>
                                  </td>

                                  {/* Subject */}
                                  <td style={{ padding: "10px 12px" }}>
                                    <select
                                      value={row.subject}
                                      onChange={(e) => handleUpdateBatchRow(row.id, "subject", e.target.value)}
                                      className="att-select"
                                      style={{ width: "100%", fontSize: "12.5px", padding: "6px 8px" }}
                                    >
                                      {ALL_SUBJECTS.map((s) => (
                                        <option key={s} value={s}>{s}</option>
                                      ))}
                                    </select>
                                    {isCustom && (
                                      <input
                                        type="text"
                                        placeholder="Enter subject name..."
                                        value={row.customSubject || ""}
                                        onChange={(e) => handleUpdateBatchRow(row.id, "customSubject", e.target.value)}
                                        className="att-input"
                                        style={{ width: "100%", marginTop: "6px", fontSize: "12px", padding: "5px 8px" }}
                                      />
                                    )}
                                  </td>

                                  {/* Subject Code */}
                                  <td style={{ padding: "10px 12px" }}>
                                    <input
                                      type="text"
                                      placeholder="e.g. MCA-301"
                                      value={row.code || ""}
                                      onChange={(e) => handleUpdateBatchRow(row.id, "code", e.target.value)}
                                      className="att-input"
                                      style={{ width: "100%", fontSize: "12.5px", padding: "6px 8px" }}
                                    />
                                  </td>

                                  {/* Room / Lab */}
                                  <td style={{ padding: "10px 12px" }}>
                                    <input
                                      type="text"
                                      placeholder="e.g. Lab 204"
                                      value={row.room || ""}
                                      onChange={(e) => handleUpdateBatchRow(row.id, "room", e.target.value)}
                                      className="att-input"
                                      style={{ width: "100%", fontSize: "12.5px", padding: "6px 8px" }}
                                    />
                                  </td>

                                  {/* Target Dept & Course */}
                                  <td style={{ padding: "10px 12px" }}>
                                    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                                      <select
                                        value={row.department !== undefined && row.department !== "" ? row.department : (generatorDepartment || teacher?.department || "")}
                                        onChange={(e) => handleUpdateBatchRow(row.id, "department", e.target.value)}
                                        className="att-select"
                                        style={{ width: "100%", fontSize: "11px", padding: "4px 6px" }}
                                        title="Target Department for this lecture"
                                      >
                                        <option value="">Dept: {generatorDepartment || teacher?.department || "All Depts"}</option>
                                        <option value="All Departments">All Departments</option>
                                        {departmentsList.map((d) => (
                                          <option key={d._id || d.name} value={d.name}>{d.name}</option>
                                        ))}
                                      </select>
                                      <select
                                        value={row.course !== undefined && row.course !== "" ? row.course : (generatorCourse || teacher?.course || "")}
                                        onChange={(e) => handleUpdateBatchRow(row.id, "course", e.target.value)}
                                        className="att-select"
                                        style={{ width: "100%", fontSize: "11px", padding: "4px 6px" }}
                                        title="Target Course for this lecture"
                                      >
                                        <option value="">Course: {generatorCourse || teacher?.course || "All Courses"}</option>
                                        <option value="All Courses">All Courses</option>
                                        {coursesList.map((c) => (
                                          <option key={c._id || c.name} value={c.name}>{c.name}</option>
                                        ))}
                                      </select>
                                    </div>
                                  </td>

                                  {/* Semester */}
                                  <td style={{ padding: "10px 12px" }}>
                                    <select
                                      value={row.semester || generatorSemester}
                                      onChange={(e) => handleUpdateBatchRow(row.id, "semester", e.target.value)}
                                      className="att-select"
                                      style={{ width: "100%", fontSize: "12.5px", padding: "6px 8px" }}
                                    >
                                      {ALL_SEMESTERS.map((sem) => (
                                        <option key={sem} value={sem}>{sem}</option>
                                      ))}
                                    </select>
                                  </td>

                                  {/* Delete Row Action */}
                                  <td style={{ padding: "10px 12px", textAlign: "center" }}>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveBatchRow(row.id)}
                                      title="Remove this slot"
                                      style={{
                                        border: "none",
                                        background: "transparent",
                                        color: "#ef4444",
                                        cursor: "pointer",
                                        fontSize: "15px",
                                        padding: "4px 8px",
                                        borderRadius: "4px",
                                        transition: "all 0.15s ease",
                                      }}
                                      onMouseEnter={(e) => { e.currentTarget.style.background = "#fee2e2"; }}
                                      onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                                    >
                                      ✕
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Feedback Alert */}
                      {slotFeedback && (
                        <div
                          style={{
                            marginTop: "16px",
                            padding: "10px 14px",
                            borderRadius: "8px",
                            fontSize: "13px",
                            fontWeight: 600,
                            background: slotFeedback.isError ? "#fee2e2" : "#dcfce7",
                            color: slotFeedback.isError ? "#b91c1c" : "#15803d",
                            border: `1px solid ${slotFeedback.isError ? "#fecaca" : "#bbf7d0"}`,
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          <span>{slotFeedback.isError ? "⚠" : "✓"}</span>
                          <span>{slotFeedback.text}</span>
                        </div>
                      )}

                      {/* Bottom Footer Actions */}
                      <div
                        style={{
                          marginTop: "18px",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "12px",
                        }}
                      >
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button
                            type="button"
                            onClick={() => handleAddBatchRow("Thursday")}
                            className="dashboard-secondary-button"
                            style={{ fontSize: "12.5px", padding: "8px 14px" }}
                          >
                            + Add Another Slot
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={handleSaveAllBatchSlots}
                          disabled={isSavingBatchSlots || batchRows.length === 0}
                          className="dashboard-primary-button"
                          style={{
                            minWidth: "220px",
                            padding: "10px 22px",
                            fontSize: "14px",
                            fontWeight: 700,
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "8px",
                            boxShadow: "0 2px 8px rgba(37,99,235,0.25)",
                          }}
                        >
                          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4">
                            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                            <polyline points="17 21 17 13 7 13 7 21" />
                            <polyline points="7 3 7 8 15 8" />
                          </svg>
                          {isSavingBatchSlots
                            ? "Generating & Saving Slots..."
                            : `Generate Timetable (${batchRows.length} Subject Slot${batchRows.length === 1 ? "" : "s"})`}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Timetable Grid View */}
                  <div className="sp-panel">
                    <div className="sp-panel-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                      <div>
                        <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#0f172a", margin: "0 0 2px" }}>
                          Weekly Lecture Timetable
                        </h3>
                        <p style={{ margin: 0, fontSize: "12.5px", color: "#64748b" }}>
                          Showing regular timetable slots visible to students
                        </p>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                          <span style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Filter Dept:</span>
                          <select
                            value={ttFilterDepartment}
                            onChange={(e) => setTtFilterDepartment(e.target.value)}
                            className="att-select"
                            style={{ fontSize: "12px", padding: "5px 8px", maxWidth: "160px" }}
                          >
                            <option value="All Departments">All Departments</option>
                            {departmentsList.map((d) => (
                              <option key={d._id || d.name} value={d.name}>{d.name}</option>
                            ))}
                          </select>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                          <span style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Filter Semester:</span>
                          <select
                            value={ttFilterSemester}
                            onChange={(e) => setTtFilterSemester(e.target.value)}
                            className="att-select"
                            style={{ fontSize: "12.5px", padding: "5px 10px" }}
                          >
                            <option value="All Semesters">All Semesters</option>
                            {ALL_SEMESTERS.map((sem) => (
                              <option key={sem} value={sem}>{sem}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="sp-panel-body">
                      {(() => {
                        const filtered = timetableSlots.filter((s) => {
                          const matchSem = ttFilterSemester === "All Semesters" || s.semester === ttFilterSemester;
                          const matchDept =
                            ttFilterDepartment === "All Departments" ||
                            !s.department ||
                            s.department === "All Departments" ||
                            s.department.toLowerCase() === ttFilterDepartment.toLowerCase();
                          return matchSem && matchDept;
                        });

                        if (filtered.length === 0) {
                          return (
                            <div style={{ padding: "40px 20px", textAlign: "center", background: "#f8fafc", borderRadius: "10px", border: "1px dashed #cbd5e1", color: "#64748b" }}>
                              <div style={{ fontSize: "15px", fontWeight: 700, color: "#0f172a", marginBottom: "4px" }}>
                                No Lecture Slots Found
                              </div>
                              <p style={{ margin: 0, fontSize: "13px" }}>
                                {ttFilterSemester === "All Semesters" && ttFilterDepartment === "All Departments"
                                  ? "No lecture slots added yet. Use the generator table above to add lecture slots."
                                  : `No lecture slots found for the selected department and semester.`}
                              </p>
                            </div>
                          );
                        }

                        const daysOrder = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
                        return (
                          <div className="sp-schedule-grid">
                            {daysOrder.map((dayName) => {
                              const daySlots = filtered.filter((s) => s.day === dayName);
                              if (daySlots.length === 0) return null;
                              return (
                                <div className="sp-schedule-col" key={dayName}>
                                  <div className="sp-schedule-day-header">
                                    <strong>{dayName}</strong>
                                    <span>{daySlots.length} {daySlots.length === 1 ? "Slot" : "Slots"}</span>
                                  </div>
                                  <div className="sp-schedule-items">
                                    {daySlots.map((slot) => (
                                      <div className="sp-schedule-item" key={slot._id} style={{ position: "relative" }}>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteSlot(slot._id)}
                                          title="Remove this slot"
                                          style={{
                                            position: "absolute",
                                            top: "8px",
                                            right: "8px",
                                            background: "none",
                                            border: "none",
                                            color: "#94a3b8",
                                            cursor: "pointer",
                                            fontSize: "14px",
                                            padding: "2px 6px",
                                            borderRadius: "4px",
                                          }}
                                          onMouseEnter={(e) => { e.currentTarget.style.color = "#dc2626"; e.currentTarget.style.background = "#fee2e2"; }}
                                          onMouseLeave={(e) => { e.currentTarget.style.color = "#94a3b8"; e.currentTarget.style.background = "none"; }}
                                        >
                                          ✕
                                        </button>
                                        <div className="sp-schedule-time">{slot.time}</div>
                                        <div className="sp-schedule-subj" style={{ paddingRight: "20px" }}>{slot.subject}</div>
                                        <div className="sp-schedule-meta">
                                          {slot.code ? `${slot.code} · ` : ""}{slot.room || "Lecture Hall"}
                                        </div>
                                        <div style={{ marginTop: "6px", display: "flex", gap: "5px", alignItems: "center", flexWrap: "wrap" }}>
                                          {slot.department && (
                                            <span className="sp-badge sp-badge-grade-b" style={{ fontSize: "10.5px" }}>
                                              {slot.department}
                                            </span>
                                          )}
                                          {slot.course && (
                                            <span className="sp-badge" style={{ fontSize: "10.5px", background: "#f1f5f9", color: "#475569" }}>
                                              {slot.course}
                                            </span>
                                          )}
                                          <span className="sp-badge" style={{ fontSize: "10.5px", background: "#e0f2fe", color: "#0369a1" }}>
                                            {slot.semester}
                                          </span>
                                          <span style={{ fontSize: "11px", color: "#64748b", fontStyle: "italic", marginLeft: "auto" }}>
                                            {slot.instructor}
                                          </span>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              )}

              {/* SUB-TAB 2: STUDENT NOTICES & CIRCULARS */}
              {scheduleSubTab === "notices" && (
                <div>
                  {/* Create Notice Form Card */}
                  <div className="sp-panel" style={{ marginBottom: "24px" }}>
                    <div className="sp-panel-header" style={{ borderBottom: "1px solid #e2e8f0", padding: "16px 20px" }}>
                      <h3 style={{ fontSize: "15px", fontWeight: 700, color: "#0f172a", margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
                        <span style={{ color: "#2563eb" }}>📢</span> Broadcast New Notice / Circular to Students
                      </h3>
                    </div>

                    <form onSubmit={handlePublishNotice} style={{ padding: "20px" }}>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", marginBottom: "16px" }}>
                        {/* Notice Title */}
                        <div style={{ gridColumn: "span 2" }}>
                          <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: "6px" }}>
                            Notice Title / Subject
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Mid-Term Examination Schedule & Room Allocations"
                            value={noticeTitle}
                            onChange={(e) => setNoticeTitle(e.target.value)}
                            className="att-input"
                            style={{ width: "100%" }}
                          />
                        </div>

                        {/* Notice Category */}
                        <div>
                          <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: "6px" }}>
                            Category / Tag
                          </label>
                          <select
                            value={noticeTag}
                            onChange={(e) => setNoticeTag(e.target.value)}
                            className="att-select"
                            style={{ width: "100%" }}
                          >
                            <option value="academic">Academic Coursework</option>
                            <option value="exam">Examination & Tests</option>
                            <option value="urgent">Urgent Announcement</option>
                            <option value="event">Campus Event / Hackathon</option>
                            <option value="notice">General Circular</option>
                          </select>
                        </div>

                        {/* Target Department */}
                        <div>
                          <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: "6px" }}>
                            Target Department
                          </label>
                          <select
                            value={noticeDepartment}
                            onChange={(e) => setNoticeDepartment(e.target.value)}
                            className="att-select"
                            style={{ width: "100%" }}
                          >
                            <option value="All Departments">All Departments (Campus-wide)</option>
                            {teacher?.department && (
                              <option value={teacher.department}>⭐ {teacher.department} (My Dept)</option>
                            )}
                            {departmentsList
                              .filter((d) => d.name !== teacher?.department)
                              .map((d) => (
                                <option key={d._id || d.name} value={d.name}>{d.name}</option>
                              ))}
                          </select>
                        </div>

                        {/* Target Semester */}
                        <div>
                          <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: "6px" }}>
                            Target Cohort / Semester
                          </label>
                          <select
                            value={noticeSemester}
                            onChange={(e) => setNoticeSemester(e.target.value)}
                            className="att-select"
                            style={{ width: "100%" }}
                          >
                            <option value="All Semesters">All Semesters (Broadcast to All)</option>
                            {ALL_SEMESTERS.map((sem) => (
                              <option key={sem} value={sem}>{sem}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Notice Message Content */}
                      <div style={{ marginBottom: "16px" }}>
                        <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: "6px" }}>
                          Detailed Announcement Message
                        </label>
                        <textarea
                          rows={4}
                          placeholder="Type the complete notice details, instructions, submission deadlines, or exam rules for students..."
                          value={noticeDescription}
                          onChange={(e) => setNoticeDescription(e.target.value)}
                          className="att-input"
                          style={{ width: "100%", resize: "vertical", fontFamily: "inherit" }}
                        />
                      </div>

                      {noticeFeedback && (
                        <div
                          style={{
                            padding: "10px 14px",
                            borderRadius: "8px",
                            marginBottom: "16px",
                            fontSize: "13px",
                            fontWeight: 600,
                            background: noticeFeedback.isError ? "#fee2e2" : "#dcfce7",
                            color: noticeFeedback.isError ? "#b91c1c" : "#15803d",
                            border: `1px solid ${noticeFeedback.isError ? "#fecaca" : "#bbf7d0"}`,
                          }}
                        >
                          {noticeFeedback.isError ? "⚠ " : "✓ "} {noticeFeedback.text}
                        </div>
                      )}

                      <div style={{ display: "flex", justifyContent: "flex-end" }}>
                        <button
                          type="submit"
                          disabled={isPublishingNotice}
                          className="dashboard-primary-button"
                          style={{ minWidth: "180px", padding: "10px 20px", fontSize: "13.5px" }}
                        >
                          {isPublishingNotice ? "Publishing Notice..." : "📢 Publish Notice for Students"}
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Published Notices List */}
                  <div className="sp-panel">
                    <div className="sp-panel-header">
                      <div>
                        <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#0f172a", margin: "0 0 2px" }}>
                          Published Notices & Circulars ({notices.length})
                        </h3>
                        <p style={{ margin: 0, fontSize: "12.5px", color: "#64748b" }}>
                          Circulars currently visible to students on their dashboard
                        </p>
                      </div>
                    </div>

                    <div className="sp-panel-body">
                      {notices.length === 0 ? (
                        <div style={{ padding: "40px 20px", textAlign: "center", background: "#f8fafc", borderRadius: "10px", border: "1px dashed #cbd5e1", color: "#64748b" }}>
                          <div style={{ fontSize: "15px", fontWeight: 700, color: "#0f172a", marginBottom: "4px" }}>
                            No Notices Published Yet
                          </div>
                          <p style={{ margin: 0, fontSize: "13px" }}>
                            Use the form above to post announcements, exam schedules, or circulars for students.
                          </p>
                        </div>
                      ) : (
                        <div className="sp-notice-list">
                          {notices.map((notice) => (
                            <div className="sp-notice-card" key={notice._id} style={{ padding: "18px 20px", position: "relative" }}>
                              <div className="sp-notice-top">
                                <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                                  <span className={`sp-notice-tag ${notice.tag}`}>{notice.tagLabel}</span>
                                  <span className="sp-badge sp-badge-grade-b" style={{ fontSize: "11px" }}>{notice.semester}</span>
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                  <span className="sp-notice-date" style={{ fontWeight: 600 }}>{notice.date}</span>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteNotice(notice._id)}
                                    title="Delete this notice"
                                    style={{
                                      background: "none",
                                      border: "none",
                                      color: "#94a3b8",
                                      cursor: "pointer",
                                      fontSize: "13px",
                                      padding: "3px 8px",
                                      borderRadius: "4px",
                                    }}
                                    onMouseEnter={(e) => { e.currentTarget.style.color = "#dc2626"; e.currentTarget.style.background = "#fee2e2"; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.color = "#94a3b8"; e.currentTarget.style.background = "none"; }}
                                  >
                                    🗑 Delete
                                  </button>
                                </div>
                              </div>
                              <h3 className="sp-notice-title" style={{ fontSize: "15.5px", margin: "6px 0 4px", color: "#0f172a" }}>
                                {notice.title}
                              </h3>
                              <p className="sp-notice-desc" style={{ fontSize: "13px", color: "#475569", lineHeight: 1.5, margin: "0 0 8px" }}>
                                {notice.description}
                              </p>
                              <div style={{ fontSize: "11.5px", color: "#64748b" }}>
                                Published by: <strong>{notice.instructor || "Faculty"}</strong>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: STUDENT ATTENDANCE & ROLL CALL (RADIO BUTTONS) */}
          {activeTab === "attendance" && (
            <div className="sp-panel" style={{ background: "#ffffff", borderRadius: "14px", border: "1px solid #e2e8f0", overflow: "hidden" }}>
              {/* Panel Header */}
              <div className="sp-panel-header" style={{ padding: "20px 24px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
                <div>
                  <h2 style={{ fontSize: "19px", fontWeight: 800, color: "#0f172a", margin: "0 0 4px", display: "flex", alignItems: "center", gap: "8px" }}>
                    <span>Student Attendance & Roll Call</span>
                    <span className="sp-badge sp-badge-grade-aplus" style={{ fontSize: "11px", fontWeight: 700 }}>
                      Radio Marking Mode
                    </span>
                  </h2>
                  <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                    Take daily roll call for <strong>{teacherDepartment}</strong> students using one-click radio buttons (Present, Absent, Late).
                  </p>
                </div>

                <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                  {editingSessionId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSessionId(null);
                        setAttendanceRadioMap({});
                        setAttendanceRemarksMap({});
                        setAttendanceFeedback(null);
                      }}
                      className="att-btn"
                      style={{ fontSize: "12.5px", padding: "8px 14px" }}
                    >
                      New Attendance Session
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleSaveAttendance()}
                    className="dashboard-primary-button"
                    disabled={isSavingAttendance}
                    style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "9px 18px", borderRadius: "8px", fontWeight: 700, fontSize: "13.5px" }}
                  >
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                      <polyline points="17 21 17 13 7 13 7 21" />
                      <polyline points="7 3 7 8 15 8" />
                    </svg>
                    <span>
                      {isSavingAttendance
                        ? "Saving Sheet..."
                        : editingSessionId
                          ? "Update Loaded Session"
                          : "Save Attendance Sheet"}
                    </span>
                  </button>
                </div>
              </div>

              {/* Attendance Controls Bar (Date, Subject, Semester, Slot, Search) */}
              <div className="att-controls-card">
                <div className="att-controls-grid">
                  {/* Date Selector */}
                  <div className="att-field-group">
                    <label htmlFor="att-date-input" className="att-field-label">Attendance Date</label>
                    <input
                      id="att-date-input"
                      type="date"
                      className="att-input"
                      value={attendanceDate}
                      onChange={(e) => setAttendanceDate(e.target.value)}
                    />
                  </div>

                  {/* Subject Dropdown */}
                  <div className="att-field-group">
                    <label htmlFor="att-subject-select" className="att-field-label">Course Subject</label>
                    <select
                      id="att-subject-select"
                      className="att-select"
                      value={attendanceSubject}
                      onChange={(e) => {
                        hasEditedAttendanceSubjectRef.current = true;
                        setAttendanceSubject(e.target.value);
                      }}
                    >
                      {availableSubjects.map((subj) => (
                        <option key={subj} value={subj}>{subj}</option>
                      ))}
                    </select>
                  </div>

                  {/* Semester Dropdown */}
                  <div className="att-field-group">
                    <label htmlFor="att-sem-select" className="att-field-label">Cohort / Semester</label>
                    <select
                      id="att-sem-select"
                      className="att-select"
                      value={attendanceSemester}
                      onChange={(e) => setAttendanceSemester(e.target.value)}
                    >
                      {ATTENDANCE_SEMESTERS.map((sem) => (
                        <option key={sem} value={sem}>{sem}</option>
                      ))}
                    </select>
                  </div>

                  {/* Time Slot */}
                  <div className="att-field-group">
                    <label htmlFor="att-slot-select" className="att-field-label">Lecture Time Slot</label>
                    <select
                      id="att-slot-select"
                      className="att-select"
                      value={attendanceTimeSlot}
                      onChange={(e) => setAttendanceTimeSlot(e.target.value)}
                    >
                      {ATTENDANCE_TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>{slot}</option>
                      ))}
                    </select>
                  </div>

                  {/* Search Input */}
                  <div className="att-field-group">
                    <label htmlFor="att-search-input" className="att-field-label">Search Student</label>
                    <div style={{ position: "relative" }}>
                      <input
                        id="att-search-input"
                        type="text"
                        placeholder="Search by name, roll no..."
                        className="att-input"
                        value={attendanceSearch}
                        onChange={(e) => setAttendanceSearch(e.target.value)}
                      />
                      {attendanceSearch && (
                        <button
                          type="button"
                          onClick={() => setAttendanceSearch("")}
                          style={{ position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "#94a3b8", cursor: "pointer", fontSize: "14px" }}
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Custom Subject Input if selected */}
                {attendanceSubject === "Custom / Other Subject..." && (
                  <div style={{ marginTop: "12px", paddingTop: "12px", borderTop: "1px dashed #e2e8f0" }}>
                    <label htmlFor="att-custom-subj" className="att-field-label">Specify Custom Subject Name *</label>
                    <input
                      id="att-custom-subj"
                      type="text"
                      className="att-input"
                      placeholder="e.g. Distributed Computing Lab"
                      value={attendanceCustomSubject}
                      onChange={(e) => setAttendanceCustomSubject(e.target.value)}
                      style={{ maxWidth: "400px" }}
                    />
                  </div>
                )}
              </div>

              {/* Simple Attendance Stat Cards */}
              <div className="att-simple-stat-bar">
                <div className="att-stat-box att-stat-box-total">
                  <div className="att-stat-box-top">
                    <span className="att-stat-dot dot-blue" />
                    <span className="att-stat-box-label">Total Students</span>
                  </div>
                  <strong className="att-stat-box-value">{attendanceStats.total}</strong>
                </div>

                <div className="att-stat-box att-stat-box-present">
                  <div className="att-stat-box-top">
                    <span className="att-stat-dot dot-green" />
                    <span className="att-stat-box-label">Present</span>
                  </div>
                  <strong className="att-stat-box-value">{attendanceStats.present}</strong>
                </div>

                <div className="att-stat-box att-stat-box-absent">
                  <div className="att-stat-box-top">
                    <span className="att-stat-dot dot-red" />
                    <span className="att-stat-box-label">Absent</span>
                  </div>
                  <strong className="att-stat-box-value">{attendanceStats.absent}</strong>
                </div>

                <div className="att-stat-box att-stat-box-unmarked">
                  <div className="att-stat-box-top">
                    <span className="att-stat-dot dot-gray" />
                    <span className="att-stat-box-label">Unmarked</span>
                  </div>
                  <strong className="att-stat-box-value">{attendanceStats.unmarked}</strong>
                </div>
              </div>

              {/* Quick Bulk Actions Toolbar */}
              <div className="att-toolbar">
                <div className="att-toolbar-left">
                  <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#475569" }}>
                    Bulk Radio Actions:
                  </span>
                  <button
                    type="button"
                    className="att-btn att-btn-mark-present"
                    onClick={() => markAllStatus("Present")}
                    title="Mark all listed students as Present"
                  >
                    ✓ Mark All Present
                  </button>
                  <button
                    type="button"
                    className="att-btn att-btn-mark-absent"
                    onClick={() => markAllStatus("Absent")}
                    title="Mark all listed students as Absent"
                  >
                    ✕ Mark All Absent
                  </button>
                  <button
                    type="button"
                    className="att-btn att-btn-reset"
                    onClick={() => resetAllStatus()}
                    title="Clear radio selection for all"
                  >
                    ↺ Reset All
                  </button>
                </div>

                <div className="att-toolbar-right">
                  <span style={{ fontSize: "12.5px", color: "#64748b", fontWeight: 600 }}>
                    {attendanceStats.marked} of {attendanceStats.total} marked
                  </span>
                </div>
              </div>

              {/* Feedback Alert Banner */}
              {attendanceFeedback && (
                <div
                  className={`att-alert ${attendanceFeedback.isError ? "att-alert-error" : "att-alert-success"}`}
                >
                  <span style={{ fontSize: "16px" }}>{attendanceFeedback.isError ? "⚠" : "✓"}</span>
                  <span>{attendanceFeedback.text}</span>
                </div>
              )}

              {/* Students Radio Button Attendance Table */}
              <div className="att-table-wrap">
                <table className="att-table">
                  <thead>
                    <tr>
                      <th style={{ width: "45px", textAlign: "center" }}>#</th>
                      <th style={{ minWidth: "180px" }}>Student Details</th>
                      <th style={{ minWidth: "120px" }}>Program / Cohort</th>
                      <th style={{ minWidth: "290px", textAlign: "center" }}>
                        Attendance
                      </th>
                      <th style={{ width: "110px", textAlign: "center" }}>Status</th>
                      <th style={{ minWidth: "180px" }}>Remarks / Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendanceFilteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan="6" style={{ textAlign: "center", padding: "40px 20px", color: "#64748b" }}>
                          <div style={{ fontSize: "16px", fontWeight: 700, color: "#0f172a", marginBottom: "6px" }}>
                            No students found in {attendanceSemester}
                          </div>
                          <p style={{ margin: 0, fontSize: "13px" }}>
                            {attendanceSearch
                              ? `No students matching "${attendanceSearch}" in ${attendanceSemester}.`
                              : `There are currently no ${teacherDepartment} students enrolled in ${attendanceSemester}.`}
                          </p>
                        </td>
                      </tr>
                    ) : (
                      attendanceFilteredStudents.map((s, idx) => {
                        const currentStatus = attendanceRadioMap[s._id] || "";
                        const remarksVal = attendanceRemarksMap[s._id] || "";
                        const sInitials = getInitials(s.name);

                        return (
                          <tr key={s._id} className={currentStatus ? `row-${currentStatus.toLowerCase()}` : ""}>
                            <td style={{ textAlign: "center", fontWeight: 600, color: "#64748b" }}>
                              {idx + 1}
                            </td>
                            <td>
                              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <div className="att-student-avatar">
                                  {s.profilePhoto ? (
                                    <img src={s.profilePhoto} alt={s.name} />
                                  ) : (
                                    <span>{sInitials}</span>
                                  )}
                                </div>
                                <div>
                                  <strong style={{ color: "#0f172a", display: "block", fontSize: "13.5px" }}>
                                    {s.name}
                                  </strong>
                                  <span style={{ fontSize: "11.5px", color: "#64748b" }}>
                                    Roll No: <strong>{s.studentId || s.rollNo || "—"}</strong>
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className="sp-badge sp-badge-grade-aplus" style={{ marginRight: "4px" }}>
                                {s.course || teacherCourse}
                              </span>
                              <span className="sp-badge sp-badge-grade-b">
                                Sem {s.semester || 1}
                              </span>
                            </td>
                            <td>
                              {/* The genuine Radio Button Group */}
                              <div className="att-radio-group">
                                <label className={`att-radio-pill att-pill-present ${currentStatus === "Present" ? "is-checked" : ""}`}>
                                  <input
                                    type="radio"
                                    name={`attendance_${s._id}`}
                                    value="Present"
                                    checked={currentStatus === "Present"}
                                    onChange={() => handleRadioChange(s._id, "Present")}
                                  />
                                  <span className="att-radio-circle" />
                                  <span className="att-radio-text">Present</span>
                                </label>

                                <label className={`att-radio-pill att-pill-absent ${currentStatus === "Absent" ? "is-checked" : ""}`}>
                                  <input
                                    type="radio"
                                    name={`attendance_${s._id}`}
                                    value="Absent"
                                    checked={currentStatus === "Absent"}
                                    onChange={() => handleRadioChange(s._id, "Absent")}
                                  />
                                  <span className="att-radio-circle" />
                                  <span className="att-radio-text">Absent</span>
                                </label>
                              </div>
                            </td>
                            <td style={{ textAlign: "center" }}>
                              {currentStatus === "Present" && (
                                <span className="att-badge att-badge-present">Present</span>
                              )}
                              {currentStatus === "Absent" && (
                                <span className="att-badge att-badge-absent">Absent</span>
                              )}
                              {!currentStatus && (
                                <span className="att-badge att-badge-unmarked">Unmarked</span>
                              )}
                            </td>
                            <td>
                              <input
                                type="text"
                                className="att-remarks-input"
                                placeholder="Add note (optional)..."
                                value={remarksVal}
                                onChange={(e) => handleRemarkChange(s._id, e.target.value)}
                              />
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Bottom Footer Save Action Bar */}
              <div className="att-bottom-bar">
                <div style={{ fontSize: "13px", color: "#475569" }}>
                  Sheet Summary: <strong>{attendanceStats.present}</strong> Present · <strong>{attendanceStats.absent}</strong> Absent · <strong>{attendanceStats.unmarked}</strong> Unmarked
                </div>

                <div style={{ display: "flex", gap: "10px" }}>
                  <button
                    type="button"
                    onClick={() => handleSaveAttendance()}
                    className="dashboard-primary-button"
                    disabled={isSavingAttendance || attendanceFilteredStudents.length === 0}
                    style={{ minWidth: "160px" }}
                  >
                    {isSavingAttendance ? "Saving Sheet..." : "Save Attendance Sheet"}
                  </button>
                </div>
              </div>

              {/* Recent Attendance Sessions History */}
              <div className="att-history-section">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                  <div>
                    <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#0f172a", margin: "0 0 2px" }}>
                      Recent Attendance Sessions
                    </h3>
                    <p style={{ margin: 0, fontSize: "12.5px", color: "#64748b" }}>
                      Past recorded attendance sessions for {teacherDepartment}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={fetchRecentSessions}
                    className="att-btn"
                    disabled={isLoadingAttendanceHistory}
                    style={{ fontSize: "12px", padding: "5px 12px" }}
                  >
                    {isLoadingAttendanceHistory ? "Refreshing..." : "↻ Refresh History"}
                  </button>
                </div>

                {recentAttendanceSessions.length === 0 ? (
                  <div style={{ padding: "20px", textAlign: "center", background: "#f8fafc", borderRadius: "8px", border: "1px dashed #cbd5e1", color: "#64748b", fontSize: "13px" }}>
                    No attendance records found yet. Mark and save an attendance sheet above to build session history.
                  </div>
                ) : (
                  <div className="sp-table-wrap" style={{ border: "1px solid #e2e8f0", borderRadius: "8px" }}>
                    <table className="sp-table" style={{ fontSize: "12.5px" }}>
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Subject</th>
                          <th>Semester</th>
                          <th>Time Slot</th>
                          <th>Attendance Summary</th>
                          <th>Present %</th>
                          <th style={{ textAlign: "right" }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recentAttendanceSessions.map((session) => {
                          const sDate = session.date ? new Date(session.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";
                          const pRate = session.totalStudents > 0 ? Math.round((session.totalPresent / session.totalStudents) * 100) : 0;
                          return (
                            <tr key={session._id}>
                              <td><strong style={{ color: "#0f172a" }}>{sDate}</strong></td>
                              <td><span className="sp-badge sp-badge-grade-a">{session.subject}</span></td>
                              <td><span className="sp-badge sp-badge-grade-b">{session.semester}</span></td>
                              <td><span style={{ color: "#475569" }}>{session.timeSlot || "—"}</span></td>
                              <td>
                                <span style={{ color: "#059669", fontWeight: 700 }}>{session.totalPresent} Present</span> /{" "}
                                <span style={{ color: "#dc2626", fontWeight: 700 }}>{session.totalAbsent} Absent</span>
                                <span style={{ color: "#64748b", marginLeft: "6px" }}>({session.totalStudents} total)</span>
                              </td>
                              <td>
                                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                                  <span style={{ fontWeight: 700, color: pRate >= 75 ? "#059669" : "#dc2626" }}>{pRate}%</span>
                                  <div style={{ width: "50px", height: "6px", background: "#e2e8f0", borderRadius: "3px", overflow: "hidden" }}>
                                    <div style={{ width: `${pRate}%`, height: "100%", background: pRate >= 75 ? "#10b981" : "#ef4444" }} />
                                  </div>
                                </div>
                              </td>
                              <td style={{ textAlign: "right" }}>
                                <button
                                  type="button"
                                  onClick={() => handleLoadSession(session)}
                                  className="att-btn"
                                  style={{ fontSize: "11.5px", padding: "4px 10px", background: "#2563eb", color: "#ffffff", borderColor: "#1d4ed8" }}
                                >
                                  Load Sheet
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* LINE-BY-LINE BATCH MARKS ENTRY MODAL */}
      {showMarkModal && (
        <div
          className="teacher-modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowMarkModal(false)}
        >
          <div
            className="teacher-modal-card-batch"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="batch-modal-header">
              <div>
                <h3>
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="#2563eb">
                    <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10h-4v4h-2v-4H7v-2h4V7h2v4h4v2z" />
                  </svg>
                  Record Student Assessment Marks
                </h3>
                <p>
                  <strong>{teacherDepartment}</strong> ({teacherCourse}) · Line-by-line mark recording for enrolled students
                </p>
              </div>
              <button
                type="button"
                className="teacher-modal-close-btn"
                onClick={() => setShowMarkModal(false)}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleBatchSubmit} style={{ display: "contents" }}>
              <div className="batch-modal-body">
                {/* 1. Exam Title (Text Box) & Subject (Dropdown List) */}
                <div className="batch-exam-selector-box">
                  <div className="batch-exam-grid">
                    {/* Exam Title Text Box */}
                    <div className="batch-field-group">
                      <label htmlFor="batch-exam-title">
                        Exam / Assessment Title *
                      </label>
                      <input
                        id="batch-exam-title"
                        type="text"
                        className="batch-text-input"
                        placeholder="e.g. Midterm Exam, Unit Test 1, Semester Exam..."
                        value={examTitle}
                        onChange={(e) => handleExamTitleChange(e.target.value)}
                        required
                      />
                    </div>

                    {/* Subject Dropdown List */}
                    <div className="batch-field-group">
                      <label htmlFor="batch-subject-select">
                        Subject *
                      </label>
                      <select
                        id="batch-subject-select"
                        className="batch-select-input"
                        value={selectedSubject}
                        onChange={(e) => handleSubjectChange(e.target.value)}
                        required
                      >
                        <option value="">-- Select Subject --</option>
                        {ALL_SUBJECTS.map((subj) => (
                          <option key={subj} value={subj}>
                            {subj}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Semester Dropdown List */}
                    <div className="batch-field-group">
                      <label htmlFor="batch-semester-select">
                        Semester *
                      </label>
                      <select
                        id="batch-semester-select"
                        className="batch-select-input"
                        value={selectedSemester}
                        onChange={(e) => handleSemesterChange(e.target.value)}
                        required
                      >
                        <option value="">-- Select Semester --</option>
                        {ALL_SEMESTERS.map((sem) => (
                          <option key={sem} value={sem}>
                            {sem}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {selectedSubject === "Custom / Other Subject..." && (
                    <div style={{ marginTop: 10 }}>
                      <label style={{ fontSize: "12px", color: "#1e3a8a", fontWeight: 700, display: "block", marginBottom: 4 }}>
                        Type Custom Subject Name *
                      </label>
                      <input
                        type="text"
                        className="batch-text-input"
                        placeholder="Type custom subject name (e.g. Mobile Computing, Big Data)..."
                        value={customSubject}
                        onChange={(e) => handleCustomSubjectChange(e.target.value)}
                        required
                        autoFocus
                      />
                    </div>
                  )}

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10, fontSize: "12px", color: "#64748b", flexWrap: "wrap", gap: 6 }}>
                    <span>Target: <strong>{examTitle || "Exam"}</strong> · Subject: <strong>{effectiveSubject || "None"}</strong> · Semester: <strong>{selectedSemester}</strong></span>
                    <span>Max Marks: <strong>100</strong> · Passing: <strong>40</strong></span>
                  </div>
                </div>

                {/* 2. Toolbar: Search & Quick Actions */}
                <div className="batch-toolbar">
                  <div className="batch-toolbar-left">
                    <input
                      type="text"
                      className="batch-search-input"
                      placeholder="Filter student..."
                      value={batchFilter}
                      onChange={(e) => setBatchFilter(e.target.value)}
                    />
                    <button
                      type="button"
                      className="batch-quick-btn"
                      onClick={handleFillPassToBlanks}
                      title="Set 40 (minimum pass) for any student without an entered score"
                    >
                      Fill 40 (Pass) to blanks
                    </button>
                    <button
                      type="button"
                      className="batch-quick-btn"
                      onClick={handleClearAllScores}
                      title="Clear all entered marks"
                    >
                      Clear All
                    </button>
                  </div>

                  <div style={{ fontSize: "12.5px", color: "#334155", fontWeight: 700 }}>
                    {filledCount} of {modalFilteredStudents.length} students graded ({selectedSemester})
                  </div>
                </div>

                {/* 3. Line-by-line Student List Table */}
                <div className="batch-score-table-wrap">
                  <table className="batch-score-table">
                    <thead>
                      <tr>
                        <th style={{ width: "40px", textAlign: "center" }}>#</th>
                        <th>Student Name & Roll No</th>
                        <th>Program & Semester</th>
                        <th style={{ width: "135px" }}>Score (0 - 100)</th>
                        <th style={{ width: "150px" }}>Result Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {modalFilteredStudents.length === 0 ? (
                        <tr>
                          <td colSpan="5" style={{ textAlign: "center", padding: "36px 20px", color: "#64748b" }}>
                            <div style={{ fontSize: "15px", fontWeight: 700, color: "#0f172a", marginBottom: "4px" }}>
                              No students found in {selectedSemester}
                            </div>
                            <p style={{ margin: 0, fontSize: "12.5px" }}>
                              {batchFilter
                                ? `No students match "${batchFilter}" in ${selectedSemester}.`
                                : `There are currently no ${teacherDepartment} students enrolled in ${selectedSemester}.`}
                            </p>
                          </td>
                        </tr>
                      ) : (
                        modalFilteredStudents.map((s, idx) => {
                          const sVal = batchScores[s._id] ?? "";
                          const evaluation = getScoreEvaluation(sVal);

                          return (
                            <tr key={s._id}>
                              <td style={{ textAlign: "center", color: "#64748b", fontWeight: 600 }}>
                                {idx + 1}
                              </td>
                              <td>
                                <strong style={{ color: "#0f172a", display: "block", fontSize: "13.5px" }}>
                                  {s.name}
                                </strong>
                                <span style={{ fontSize: "11.5px", color: "#64748b" }}>
                                  Roll / ID: {s.studentId || s.rollNo}
                                </span>
                              </td>
                              <td>
                                <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                                  <span className="sp-badge sp-badge-grade-aplus">
                                    {s.course || teacherCourse}
                                  </span>
                                  <span className="sp-badge sp-badge-grade-b">
                                    Sem {s.semester || 1}
                                  </span>
                                </div>
                              </td>
                              <td>
                                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                  <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.5"
                                    className="score-entry-input"
                                    placeholder="—"
                                    value={sVal}
                                    onChange={(e) => handleScoreChange(s._id, e.target.value)}
                                  />
                                  <span style={{ fontSize: "11.5px", color: "#94a3b8" }}>/100</span>
                                </div>
                              </td>
                              <td>
                                <span className={`sp-badge ${evaluation.badgeClass}`}>
                                  {evaluation.label}
                                </span>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="batch-modal-footer">
                <div style={{ flex: 1, minWidth: "220px" }}>
                  {batchFeedback.text && (
                    <div
                      style={{
                        fontSize: "12.5px",
                        fontWeight: 600,
                        color: batchFeedback.isError ? "#dc2626" : "#059669",
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <span>{batchFeedback.isError ? "⚠" : "✓"}</span>
                      <span>{batchFeedback.text}</span>
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", gap: 10 }}>
                  <button
                    type="button"
                    className="dashboard-cancel-button"
                    onClick={() => setShowMarkModal(false)}
                    disabled={batchSaving}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="dashboard-primary-button"
                    disabled={batchSaving}
                    style={{ minWidth: 140 }}
                  >
                    {batchSaving ? "Saving Marks..." : `Save All Marks (${filledCount})`}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default TeacherDashboard;
