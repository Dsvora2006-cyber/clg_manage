import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

async function readApiResponse(response) {
  const body = await response.text();
  let data;

  try {
    data = body ? JSON.parse(body) : {};
  } catch {
    if (response.status >= 502 && response.status <= 504) {
      throw new Error(
        `Cannot connect to the backend (HTTP ${response.status}). Waiting for the server on port 5000 and MongoDB...`,
      );
    }
    throw new Error(
      "The backend did not return valid data. Start the server with `npm run dev` from D:\\FSD_project.",
    );
  }

  if (!response.ok) {
    if (response.status >= 502 && response.status <= 504 && !data.message) {
      throw new Error(
        `Cannot connect to the backend (HTTP ${response.status}). Waiting for the server on port 5000 and MongoDB...`,
      );
    }
    throw new Error(
      data.message || `The server request failed (${response.status}).`,
    );
  }

  return data;
}

function getConnectionError(error) {
  if (error instanceof TypeError) {
    return "Cannot connect to the backend. Start it with `cd D:\\FSD_project\\server` and `npm run dev`, and make sure MongoDB is running.";
  }
  return error.message || "The request failed.";
}

const dashboardDate = new Date();
const baseCourses = ["BCA", "BBA", "B.Com", "MCA", "MBA", "BTECH", "MTECH", "Mscit", "Bscit"];
const genderOptions = ["Female", "Male", "Non-binary", "Prefer not to say"];
const bloodGroupOptions = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const qualificationOptions = [
  "10th",
  "12th",
  "Diploma",
  "Bachelor's Degree",
  "Postgraduate Degree",
  "Other",
];

function formatDisplayDate(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString();
}

function toDateInputValue(value) {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

function buildEditFormState(student) {
  const nameParts = String(student?.name || "").trim().split(/\s+/).filter(Boolean);
  return {
    firstName: student?.firstName || nameParts[0] || "",
    lastName: student?.lastName || nameParts.slice(1).join(" ") || "",
    name: student?.name || "",
    dateOfBirth: toDateInputValue(student?.dateOfBirth),
    gender: student?.gender || "",
    bloodGroup: student?.bloodGroup || "",
    emailAddress: student?.emailAddress || "",
    mobileNumber: student?.mobileNumber || "",
    alternateMobile: student?.alternateMobile || "",
    city: student?.city || "",
    state: student?.state || "",
    pincode: student?.pincode || "",
    address: student?.address || "",
    departmentId: student?.departmentId ? String(student.departmentId) : "",
    courseId: student?.courseId ? String(student.courseId) : "",
    department: student?.department || "",
    course: student?.course || "",
    semester: student?.semester ? String(student.semester) : "",
    admissionDate: toDateInputValue(student?.admissionDate),
    previousQualification: student?.previousQualification || "",
    previousSchoolCollege: student?.previousSchoolCollege || "",
    previousPercentage:
      student?.previousPercentage !== undefined && student?.previousPercentage !== null
        ? String(student.previousPercentage)
        : "",
    fatherName: student?.fatherName || "",
    motherName: student?.motherName || "",
    guardianMobile: student?.guardianMobile || "",
    guardianEmail: student?.guardianEmail || "",
    occupation: student?.occupation || "",
  };
}

function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [marks, setMarks] = useState([]);
  const [departmentsCatalog, setDepartmentsCatalog] = useState([]);
  const [coursesCatalog, setCoursesCatalog] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [teachersError, setTeachersError] = useState("");
  const [marksError, setMarksError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [semesterFilter, setSemesterFilter] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [editingStudent, setEditingStudent] = useState(null);
  const [editForm, setEditForm] = useState(() => buildEditFormState(null));
  const [editError, setEditError] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [deletingId, setDeletingId] = useState("");
  const [actionBanner, setActionBanner] = useState(null);

  const fetchDashboardData = useCallback(async ({ showSpinner = false } = {}) => {
    if (showSpinner) setIsRefreshing(true);
    let anyFailed = false;

    const results = await Promise.allSettled([
      fetch("/api/students", { cache: "no-store" }).then(readApiResponse),
      fetch("/api/teachers", { cache: "no-store" }).then(readApiResponse),
      fetch("/api/marks", { cache: "no-store" }).then(readApiResponse),
      fetch("/api/catalog/departments", { cache: "no-store" }).then(readApiResponse),
      fetch("/api/catalog/courses", { cache: "no-store" }).then(readApiResponse),
    ]);

    const [studentsRes, teachersRes, marksRes, deptsRes, coursesRes] = results;

    if (studentsRes.status === "fulfilled") {
      setStudents(Array.isArray(studentsRes.value) ? studentsRes.value : []);
      setLoadError("");
    } else {
      anyFailed = true;
      setLoadError(getConnectionError(studentsRes.reason));
    }

    if (teachersRes.status === "fulfilled") {
      setTeachers(Array.isArray(teachersRes.value) ? teachersRes.value : []);
      setTeachersError("");
    } else {
      anyFailed = true;
      setTeachersError(getConnectionError(teachersRes.reason));
    }

    if (marksRes.status === "fulfilled") {
      setMarks(Array.isArray(marksRes.value) ? marksRes.value : []);
      setMarksError("");
    } else {
      anyFailed = true;
      setMarksError(getConnectionError(marksRes.reason));
    }

    if (deptsRes.status === "fulfilled") {
      setDepartmentsCatalog(Array.isArray(deptsRes.value) ? deptsRes.value : []);
    }
    if (coursesRes.status === "fulfilled") {
      setCoursesCatalog(Array.isArray(coursesRes.value) ? coursesRes.value : []);
    }

    setIsLoading(false);
    if (showSpinner) setIsRefreshing(false);
    return !anyFailed;
  }, []);

  useEffect(() => {
    let active = true;
    let retryTimer = null;

    const runLoad = async () => {
      const ok = await fetchDashboardData();
      if (active && !ok) {
        retryTimer = setTimeout(runLoad, 3000);
      }
    };

    runLoad();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        fetchDashboardData();
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    window.addEventListener("pageshow", handleVisibilityOrFocus);

    return () => {
      active = false;
      if (retryTimer) clearTimeout(retryTimer);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      window.removeEventListener("pageshow", handleVisibilityOrFocus);
    };
  }, [fetchDashboardData]);

  useEffect(() => {
    if (location.hash === "#student-records") {
      const target = document.getElementById("student-records");
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }, [location.hash]);

  const allCourseNames = useMemo(() => {
    const known = new Set(baseCourses);
    students.forEach((student) => {
      if (student.course?.trim()) known.add(student.course.trim());
    });
    return Array.from(known);
  }, [students]);

  const availableDepartments = useMemo(
    () =>
      Array.from(
        new Set(
          students
            .map((student) => student.department?.trim())
            .filter(Boolean),
        ),
      ).sort((a, b) => a.localeCompare(b)),
    [students],
  );

  const availableCourses = useMemo(
    () =>
      Array.from(
        new Set(
          students
            .map((student) => student.course?.trim())
            .filter(Boolean),
        ),
      ).sort((a, b) => a.localeCompare(b)),
    [students],
  );

  const availableSemesters = useMemo(
    () =>
      Array.from(
        new Set(
          students
            .map((student) => student.semester)
            .filter((sem) => Number.isInteger(sem)),
        ),
      ).sort((a, b) => a - b),
    [students],
  );

  const courseCounts = useMemo(
    () =>
      allCourseNames.map((course) => ({
        name: course,
        count: students.filter((student) => student.course === course).length,
      })),
    [allCourseNames, students],
  );
  const representedCourses = courseCounts.filter((course) => course.count > 0);
  const thisMonthCount = students.filter((student) => {
    const createdAt = new Date(student.createdAt);
    return (
      !Number.isNaN(createdAt.getTime()) &&
      createdAt.getMonth() === dashboardDate.getMonth() &&
      createdAt.getFullYear() === dashboardDate.getFullYear()
    );
  }).length;
  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return students.filter((student) => {
      if (departmentFilter && (student.department || "").trim() !== departmentFilter) {
        return false;
      }
      if (courseFilter && (student.course || "").trim() !== courseFilter) {
        return false;
      }
      if (semesterFilter && String(student.semester || "") !== semesterFilter) {
        return false;
      }
      if (!query) return true;
      return [
        student.name,
        student.firstName,
        student.lastName,
        student.studentId,
        student.rollNo,
        student.course,
        student.department,
        student.emailAddress,
        student.mobileNumber,
        student.semester ? `sem ${student.semester}` : "",
      ].some((value) => String(value || "").toLowerCase().includes(query));
    });
  }, [students, search, departmentFilter, courseFilter, semesterFilter]);
  const maxCourseCount = Math.max(...courseCounts.map((course) => course.count), 1);
  const averageMark = marks.length
    ? marks.reduce((total, mark) => total + mark.score, 0) / marks.length
    : null;
  const hasActiveFilters = Boolean(search.trim() || departmentFilter || courseFilter || semesterFilter);

  const editFilteredCourses = useMemo(() => {
    if (!editForm.departmentId) return coursesCatalog;
    return coursesCatalog.filter(
      (c) => String(c.department?._id || c.department) === String(editForm.departmentId),
    );
  }, [coursesCatalog, editForm.departmentId]);

  const selectedEditCourse = useMemo(
    () => coursesCatalog.find((c) => String(c._id) === String(editForm.courseId)) || null,
    [coursesCatalog, editForm.courseId],
  );

  const openEditStudent = (student) => {
    setSelectedStudent(null);
    setDeleteConfirmId(null);
    setEditError("");
    const initial = buildEditFormState(student);
    if (!initial.departmentId && student?.department && departmentsCatalog.length > 0) {
      const matchedDept = departmentsCatalog.find(
        (d) => d.name.toLowerCase() === student.department.trim().toLowerCase(),
      );
      if (matchedDept) initial.departmentId = String(matchedDept._id);
    }
    if (!initial.courseId && student?.course && coursesCatalog.length > 0) {
      const matchedCourse = coursesCatalog.find(
        (c) =>
          c.name.toLowerCase() === student.course.trim().toLowerCase() &&
          (!initial.departmentId || String(c.department?._id || c.department) === initial.departmentId),
      );
      if (matchedCourse) initial.courseId = String(matchedCourse._id);
    }
    setEditForm(initial);
    setEditingStudent(student);
  };

  const handleSaveStudentEdit = async (event) => {
    event.preventDefault();
    if (!editingStudent?._id) return;
    setEditError("");
    setIsSavingEdit(true);

    try {
      const response = await fetch(`/api/students/${editingStudent._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      const updated = await readApiResponse(response);
      setStudents((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item)),
      );
      setMarks((prev) =>
        prev.map((mark) =>
          mark.student?._id === updated._id
            ? { ...mark, student: { ...mark.student, name: updated.name, course: updated.course } }
            : mark,
        ),
      );
      setEditingStudent(null);
      setActionBanner({
        isError: false,
        text: `Updated ${updated.name || "student"} (${updated.studentId || updated.rollNo}) successfully.`,
      });
    } catch (error) {
      setEditError(getConnectionError(error));
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteStudent = async (student) => {
    if (!student?._id) return;
    setDeletingId(student._id);
    setActionBanner(null);

    try {
      const response = await fetch(`/api/students/${student._id}`, {
        method: "DELETE",
      });
      await readApiResponse(response);
      setStudents((prev) => prev.filter((item) => item._id !== student._id));
      setMarks((prev) => prev.filter((mark) => mark.student?._id !== student._id));
      setDeleteConfirmId(null);
      if (selectedStudent?._id === student._id) setSelectedStudent(null);
      setActionBanner({
        isError: false,
        text: `Deleted student ${student.name || student.studentId || student.rollNo}.`,
      });
    } catch (error) {
      setActionBanner({
        isError: true,
        text: getConnectionError(error),
      });
    } finally {
      setDeletingId("");
    }
  };

  return (
    <div className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <a className="dashboard-brand" href="/dashboard" aria-label="LJ College Admin home">
          <span className="dashboard-brand-mark">
            <img src="/lj-logo.jpg" alt="LJ College logo" />
          </span>
          <span>
            <strong>LJ College</strong>
            <small>ADMIN PORTAL</small>
          </span>
        </a>

        <p className="dashboard-nav-label">WORKSPACE</p>
        <nav className="dashboard-nav" aria-label="Main navigation">
          <Link className="dashboard-nav-item is-active" to="/dashboard" aria-current="page">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13h6V4H4v9Zm0 7h6v-4H4v4Zm10 0h6v-9h-6v9Zm0-16v4h6V4h-6Z" /></svg>
            Overview
          </Link>
          <a
            className="dashboard-nav-item"
            href="#student-records"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 11a4 4 0 1 0-3.99-4A4 4 0 0 0 16 11ZM8 11a3.5 3.5 0 1 0-.01-7A3.5 3.5 0 0 0 8 11Zm0 2c-2.67 0-8 1.34-8 4v3h11v-3c0-1.11.59-2.05 1.56-2.79A14.3 14.3 0 0 0 8 13Zm8 0c-.34 0-.72.02-1.12.06A4.9 4.9 0 0 1 17 17v3h7v-3c0-2.66-5.33-4-8-4Z" /></svg>
            Students
            <span className="dashboard-nav-count">{students.length}</span>
          </a>
          <Link
            className="dashboard-nav-item"
            to="/dashboard/teachers"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" /></svg>
            Teachers
            <span className="dashboard-nav-count">{teachers.length}</span>
          </Link>
          <Link className="dashboard-nav-item" to="/dashboard/marks">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2ZM8 17H6v-2h2v2Zm0-4H6v-2h2v2Zm0-4H6V7h2v2Zm10 8h-8v-2h8v2Zm0-4h-8v-2h8v2Zm0-4h-8V7h8v2Z" /></svg>
            Marks
            <span className="dashboard-nav-count">{marks.length}</span>
          </Link>
        </nav>

        <div className="dashboard-sidebar-bottom">
          <div className="dashboard-help-card">
            <span className="dashboard-help-icon" aria-hidden="true">?</span>
            <strong>Need a hand?</strong>
            <p>Manage your student records from one place.</p>
          </div>
          <button
            className="dashboard-logout"
            type="button"
            onClick={() => navigate("/")}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17v-2h4v-6h-4V7l-5 5 5 5Zm9-14H5a2 2 0 0 0-2 2v4h2V5h14v14H5v-4H3v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2Z" /></svg>
            Sign out
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="dashboard-breadcrumb">
            <span>Workspace</span><span aria-hidden="true">/</span><strong>Overview</strong>
          </div>
          <div className="dashboard-admin">
            <div className="dashboard-admin-copy">
              <strong>Administrator</strong>
              <span>College admin</span>
            </div>
            <span className="dashboard-admin-avatar" aria-label="Administrator">A</span>
          </div>
        </header>

        <main className="dashboard-content" id="overview">
          <section className="dashboard-heading">
            <div>
              <p className="dashboard-eyebrow">OVERVIEW</p>
              <h1>Good morning, Admin <span aria-hidden="true">✦</span></h1>
              <p>Here&apos;s what&apos;s happening across your student community.</p>
            </div>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button
                type="button"
                className="dashboard-cancel-button"
                style={{ minHeight: "38px", fontWeight: 600 }}
                disabled={isRefreshing}
                onClick={() => fetchDashboardData({ showSpinner: true })}
              >
                {isRefreshing ? "Refreshing..." : "↻ Refresh"}
              </button>
              <Link className="dashboard-primary-button" to="/dashboard/students/enroll">
                <span aria-hidden="true">+</span> Add student
              </Link>
              <a className="dashboard-primary-button" href="#student-records" style={{ background: "#0f766e" }}>
                All students ({students.length})
              </a>
              <Link className="dashboard-primary-button" to="/dashboard/teachers" style={{ background: "#4a68e4" }}>
                View teachers ({teachers.length})
              </Link>
              <Link className="dashboard-primary-button" to="/dashboard/teachers/enroll" style={{ background: "#2563eb" }}>
                <span aria-hidden="true">+</span> Enroll teacher
              </Link>
            </div>
          </section>

          {(loadError || teachersError) && (
            <div
              role="alert"
              style={{
                marginBottom: "16px",
                padding: "12px 16px",
                borderRadius: "8px",
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#b91c1c",
                fontSize: "13px",
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
                flexWrap: "wrap",
              }}
            >
              <span>{loadError || teachersError} (Auto-retrying every 3s...)</span>
              <button
                type="button"
                className="dashboard-cancel-button"
                style={{ minHeight: "32px" }}
                onClick={() => fetchDashboardData({ showSpinner: true })}
              >
                Retry Now
              </button>
            </div>
          )}

          <section className="dashboard-metrics" aria-label="Student overview">
            <article className="dashboard-metric-card">
              <div className="dashboard-metric-top">
                <span>Total students</span>
                <span className="dashboard-metric-icon metric-blue" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="M16 11a4 4 0 1 0-3.99-4A4 4 0 0 0 16 11ZM8 11a3.5 3.5 0 1 0-.01-7A3.5 3.5 0 0 0 8 11Zm0 2c-2.67 0-8 1.34-8 4v3h11v-3c0-1.11.59-2.05 1.56-2.79A14.3 14.3 0 0 0 8 13Zm8 0c-.34 0-.72.02-1.12.06A4.9 4.9 0 0 1 17 17v3h7v-3c0-2.66-5.33-4-8-4Z" /></svg>
                </span>
              </div>
              <strong>{students.length}</strong>
              <small>Student records in your portal</small>
            </article>
            <article className="dashboard-metric-card">
              <div className="dashboard-metric-top">
                <span>Courses represented</span>
                <span className="dashboard-metric-icon metric-purple" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="M12 3 1 8.5 12 14l9-4.5V16h2V8.5L12 3Zm-7 9.5V17l7 4 7-4v-4.5l-7 3.5-7-3.5Z" /></svg>
                </span>
              </div>
              <strong>{representedCourses.length}</strong>
              <small>With enrolled students</small>
            </article>
            <article className="dashboard-metric-card">
              <div className="dashboard-metric-top">
                <span>New this month</span>
                <span className="dashboard-metric-icon metric-green" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Zm0 16H5V9h14v11Zm-7-9h5v5h-5v-5Z" /></svg>
                </span>
              </div>
              <strong>{thisMonthCount}</strong>
              <small>
                Added in {dashboardDate.toLocaleString("en", { month: "long" })}
              </small>
            </article>
            <article className="dashboard-metric-card">
              <div className="dashboard-metric-top">
                <span>Average marks</span>
                <span className="dashboard-metric-icon metric-purple" aria-hidden="true">%</span>
              </div>
              <strong>{averageMark === null ? "—" : `${averageMark.toFixed(1)}%`}</strong>
              <small>{marks.length} assessment {marks.length === 1 ? "result" : "results"} recorded</small>
            </article>
          </section>

          <section className="dashboard-panel dashboard-records" id="student-records" aria-label="All enrolled students" style={{ marginBottom: "18px" }}>
            {actionBanner && (
              <div
                role={actionBanner.isError ? "alert" : "status"}
                style={{
                  margin: "16px 20px 0",
                  padding: "11px 15px",
                  borderRadius: "8px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                  fontSize: "13px",
                  fontWeight: 600,
                  background: actionBanner.isError ? "#fef2f2" : "#ecfdf5",
                  border: `1px solid ${actionBanner.isError ? "#fecaca" : "#a7f3d0"}`,
                  color: actionBanner.isError ? "#b91c1c" : "#065f46",
                }}
              >
                <span>{actionBanner.text}</span>
                <button
                  type="button"
                  onClick={() => setActionBanner(null)}
                  style={{ background: "transparent", border: "none", cursor: "pointer", color: "inherit", fontWeight: 700 }}
                  aria-label="Dismiss notification"
                >
                  ✕
                </button>
              </div>
            )}
            <div className="dashboard-panel-heading" style={{ flexWrap: "wrap", gap: "14px" }}>
              <div>
                <h2>All enrolled students ({students.length})</h2>
                <p>Complete directory of all enrolled students across departments, courses, and semesters.</p>
              </div>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
                <label className="dashboard-search">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 14h-.79l-.28-.27A6.5 6.5 0 1 0 14 15.5l.27.28v.79l5 4.99L20.49 20l-4.99-5Zm-5 0A4.5 4.5 0 1 1 10.5 5a4.5 4.5 0 0 1 0 9Z" /></svg>
                  <input
                    type="search"
                    placeholder="Search name, ID, email, phone..."
                    aria-label="Search enrolled students"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </label>
                <select
                  className="teacher-dept-filter"
                  value={departmentFilter}
                  onChange={(event) => setDepartmentFilter(event.target.value)}
                  aria-label="Filter students by department"
                >
                  <option value="">All Departments</option>
                  {availableDepartments.map((dept) => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
                <select
                  className="teacher-dept-filter"
                  value={courseFilter}
                  onChange={(event) => setCourseFilter(event.target.value)}
                  aria-label="Filter students by course"
                >
                  <option value="">All Courses</option>
                  {availableCourses.map((course) => (
                    <option key={course} value={course}>{course}</option>
                  ))}
                </select>
                <select
                  className="teacher-dept-filter"
                  value={semesterFilter}
                  onChange={(event) => setSemesterFilter(event.target.value)}
                  aria-label="Filter students by semester"
                >
                  <option value="">All Semesters</option>
                  {availableSemesters.map((sem) => (
                    <option key={sem} value={String(sem)}>Semester {sem}</option>
                  ))}
                </select>
                {hasActiveFilters && (
                  <button
                    type="button"
                    className="dashboard-cancel-button"
                    style={{ minHeight: "36px" }}
                    onClick={() => {
                      setSearch("");
                      setDepartmentFilter("");
                      setCourseFilter("");
                      setSemesterFilter("");
                    }}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </div>

            <div className="dashboard-table-wrap">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Student / Roll ID</th>
                    <th>Department &amp; Course</th>
                    <th>Semester</th>
                    <th>Contact</th>
                    <th>Date Enrolled</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loadError ? (
                    <tr><td className="dashboard-empty dashboard-error" colSpan="7" role="alert">{loadError}</td></tr>
                  ) : isLoading ? (
                    <tr><td className="dashboard-empty" colSpan="7">Loading enrolled students...</td></tr>
                  ) : filteredStudents.length === 0 ? (
                    <tr><td className="dashboard-empty" colSpan="7">
                      {hasActiveFilters
                        ? "No enrolled students match your current search or filter."
                        : "No enrolled students yet. Add a student to get started."}
                    </td></tr>
                  ) : filteredStudents.map((student) => {
                    const displayName = student.name || `${student.firstName || ""} ${student.lastName || ""}`.trim() || "Student";
                    const initial = displayName.charAt(0).toUpperCase() || "S";
                    const enrolledId = student.studentId || student.rollNo || "—";
                    return (
                      <tr key={student._id || enrolledId}>
                        <td>
                          <div className="teacher-name-cell">
                            <div className="teacher-avatar-circle">
                              {student.profilePhoto ? (
                                <img
                                  src={student.profilePhoto}
                                  alt={displayName}
                                  className="teacher-avatar-img"
                                  onError={(e) => { e.currentTarget.style.display = "none"; }}
                                />
                              ) : initial}
                            </div>
                            <div className="teacher-name-text">
                              <strong>{displayName}</strong>
                              <small>{student.city ? `${student.city}${student.state ? `, ${student.state}` : ""}` : (student.gender || "Enrolled student")}</small>
                            </div>
                          </div>
                        </td>
                        <td className="dashboard-roll-number">{enrolledId}</td>
                        <td>
                          <div style={{ display: "flex", flexDirection: "column", gap: "4px", alignItems: "flex-start" }}>
                            {student.department && (
                              <span className="teacher-badge teacher-badge-dept">{student.department}</span>
                            )}
                            <span className="dashboard-course-badge">{student.course || "—"}</span>
                          </div>
                        </td>
                        <td>
                          <span className="teacher-badge teacher-badge-designation">
                            {student.semester ? `Semester ${student.semester}` : "—"}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontSize: "12px", lineHeight: 1.4 }}>
                            <div>{student.emailAddress || "—"}</div>
                            <div style={{ color: "#64748b" }}>{student.mobileNumber || "—"}</div>
                          </div>
                        </td>
                        <td>{formatDisplayDate(student.admissionDate || student.createdAt)}</td>
                        <td>
                          <div className="teacher-actions-cell">
                            <button
                              type="button"
                              className="teacher-btn-view-profile"
                              onClick={() => setSelectedStudent(student)}
                              title="View student profile"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              className="teacher-btn-view-profile"
                              style={{ color: "#0f766e", borderColor: "#99f6e4", background: "#f0fdfa" }}
                              onClick={() => openEditStudent(student)}
                              title="Edit student information"
                            >
                              Edit
                            </button>
                            {deleteConfirmId === student._id ? (
                              <div style={{ display: "flex", gap: "4px" }}>
                                <button
                                  type="button"
                                  disabled={deletingId === student._id}
                                  onClick={() => handleDeleteStudent(student)}
                                  style={{ background: "#dc2626", color: "#fff", border: "none", borderRadius: "5px", padding: "5px 8px", fontSize: "11px", fontWeight: 600, cursor: "pointer" }}
                                >
                                  {deletingId === student._id ? "..." : "Confirm"}
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingId === student._id}
                                  onClick={() => setDeleteConfirmId(null)}
                                  style={{ background: "#e2e8f0", color: "#334155", border: "none", borderRadius: "5px", padding: "5px 8px", fontSize: "11px", fontWeight: 600, cursor: "pointer" }}
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                className="teacher-btn-delete"
                                onClick={() => setDeleteConfirmId(student._id)}
                                title="Delete student"
                                aria-label={`Delete ${displayName}`}
                              >
                                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12ZM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4Z" /></svg>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="dashboard-table-footer">
              Showing {filteredStudents.length} of {students.length} enrolled {students.length === 1 ? "student" : "students"}
            </div>
          </section>

          <section className="dashboard-insights">
            <section className="dashboard-panel dashboard-recent-marks" aria-labelledby="recent-marks-title" style={{ marginBottom: 0 }}>
              <div className="dashboard-panel-heading">
                <div>
                  <h2 id="recent-marks-title">Recent student marks</h2>
                  <p>Latest assessment results across your students.</p>
                </div>
                <Link className="dashboard-view-marks" to="/dashboard/marks">
                  View all marks <span aria-hidden="true">→</span>
                </Link>
              </div>
              {marksError ? (
                <p className="dashboard-empty dashboard-error" role="alert">{marksError}</p>
              ) : marks.length === 0 ? (
                <p className="dashboard-empty">
                  No marks recorded yet. <Link to="/dashboard/marks">Add student marks</Link> to see results here.
                </p>
              ) : (
                <div className="dashboard-table-wrap">
                  <table className="dashboard-table dashboard-mark-table">
                    <thead><tr><th>Student</th><th>Course</th><th>Assessment</th><th>Score</th><th>Result</th></tr></thead>
                    <tbody>
                      {marks.slice(0, 5).map((mark) => (
                        <tr key={mark._id}>
                          <td>
                            <span className="dashboard-student-cell">
                              <span className="dashboard-student-avatar">{mark.student?.name?.trim().charAt(0).toUpperCase() || "S"}</span>
                              <strong>{mark.student?.name || "Student record unavailable"}</strong>
                            </span>
                          </td>
                          <td><span className="dashboard-course-badge">{mark.student?.course || "—"}</span></td>
                          <td>{mark.assessment}</td>
                          <td><strong className="dashboard-mark-score">{Number(mark.score).toFixed(2).replace(/\.00$/, "")}<span> / 100</span></strong></td>
                          <td><span className={`marks-result-badge ${mark.score >= 40 ? "marks-result-pass" : "marks-result-fail"}`}>{mark.score >= 40 ? "Pass" : "Needs improvement"}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <article className="dashboard-panel dashboard-courses">
              <div className="dashboard-panel-heading">
                <div>
                  <h2>Course distribution</h2>
                  <p>Enrollment by course</p>
                </div>
              </div>
              <div className="dashboard-course-list">
                {courseCounts.map((course, index) => (
                  <div className="dashboard-course-row" key={course.name}>
                    <div className="dashboard-course-meta">
                      <span>{course.name}</span><strong>{course.count}</strong>
                    </div>
                    <div className="dashboard-progress-track">
                      <span
                        className={`dashboard-progress-fill course-color-${index % 7}`}
                        style={{ width: `${(course.count / maxCourseCount) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="dashboard-course-summary">
                <span className="dashboard-summary-dot" aria-hidden="true" />
                <span>{students.length} students across {representedCourses.length} {representedCourses.length === 1 ? "course" : "courses"}</span>
              </div>
            </article>
          </section>
          <footer className="dashboard-footer">Campus Student Portal <span>·</span> Admin workspace</footer>
        </main>
      </div>

      {selectedStudent && (
        <div
          className="teacher-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-student-name"
          onClick={() => setSelectedStudent(null)}
        >
          <div className="teacher-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="teacher-modal-header">
              <h3>Enrolled Student Profile</h3>
              <button
                type="button"
                className="teacher-modal-close-btn"
                onClick={() => setSelectedStudent(null)}
                aria-label="Close student profile modal"
              >
                ✕
              </button>
            </div>

            <div className="teacher-modal-body">
              <div className="teacher-modal-hero">
                {selectedStudent.profilePhoto ? (
                  <img
                    src={selectedStudent.profilePhoto}
                    alt={selectedStudent.name || "Student"}
                    className="teacher-modal-avatar"
                  />
                ) : (
                  <div className="teacher-avatar-circle" style={{ width: 72, height: 72, fontSize: 26 }}>
                    {(selectedStudent.firstName?.[0] || selectedStudent.name?.[0] || "S").toUpperCase()}
                  </div>
                )}
                <div className="teacher-modal-hero-info">
                  <h2 id="modal-student-name">
                    {selectedStudent.name || `${selectedStudent.firstName || ""} ${selectedStudent.lastName || ""}`.trim()}
                  </h2>
                  <p>
                    <strong>{selectedStudent.course || "—"}</strong>
                    {selectedStudent.department && (
                      <>
                        <span>·</span>
                        <span>{selectedStudent.department}</span>
                      </>
                    )}
                  </p>
                  <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <span className="teacher-badge teacher-badge-dept">
                      ID: {selectedStudent.studentId || selectedStudent.rollNo || "—"}
                    </span>
                    {selectedStudent.semester && (
                      <span className="teacher-badge teacher-badge-course">
                        Semester {selectedStudent.semester}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="teacher-modal-section-title">Academic &amp; Personal Details</h4>
                <div className="teacher-modal-info-grid">
                  <div className="teacher-modal-item">
                    <small>Department</small>
                    <strong>{selectedStudent.department || "—"}</strong>
                  </div>
                  <div className="teacher-modal-item">
                    <small>Course</small>
                    <strong>{selectedStudent.course || "—"}</strong>
                  </div>
                  <div className="teacher-modal-item">
                    <small>Semester</small>
                    <strong>{selectedStudent.semester ? `Semester ${selectedStudent.semester}` : "—"}</strong>
                  </div>
                  <div className="teacher-modal-item">
                    <small>Admission Date</small>
                    <strong>{formatDisplayDate(selectedStudent.admissionDate || selectedStudent.createdAt)}</strong>
                  </div>
                  <div className="teacher-modal-item">
                    <small>Date of Birth</small>
                    <strong>{formatDisplayDate(selectedStudent.dateOfBirth)}</strong>
                  </div>
                  <div className="teacher-modal-item">
                    <small>Gender / Blood Group</small>
                    <strong>
                      {[selectedStudent.gender, selectedStudent.bloodGroup].filter(Boolean).join(" · ") || "—"}
                    </strong>
                  </div>
                  <div className="teacher-modal-item">
                    <small>Previous Qualification</small>
                    <strong>
                      {selectedStudent.previousQualification
                        ? `${selectedStudent.previousQualification}${selectedStudent.previousPercentage != null ? ` (${selectedStudent.previousPercentage}%)` : ""}`
                        : "—"}
                    </strong>
                  </div>
                  <div className="teacher-modal-item">
                    <small>Previous School / College</small>
                    <strong>{selectedStudent.previousSchoolCollege || "—"}</strong>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="teacher-modal-section-title">Contact &amp; Guardian Information</h4>
                <div className="teacher-modal-info-grid">
                  <div className="teacher-modal-item">
                    <small>Email Address</small>
                    <strong>{selectedStudent.emailAddress || "—"}</strong>
                  </div>
                  <div className="teacher-modal-item">
                    <small>Mobile Number</small>
                    <strong>
                      {selectedStudent.mobileNumber || "—"}
                      {selectedStudent.alternateMobile ? ` / ${selectedStudent.alternateMobile}` : ""}
                    </strong>
                  </div>
                  <div className="teacher-modal-item">
                    <small>Father&apos;s Name</small>
                    <strong>{selectedStudent.fatherName || "—"}</strong>
                  </div>
                  <div className="teacher-modal-item">
                    <small>Mother&apos;s Name</small>
                    <strong>{selectedStudent.motherName || "—"}</strong>
                  </div>
                  <div className="teacher-modal-item">
                    <small>Guardian Contact</small>
                    <strong>{selectedStudent.guardianMobile || selectedStudent.guardianEmail || "—"}</strong>
                  </div>
                  <div className="teacher-modal-item">
                    <small>Guardian Occupation</small>
                    <strong>{selectedStudent.occupation || "—"}</strong>
                  </div>
                  <div className="teacher-modal-item teacher-modal-item-full">
                    <small>Residential Address</small>
                    <strong>
                      {[selectedStudent.address, selectedStudent.city, selectedStudent.state, selectedStudent.pincode]
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="teacher-modal-footer" style={{ gap: "10px" }}>
              <button
                type="button"
                className="dashboard-primary-button"
                style={{ minHeight: "36px", background: "#0f766e" }}
                onClick={() => openEditStudent(selectedStudent)}
              >
                Edit Student
              </button>
              <button
                type="button"
                className="dashboard-cancel-button"
                style={{ minHeight: "36px" }}
                onClick={() => setSelectedStudent(null)}
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {editingStudent && (
        <div
          className="teacher-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-edit-student-title"
          onClick={() => !isSavingEdit && setEditingStudent(null)}
        >
          <div
            className="teacher-modal-card"
            style={{ maxWidth: "760px" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="teacher-modal-header">
              <h3 id="modal-edit-student-title">
                Edit Student · {editingStudent.studentId || editingStudent.rollNo}
              </h3>
              <button
                type="button"
                className="teacher-modal-close-btn"
                onClick={() => !isSavingEdit && setEditingStudent(null)}
                aria-label="Close edit student modal"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveStudentEdit}>
              <div className="teacher-modal-body">
                <div>
                  <h4 className="teacher-modal-section-title">Personal Information</h4>
                  <div className="enrollment-grid">
                    <div className="enrollment-field">
                      <label htmlFor="edit-firstName">First Name</label>
                      <input
                        id="edit-firstName"
                        type="text"
                        value={editForm.firstName}
                        onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-lastName">Last Name</label>
                      <input
                        id="edit-lastName"
                        type="text"
                        value={editForm.lastName}
                        onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-dob">Date of Birth</label>
                      <input
                        id="edit-dob"
                        type="date"
                        value={editForm.dateOfBirth}
                        onChange={(e) => setEditForm({ ...editForm, dateOfBirth: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-gender">Gender</label>
                      <select
                        id="edit-gender"
                        value={editForm.gender}
                        onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}
                      >
                        <option value="">Select gender</option>
                        {genderOptions.map((g) => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </select>
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-bloodGroup">Blood Group</label>
                      <select
                        id="edit-bloodGroup"
                        value={editForm.bloodGroup}
                        onChange={(e) => setEditForm({ ...editForm, bloodGroup: e.target.value })}
                      >
                        <option value="">Not specified</option>
                        {bloodGroupOptions.map((bg) => (
                          <option key={bg} value={bg}>{bg}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="teacher-modal-section-title">Academic Details</h4>
                  <div className="enrollment-grid">
                    <div className="enrollment-field">
                      <label htmlFor="edit-departmentId">Department</label>
                      {departmentsCatalog.length > 0 ? (
                        <select
                          id="edit-departmentId"
                          value={editForm.departmentId}
                          onChange={(e) => {
                            const newDeptId = e.target.value;
                            const deptObj = departmentsCatalog.find((d) => String(d._id) === newDeptId);
                            setEditForm({
                              ...editForm,
                              departmentId: newDeptId,
                              department: deptObj?.name || "",
                              courseId: "",
                              course: "",
                            });
                          }}
                        >
                          <option value="">Select department</option>
                          {departmentsCatalog.map((d) => (
                            <option key={d._id} value={d._id}>{d.name}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id="edit-departmentId"
                          type="text"
                          value={editForm.department}
                          onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                        />
                      )}
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-courseId">Course</label>
                      {coursesCatalog.length > 0 ? (
                        <select
                          id="edit-courseId"
                          value={editForm.courseId}
                          onChange={(e) => {
                            const newCourseId = e.target.value;
                            const courseObj = coursesCatalog.find((c) => String(c._id) === newCourseId);
                            const deptId = courseObj?.department?._id || courseObj?.department || editForm.departmentId;
                            const deptName = courseObj?.department?.name || editForm.department;
                            setEditForm({
                              ...editForm,
                              departmentId: deptId ? String(deptId) : editForm.departmentId,
                              department: deptName,
                              courseId: newCourseId,
                              course: courseObj?.name || "",
                            });
                          }}
                        >
                          <option value="">Select course</option>
                          {editFilteredCourses.map((c) => (
                            <option key={c._id} value={c._id}>
                              {c.name}{c.department?.name ? ` — ${c.department.name}` : ""}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id="edit-courseId"
                          type="text"
                          value={editForm.course}
                          onChange={(e) => setEditForm({ ...editForm, course: e.target.value })}
                        />
                      )}
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-semester">Semester</label>
                      <select
                        id="edit-semester"
                        value={editForm.semester}
                        onChange={(e) => setEditForm({ ...editForm, semester: e.target.value })}
                      >
                        <option value="">Not assigned</option>
                        {Array.from({ length: selectedEditCourse?.totalSemesters || 8 }, (_, idx) => idx + 1).map((sem) => (
                          <option key={sem} value={String(sem)}>Semester {sem}</option>
                        ))}
                      </select>
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-admissionDate">Admission Date</label>
                      <input
                        id="edit-admissionDate"
                        type="date"
                        value={editForm.admissionDate}
                        onChange={(e) => setEditForm({ ...editForm, admissionDate: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-prevQual">Previous Qualification</label>
                      <select
                        id="edit-prevQual"
                        value={editForm.previousQualification}
                        onChange={(e) => setEditForm({ ...editForm, previousQualification: e.target.value })}
                      >
                        <option value="">Select qualification</option>
                        {qualificationOptions.map((q) => (
                          <option key={q} value={q}>{q}</option>
                        ))}
                      </select>
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-prevSchool">Previous School / College</label>
                      <input
                        id="edit-prevSchool"
                        type="text"
                        value={editForm.previousSchoolCollege}
                        onChange={(e) => setEditForm({ ...editForm, previousSchoolCollege: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-prevPct">Previous Percentage</label>
                      <input
                        id="edit-prevPct"
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        value={editForm.previousPercentage}
                        onChange={(e) => setEditForm({ ...editForm, previousPercentage: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="teacher-modal-section-title">Contact &amp; Address</h4>
                  <div className="enrollment-grid">
                    <div className="enrollment-field">
                      <label htmlFor="edit-email">Email Address</label>
                      <input
                        id="edit-email"
                        type="email"
                        value={editForm.emailAddress}
                        onChange={(e) => setEditForm({ ...editForm, emailAddress: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-mobile">Mobile Number</label>
                      <input
                        id="edit-mobile"
                        type="tel"
                        value={editForm.mobileNumber}
                        onChange={(e) => setEditForm({ ...editForm, mobileNumber: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-altMobile">Alternate Mobile</label>
                      <input
                        id="edit-altMobile"
                        type="tel"
                        value={editForm.alternateMobile}
                        onChange={(e) => setEditForm({ ...editForm, alternateMobile: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-city">City</label>
                      <input
                        id="edit-city"
                        type="text"
                        value={editForm.city}
                        onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-state">State</label>
                      <input
                        id="edit-state"
                        type="text"
                        value={editForm.state}
                        onChange={(e) => setEditForm({ ...editForm, state: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-pincode">Pincode</label>
                      <input
                        id="edit-pincode"
                        type="text"
                        maxLength="10"
                        value={editForm.pincode}
                        onChange={(e) => setEditForm({ ...editForm, pincode: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field enrollment-field-wide">
                      <label htmlFor="edit-address">Address</label>
                      <textarea
                        id="edit-address"
                        rows="2"
                        value={editForm.address}
                        onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="teacher-modal-section-title">Guardian Information</h4>
                  <div className="enrollment-grid">
                    <div className="enrollment-field">
                      <label htmlFor="edit-father">Father&apos;s Name</label>
                      <input
                        id="edit-father"
                        type="text"
                        value={editForm.fatherName}
                        onChange={(e) => setEditForm({ ...editForm, fatherName: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-mother">Mother&apos;s Name</label>
                      <input
                        id="edit-mother"
                        type="text"
                        value={editForm.motherName}
                        onChange={(e) => setEditForm({ ...editForm, motherName: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-guardianMobile">Guardian Mobile</label>
                      <input
                        id="edit-guardianMobile"
                        type="tel"
                        value={editForm.guardianMobile}
                        onChange={(e) => setEditForm({ ...editForm, guardianMobile: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-guardianEmail">Guardian Email</label>
                      <input
                        id="edit-guardianEmail"
                        type="email"
                        value={editForm.guardianEmail}
                        onChange={(e) => setEditForm({ ...editForm, guardianEmail: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-occupation">Occupation</label>
                      <input
                        id="edit-occupation"
                        type="text"
                        value={editForm.occupation}
                        onChange={(e) => setEditForm({ ...editForm, occupation: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {editError && (
                  <p className="dashboard-error" role="alert" style={{ margin: 0, fontSize: "13px", fontWeight: 600 }}>
                    {editError}
                  </p>
                )}
              </div>

              <div className="teacher-modal-footer" style={{ gap: "10px" }}>
                <button
                  type="button"
                  className="dashboard-cancel-button"
                  style={{ minHeight: "38px" }}
                  disabled={isSavingEdit}
                  onClick={() => setEditingStudent(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="dashboard-primary-button"
                  style={{ minHeight: "38px" }}
                  disabled={isSavingEdit}
                >
                  {isSavingEdit ? "Saving Changes..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
