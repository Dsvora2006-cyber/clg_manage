import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { studentRequest } from "../studentApi";

const currentDate = new Date();
const todayDateString = currentDate.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });

function getGradeInfo(score) {
  if (score >= 90) return { grade: "A+", label: "Outstanding", badgeClass: "sp-badge-grade-aplus", gpa: 4.0 };
  if (score >= 80) return { grade: "A", label: "Excellent", badgeClass: "sp-badge-grade-a", gpa: 3.7 };
  if (score >= 70) return { grade: "B+", label: "Very Good", badgeClass: "sp-badge-grade-b", gpa: 3.3 };
  if (score >= 60) return { grade: "B", label: "Good", badgeClass: "sp-badge-grade-b", gpa: 3.0 };
  if (score >= 50) return { grade: "C", label: "Average", badgeClass: "sp-badge-grade-c", gpa: 2.5 };
  if (score >= 40) return { grade: "P", label: "Pass", badgeClass: "sp-badge-grade-c", gpa: 2.0 };
  return { grade: "F", label: "Needs Improvement", badgeClass: "sp-badge-grade-f", gpa: 0.0 };
}

function formatDate(dateValue) {
  if (!dateValue) return "—";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

function formatSemester(sem, studentSem) {
  if (!sem) {
    if (studentSem) {
      const s = String(studentSem).trim();
      return /^semester/i.test(s) ? s : `Semester ${s}`;
    }
    return "Semester 1";
  }
  const str = String(sem).trim();
  if (/^all\s*semesters$/i.test(str)) {
    if (studentSem) {
      const s = String(studentSem).trim();
      return /^semester/i.test(s) ? s : `Semester ${s}`;
    }
    return "Semester 1";
  }
  if (/^semester/i.test(str)) return str;
  return `Semester ${str}`;
}

function getInitials(name) {
  if (!name) return "ST";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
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
      <span className="sp-barcode-num">{value || "STUDENT-ID"}</span>
    </div>
  );
}

function StudentDashboard() {
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  const [marks, setMarks] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("marks");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedResult, setSelectedResult] = useState(null);

  // Attendance state
  const [attendanceData, setAttendanceData] = useState({
    totalSessions: 0,
    presentSessions: 0,
    absentSessions: 0,
    attendancePercentage: 0,
    subjectBreakdown: [],
    history: [],
  });
  const [attendanceFilter, setAttendanceFilter] = useState("all");
  const [attendanceSubjectFilter, setAttendanceSubjectFilter] = useState("all");
  const [isRefreshingAttendance, setIsRefreshingAttendance] = useState(false);

  // Live Timetable & Notices state
  const [studentTimetable, setStudentTimetable] = useState([]);
  const [studentNotices, setStudentNotices] = useState([]);
  const [timetableSemesterFilter, setTimetableSemesterFilter] = useState("my"); // "my" | "All Semesters" | "Semester 1" ...
  const [isRefreshingSchedule, setIsRefreshingSchedule] = useState(false);
  const [noticeCategoryFilter, setNoticeCategoryFilter] = useState("all");

  // Search & filter for Marks Tab
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("date-desc");

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setSelectedResult(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const fetchStudentSchedule = useCallback(async (customSem = null) => {
    if (!student) return;
    setIsRefreshingSchedule(true);
    try {
      const activeSem = customSem !== null
        ? customSem
        : (timetableSemesterFilter === "my"
            ? (student.semester ? `Semester ${student.semester}` : "")
            : timetableSemesterFilter);
      const semQuery = encodeURIComponent(activeSem === "All Semesters" ? "" : activeSem);
      const deptQuery = encodeURIComponent(student.department || "");
      const courseQuery = encodeURIComponent(student.course || "");

      const [ttRes, noticeRes] = await Promise.all([
        fetch(`/api/timetable?department=${deptQuery}&course=${courseQuery}&semester=${semQuery}`).then((r) => r.json()).catch(() => []),
        fetch(`/api/notices?department=${deptQuery}&course=${courseQuery}&semester=${semQuery}`).then((r) => r.json()).catch(() => []),
      ]);
      if (Array.isArray(ttRes)) setStudentTimetable(ttRes);
      if (Array.isArray(noticeRes)) setStudentNotices(noticeRes);
    } catch (e) {
      console.error("Could not refresh student schedule:", e);
    } finally {
      setIsRefreshingSchedule(false);
    }
  }, [student, timetableSemesterFilter]);

  const handleSemesterFilterChange = (newSem) => {
    setTimetableSemesterFilter(newSem);
    const targetSem = newSem === "my"
      ? (student?.semester ? `Semester ${student.semester}` : "")
      : newSem;
    fetchStudentSchedule(targetSem);
  };

  const fetchStudentAttendance = useCallback(async () => {
    setIsRefreshingAttendance(true);
    try {
      const attRecords = await studentRequest("/api/student-auth/attendance");
      if (attRecords) {
        setAttendanceData(attRecords);
      }
    } catch {
      // Keep last loaded attendance
    } finally {
      setIsRefreshingAttendance(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "schedule" && student) {
      fetchStudentSchedule();
    }
  }, [activeTab, fetchStudentSchedule, student]);

  useEffect(() => {
    let active = true;
    if (activeTab === "attendance" && student) {
      studentRequest("/api/student-auth/attendance")
        .then((attRecords) => {
          if (active && attRecords) {
            setAttendanceData(attRecords);
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [activeTab, student]);

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      try {
        let record = null;
        try {
          const res = await studentRequest("/api/student-auth/me");
          record = res?.student;
          if (record) {
            localStorage.setItem("student_session", JSON.stringify(record));
          }
        } catch (authErr) {
          const saved = localStorage.getItem("student_session");
          if (saved) {
            try {
              record = JSON.parse(saved);
            } catch {}
          }
          if (!record) {
            if (authErr?.status === 401) {
              navigate("/login", { replace: true, state: { role: "student" } });
              return;
            }
            throw authErr;
          }
        }

        if (!record) {
          navigate("/login", { replace: true, state: { role: "student" } });
          return;
        }

        const semQuery = encodeURIComponent(record.semester ? `Semester ${record.semester}` : "");
        const deptQuery = encodeURIComponent(record.department || "");
        const courseQuery = encodeURIComponent(record.course || "");

        const [markRecords, attRecords, ttRecords, noticeRecords] = await Promise.all([
          studentRequest("/api/student-auth/marks").catch(() => []),
          studentRequest("/api/student-auth/attendance").catch(() => null),
          fetch(`/api/timetable?department=${deptQuery}&course=${courseQuery}&semester=${semQuery}`).then((r) => r.json()).catch(() => []),
          fetch(`/api/notices?department=${deptQuery}&course=${courseQuery}&semester=${semQuery}`).then((r) => r.json()).catch(() => []),
        ]);
        if (active) {
          setStudent(record);
          setMarks(Array.isArray(markRecords) ? markRecords : []);
          if (attRecords) {
            setAttendanceData(attRecords);
          }
          setStudentTimetable(Array.isArray(ttRecords) ? ttRecords : []);
          setStudentNotices(Array.isArray(noticeRecords) ? noticeRecords : []);
        }
      } catch (requestError) {
        if (requestError?.status === 401) {
          navigate("/login", { replace: true, state: { role: "student" } });
        } else if (active) {
          setError(requestError?.message || "Unable to load your student dashboard.");
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }
    loadDashboard();

    return () => {
      active = false;
    };
  }, [navigate]);

  const handleLogout = async () => {
    try {
      await studentRequest("/api/student-auth/logout", { method: "POST" });
    } catch {
      // Continue navigation even if network fails
    } finally {
      navigate("/login", { replace: true, state: { role: "student" } });
    }
  };

  const attendanceSubjectsList = useMemo(() => {
    const list = attendanceData.subjectBreakdown || attendanceData.subjectAttendance || [];
    if (!Array.isArray(list)) return [];
    return Array.from(new Set(list.map((item) => item.subject).filter(Boolean)));
  }, [attendanceData.subjectBreakdown, attendanceData.subjectAttendance]);

  // Filtered attendance history
  const filteredAttendanceHistory = useMemo(() => {
    if (!attendanceData.history || !Array.isArray(attendanceData.history)) return [];
    return attendanceData.history.filter((s) => {
      if (attendanceSubjectFilter !== "all" && s.subject !== attendanceSubjectFilter) {
        return false;
      }
      if (attendanceFilter === "present") return s.status === "Present";
      if (attendanceFilter === "absent") return s.status === "Absent";
      return true;
    });
  }, [attendanceData.history, attendanceFilter, attendanceSubjectFilter]);

  // Aggregated subject attendance (one row per subject, incremented across sessions)
  const filteredSubjectAttendance = useMemo(() => {
    const list = attendanceData.subjectBreakdown || attendanceData.subjectAttendance || [];
    if (!Array.isArray(list)) return [];
    return list.filter((s) => {
      if (attendanceSubjectFilter !== "all" && s.subject !== attendanceSubjectFilter) {
        return false;
      }
      if (attendanceFilter === "present") return s.present > 0;
      if (attendanceFilter === "absent") return s.absent > 0;
      return true;
    });
  }, [attendanceData.subjectBreakdown, attendanceData.subjectAttendance, attendanceFilter, attendanceSubjectFilter]);

  // Filtered marks for marks tab
  const filteredMarks = useMemo(() => {
    let result = [...marks];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((m) => m.assessment?.toLowerCase().includes(q));
    }

    result.sort((a, b) => {
      if (sortBy === "date-desc") return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      if (sortBy === "date-asc") return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
      if (sortBy === "name-asc") return (a.assessment || "").localeCompare(b.assessment || "");
      if (sortBy === "name-desc") return (b.assessment || "").localeCompare(a.assessment || "");
      return 0;
    });

    return result;
  }, [marks, searchQuery, sortBy]);

  const handleDownloadResult = (mark) => {
    setSelectedResult(mark);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <div className="student-portal-shell">
        <div className="sp-loading-container" style={{ width: "100%" }}>
          <div className="sp-spinner" />
          <p style={{ fontWeight: 600, fontSize: "15px", color: "#334155" }}>Loading your student portal...</p>
          <span style={{ fontSize: "12px", color: "#64748b" }}>Fetching student records, credentials, and marks</span>
        </div>
      </div>
    );
  }

  const studentName = student?.name || "Student";
  const studentRoll = student?.studentId || student?.rollNo || "N/A";
  const studentCourse = student?.course || "General Program";
  const studentDept = student?.department || "Academic Division";
  const initials = getInitials(studentName);
  const photoUrl = student?.profilePhoto ? `/uploads/${student.profilePhoto}` : null;

  return (
    <div className="student-portal-shell">
      {/* Mobile Drawer Overlay */}
      <div
        className={`sp-mobile-overlay ${mobileMenuOpen ? "is-open" : ""}`}
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden="true"
      />

      {/* Sidebar Navigation */}
      <aside className={`sp-sidebar ${mobileMenuOpen ? "is-open" : ""}`}>
        <div className="sp-sidebar-header">
          <a className="sp-brand" href="#marks" onClick={(e) => { e.preventDefault(); setActiveTab("marks"); }}>
            <div className="sp-brand-logo">
              <img src="/lj-logo.jpg" alt="LJ College logo" />
            </div>
            <div className="sp-brand-info">
              <h2>LJ COLLEGE</h2>
              <span>Student Portal</span>
            </div>
          </a>
        </div>

        {/* Sidebar Student Profile Card */}
        <div className="sp-sidebar-profile">
          <div className="sp-sidebar-avatar">
            {photoUrl ? <img src={photoUrl} alt={studentName} /> : <span>{initials}</span>}
          </div>
          <div className="sp-sidebar-user-details">
            <h4 className="sp-sidebar-user-name" title={studentName}>{studentName}</h4>
            <span className="sp-sidebar-user-id">ID: {studentRoll}</span>
            <div>
              <span className="sp-sidebar-user-course">{studentCourse}</span>
            </div>
            {attendanceData.totalSessions > 0 && (
              <div style={{ marginTop: "4px" }}>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "2px 8px",
                    borderRadius: "4px",
                    background: attendanceData.attendancePercentage >= 75 ? "#dcfce7" : "#fee2e2",
                    color: attendanceData.attendancePercentage >= 75 ? "#15803d" : "#b91c1c",
                    display: "inline-block",
                  }}
                >
                  {attendanceData.attendancePercentage}% Attendance
                </span>
              </div>
            )}
          </div>
        </div>

        <p className="sp-sidebar-nav-label">PORTAL NAVIGATION</p>
        <nav className="sp-nav" aria-label="Portal tabs">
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
            <span>Marks & Grades</span>
            <span className="sp-nav-badge">{marks.length}</span>
          </button>

          <button
            type="button"
            className={`sp-nav-item ${activeTab === "attendance" ? "is-active" : ""}`}
            onClick={() => { setActiveTab("attendance"); setMobileMenuOpen(false); }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 11l3 3L22 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
            <span>Attendance</span>
            {attendanceData.totalSessions > 0 && (
              <span
                className="sp-nav-badge"
                style={{
                  background: attendanceData.attendancePercentage >= 75 ? "#dcfce7" : "#fee2e2",
                  color: attendanceData.attendancePercentage >= 75 ? "#15803d" : "#b91c1c",
                }}
              >
                {attendanceData.attendancePercentage}%
              </span>
            )}
          </button>

          <button
            type="button"
            className={`sp-nav-item ${activeTab === "profile" ? "is-active" : ""}`}
            onClick={() => { setActiveTab("profile"); setMobileMenuOpen(false); }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <span>My Profile</span>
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
            <span>Digital ID Card</span>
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
            {(studentTimetable.length > 0 || studentNotices.length > 0) && (
              <span className="sp-nav-badge">{studentTimetable.length + studentNotices.length}</span>
            )}
          </button>
        </nav>

        {/* Sidebar Footer */}
        <div className="sp-sidebar-footer">
          <div className="sp-status-indicator">
            <span className="sp-status-dot" />
            <span>Academic Term: 2026-27</span>
          </div>

          <button
            type="button"
            className="sp-footer-btn"
            onClick={() => navigate("/student/change-password")}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <span>Change password</span>
          </button>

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

      {/* Main Content Area */}
      <div className="sp-main">
        {/* Mobile Top Header */}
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
            <span style={{ fontSize: "12px", fontWeight: 600, color: "#475569" }}>{studentName}</span>
            <div className="sp-sidebar-avatar" style={{ width: "32px", height: "32px", fontSize: "12px" }}>
              {photoUrl ? <img src={photoUrl} alt={studentName} /> : initials}
            </div>
          </div>
        </header>

        {/* Desktop Sticky Topbar */}
        <header className="sp-topbar">
          <div className="sp-breadcrumb">
            <span>Student Portal</span>
            <span aria-hidden="true">/</span>
            <strong>
              {activeTab === "marks" && "Marks & Grade Transcript"}
              {activeTab === "attendance" && "Attendance Record & Status"}
              {activeTab === "profile" && "Student Profile"}
              {activeTab === "idcard" && "Official Student ID Card"}
              {activeTab === "schedule" && "Academic Timetable & Notices"}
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

            {(activeTab === "marks" || activeTab === "idcard" || activeTab === "attendance") && (
              <button type="button" className="sp-btn-print" onClick={handlePrint}>
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="6 9 6 2 18 2 18 9" />
                  <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                  <rect x="6" y="14" width="12" height="8" />
                </svg>
                <span>
                  {activeTab === "marks"
                    ? "Print Transcript"
                    : activeTab === "idcard"
                    ? "Print ID Card"
                    : "Print Attendance"}
                </span>
              </button>
            )}

            <button
              type="button"
              className="sp-btn-print"
              onClick={() => navigate("/student/change-password")}
              title="Account settings & security"
            >
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
              <span>Security</span>
            </button>
          </div>
        </header>

        {/* Global Error Banner */}
        {error && (
          <div style={{ margin: "18px 32px 0", padding: "12px 18px", borderRadius: "10px", background: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", fontSize: "13px" }}>
            <strong>Notice:</strong> {error}
          </div>
        )}

        {/* Workspace Content */}
        <main className="sp-content">
          {/* TAB: MARKS & GRADES */}
          {activeTab === "marks" && (
            <div className="sp-panel">
              <div className="sp-panel-header">
                <div>
                  <h2 style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", margin: "0 0 4px" }}>
                    Academic Performance & Marksheet
                  </h2>
                  <p style={{ margin: 0, fontSize: "12.5px", color: "#64748b" }}>
                    Verified evaluation records and grading breakdown for {studentName} ({studentRoll})
                  </p>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                  {attendanceData.totalSessions > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("attendance")}
                      className="sp-badge"
                      style={{
                        cursor: "pointer",
                        background: attendanceData.attendancePercentage >= 75 ? "#ecfdf5" : "#fef2f2",
                        color: attendanceData.attendancePercentage >= 75 ? "#059669" : "#dc2626",
                        border: `1px solid ${attendanceData.attendancePercentage >= 75 ? "#a7f3d0" : "#fecaca"}`,
                      }}
                      title="View complete attendance records"
                    >
                      {attendanceData.attendancePercentage}% Attendance →
                    </button>
                  )}
                  <span className="sp-badge sp-badge-pass">
                    {marks.length} {marks.length === 1 ? "Exam Result Published" : "Exam Results Published"}
                  </span>
                </div>
              </div>

              <div className="sp-panel-body">
                {/* Search & Sort Toolbar */}
                <div className="sp-toolbar">
                  <div className="sp-search-box">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="11" cy="11" r="8" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <input
                      type="search"
                      placeholder="Search exam or test name..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>

                  <div className="sp-filter-group">
                    <select
                      className="sp-select"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                    >
                      <option value="date-desc">Date: Newest First</option>
                      <option value="date-asc">Date: Oldest First</option>
                      <option value="name-asc">Exam Name: A to Z</option>
                      <option value="name-desc">Exam Name: Z to A</option>
                    </select>
                  </div>
                </div>

                {/* Exam List Table */}
                {filteredMarks.length === 0 ? (
                  <div className="sp-empty-state">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                    </svg>
                    <h3>No Examinations Found</h3>
                    <p>{searchQuery ? "No exams match your search query." : "No assessment or examination records have been published yet."}</p>
                  </div>
                ) : (
                  <div className="sp-table-wrap">
                    <table className="sp-table">
                      <thead>
                        <tr>
                          <th style={{ width: "45px" }}>#</th>
                          <th>Exam / Test Name</th>
                          <th>Evaluation Type</th>
                          <th>Date Conducted</th>
                          <th>Status</th>
                          <th style={{ textAlign: "right" }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredMarks.map((mark, index) => (
                          <tr key={mark._id || `${mark.assessment}-${index}`}>
                            <td style={{ color: "#94a3b8", fontWeight: 600 }}>{index + 1}</td>
                            <td>
                              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                                <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "#eff6ff", color: "#2563eb", display: "grid", placeItems: "center", flexShrink: 0 }}>
                                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                    <polyline points="14 2 14 8 20 8" />
                                    <line x1="16" y1="13" x2="8" y2="13" />
                                  </svg>
                                </div>
                                <div>
                                  <strong style={{ color: "#0f172a", fontSize: "14.5px", display: "block" }}>
                                    {mark.assessment}
                                  </strong>
                                  <span style={{ fontSize: "11px", color: "#64748b" }}>Academic Assessment</span>
                                </div>
                              </div>
                            </td>
                            <td style={{ color: "#475569", fontSize: "13px" }}>
                              Semester Evaluation
                            </td>
                            <td style={{ color: "#64748b", fontSize: "13px" }}>
                              {formatDate(mark.createdAt)}
                            </td>
                            <td>
                              <span className="sp-badge sp-badge-pass" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                                <span className="sp-status-dot" style={{ width: "6px", height: "6px" }} />
                                Result Published
                              </span>
                            </td>
                            <td style={{ textAlign: "right" }}>
                              <div className="sp-exam-actions" style={{ justifyContent: "flex-end" }}>
                                <button
                                  type="button"
                                  className="sp-btn-show"
                                  onClick={() => setSelectedResult(mark)}
                                >
                                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                    <circle cx="12" cy="12" r="3" />
                                  </svg>
                                  <span>Show Result</span>
                                </button>

                                <button
                                  type="button"
                                  className="sp-btn-download"
                                  onClick={() => handleDownloadResult(mark)}
                                  title="Download and print result statement"
                                >
                                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                    <polyline points="7 10 12 15 17 10" />
                                    <line x1="12" y1="15" x2="12" y2="3" />
                                  </svg>
                                  <span>Download</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: ATTENDANCE */}
          {activeTab === "attendance" && (
            <div className="sp-panel">
              <div className="sp-panel-header">
                <div className="sp-panel-title">
                  <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "#eff6ff", color: "#2563eb", display: "grid", placeItems: "center" }}>
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                      <line x1="16" y1="2" x2="16" y2="6" />
                      <line x1="8" y1="2" x2="8" y2="6" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                  </div>
                  <div>
                    <h2>Student Attendance</h2>
                    <p>Subject-wise attendance summary for {studentName} ({studentRoll})</p>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "12px", color: "#64748b", background: "#f8fafc", padding: "6px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <span><strong style={{ color: "#0284c7" }}>T</strong> = Total</span>
                    <span style={{ color: "#cbd5e1" }}>•</span>
                    <span><strong style={{ color: "#16a34a" }}>P</strong> = Present</span>
                    <span style={{ color: "#cbd5e1" }}>•</span>
                    <span><strong style={{ color: "#dc2626" }}>A</strong> = Absent</span>
                  </div>
                  <span
                    className="sp-badge"
                    style={{
                      background: "#f1f5f9",
                      color: "#0f172a",
                      border: "1px solid #e2e8f0",
                      fontWeight: 700,
                      fontSize: "13px",
                      padding: "6px 14px",
                    }}
                  >
                    Overall: {attendanceData.attendancePercentage}%
                  </span>
                  <button
                    type="button"
                    onClick={fetchStudentAttendance}
                    disabled={isRefreshingAttendance}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "8px",
                      fontSize: "12.5px",
                      fontWeight: 600,
                      cursor: isRefreshingAttendance ? "not-allowed" : "pointer",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      color: "#334155",
                    }}
                  >
                    {isRefreshingAttendance ? "Refreshing..." : "↻ Refresh"}
                  </button>
                </div>
              </div>

              <div className="sp-panel-body">
                {/* Session Log Header & Filter Buttons */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "10px" }}>
                  <div>
                    <h3 style={{ fontSize: "15px", fontWeight: 700, color: "#1e293b", margin: "0 0 2px" }}>
                      Subject Attendance Overview
                    </h3>
                    <p style={{ margin: 0, fontSize: "12.5px", color: "#64748b" }}>
                      {formatSemester(student?.semester, student?.semester)} · Academic Year 2026-2027
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                    {attendanceSubjectsList.length > 0 && (
                      <select
                        aria-label="Filter by subject"
                        value={attendanceSubjectFilter}
                        onChange={(e) => setAttendanceSubjectFilter(e.target.value)}
                        style={{
                          padding: "6px 12px",
                          borderRadius: "6px",
                          fontSize: "12.5px",
                          fontWeight: 600,
                          border: "1px solid #cbd5e1",
                          background: "#ffffff",
                          color: "#334155",
                        }}
                      >
                        <option value="all">All Subjects ({attendanceSubjectsList.length})</option>
                        {attendanceSubjectsList.map((subj) => (
                          <option key={subj} value={subj}>{subj}</option>
                        ))}
                      </select>
                    )}
                    {[
                      { key: "all", label: "All Status" },
                      { key: "present", label: "Present" },
                      { key: "absent", label: "Absent" },
                    ].map(({ key, label }) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setAttendanceFilter(key)}
                        style={{
                          padding: "6px 14px",
                          borderRadius: "6px",
                          fontSize: "12.5px",
                          fontWeight: 600,
                          cursor: "pointer",
                          border: "1px solid",
                          borderColor: attendanceFilter === key ? "#2563eb" : "#cbd5e1",
                          background: attendanceFilter === key ? "#eff6ff" : "#ffffff",
                          color: attendanceFilter === key ? "#1d4ed8" : "#475569",
                          transition: "all 0.15s ease",
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Subject Attendance Table (Inspired by Mobile Portal) */}
                {filteredSubjectAttendance.length === 0 ? (
                  <div className="sp-empty-state">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                      <line x1="16" y1="2" x2="16" y2="6" />
                      <line x1="8" y1="2" x2="8" y2="6" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                    <h4>No Attendance Records Found</h4>
                    <p>
                      {attendanceData.totalSessions === 0
                        ? "Faculty has not marked attendance for your classes yet."
                        : `No subjects match your ${attendanceFilter} filter.`}
                    </p>
                  </div>
                ) : (
                  <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: "10px" }}>
                    <table className="sp-table" style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px" }}>
                      <thead>
                        <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0" }}>
                          <th style={{ textAlign: "left", padding: "14px 20px", color: "#0f172a", fontWeight: 700, fontSize: "14px" }}>
                            Subject
                          </th>
                          <th style={{ textAlign: "center", padding: "14px 16px", color: "#0284c7", fontWeight: 800, fontSize: "14px", width: "80px" }} title="Total Sessions Conducted">
                            T
                          </th>
                          <th style={{ textAlign: "center", padding: "14px 16px", color: "#16a34a", fontWeight: 800, fontSize: "14px", width: "80px" }} title="Present Sessions Attended">
                            P
                          </th>
                          <th style={{ textAlign: "center", padding: "14px 16px", color: "#dc2626", fontWeight: 800, fontSize: "14px", width: "80px" }} title="Absent Sessions Missed">
                            A
                          </th>
                          <th style={{ textAlign: "center", padding: "14px 16px", color: "#0f172a", fontWeight: 800, fontSize: "14px", width: "85px" }} title="Attendance Percentage">
                            %
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredSubjectAttendance.map((item, idx) => {
                          const pct = item.percentage ?? 0;
                          return (
                            <tr key={item.subject || idx} style={{ borderBottom: "1px solid #f1f5f9" }}>
                              <td style={{ padding: "16px 20px" }}>
                                <div style={{ fontWeight: 600, color: "#0369a1", fontSize: "14.5px", lineHeight: 1.35 }}>
                                  {item.subject}
                                </div>
                                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px", display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                                  <span style={{ fontWeight: 600, color: "#475569" }}>
                                    {formatSemester(item.semester || student?.semester, student?.semester)}
                                  </span>
                                  {item.teacherName && (
                                    <>
                                      <span style={{ color: "#cbd5e1" }}>•</span>
                                      <span>Faculty: {item.teacherName}</span>
                                    </>
                                  )}
                                  {item.date ? (
                                    <>
                                      <span style={{ color: "#cbd5e1" }}>•</span>
                                      <span style={{ color: "#94a3b8" }}>Last updated: {formatDate(item.date)}</span>
                                    </>
                                  ) : (
                                    <>
                                      <span style={{ color: "#cbd5e1" }}>•</span>
                                      <span style={{ color: "#94a3b8", fontStyle: "italic" }}>Attendance not submitted yet</span>
                                    </>
                                  )}
                                </div>
                              </td>
                              <td style={{ textAlign: "center", padding: "16px", fontWeight: 700, fontSize: "15px", color: "#0284c7" }}>
                                {item.total}
                              </td>
                              <td style={{ textAlign: "center", padding: "16px", fontWeight: 700, fontSize: "15px", color: "#16a34a" }}>
                                {item.present}
                              </td>
                              <td style={{ textAlign: "center", padding: "16px", fontWeight: 700, fontSize: "15px", color: "#dc2626" }}>
                                {item.absent}
                              </td>
                              <td style={{ textAlign: "center", padding: "16px", fontWeight: 700, fontSize: "15px", color: "#0f172a" }}>
                                {item.total > 0 ? pct : "—"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr style={{ background: "#f8fafc", borderTop: "2px solid #e2e8f0" }}>
                          <td style={{ padding: "16px 20px" }}>
                            <div style={{ fontWeight: 800, color: "#0f172a", fontSize: "14.5px" }}>
                              Overall Total
                            </div>
                            <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
                              {formatSemester(student?.semester, student?.semester)} · Cumulative Attendance
                            </div>
                          </td>
                          <td style={{ textAlign: "center", padding: "16px", fontWeight: 800, fontSize: "15px", color: "#0284c7" }}>
                            {attendanceData.totalSessions}
                          </td>
                          <td style={{ textAlign: "center", padding: "16px", fontWeight: 800, fontSize: "15px", color: "#16a34a" }}>
                            {attendanceData.presentSessions}
                          </td>
                          <td style={{ textAlign: "center", padding: "16px", fontWeight: 800, fontSize: "15px", color: "#dc2626" }}>
                            {attendanceData.absentSessions}
                          </td>
                          <td style={{ textAlign: "center", padding: "16px", fontWeight: 800, fontSize: "15px", color: "#0f172a" }}>
                            {attendanceData.attendancePercentage}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}

                {filteredAttendanceHistory.length > 0 && (
                  <div style={{ marginTop: "24px" }}>
                    <h3 style={{ fontSize: "15px", fontWeight: 700, color: "#1e293b", margin: "0 0 12px" }}>
                      Lecture-by-Lecture Attendance History
                    </h3>
                    <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: "10px" }}>
                      <table className="sp-table" style={{ width: "100%", borderCollapse: "collapse", fontSize: "13.5px" }}>
                        <thead>
                          <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0" }}>
                            <th style={{ textAlign: "left", padding: "12px 16px", color: "#0f172a", fontWeight: 700 }}>Date</th>
                            <th style={{ textAlign: "left", padding: "12px 16px", color: "#0f172a", fontWeight: 700 }}>Subject</th>
                            <th style={{ textAlign: "left", padding: "12px 16px", color: "#0f172a", fontWeight: 700 }}>Faculty</th>
                            <th style={{ textAlign: "left", padding: "12px 16px", color: "#0f172a", fontWeight: 700 }}>Time Slot</th>
                            <th style={{ textAlign: "center", padding: "12px 16px", color: "#0f172a", fontWeight: 700 }}>Status</th>
                            <th style={{ textAlign: "left", padding: "12px 16px", color: "#0f172a", fontWeight: 700 }}>Remarks</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredAttendanceHistory.map((item, idx) => (
                            <tr key={item.id || `${item.date}-${item.subject}-${idx}`} style={{ borderBottom: "1px solid #f1f5f9" }}>
                              <td style={{ padding: "12px 16px", fontWeight: 600, color: "#334155" }}>
                                {formatDate(item.date)}
                              </td>
                              <td style={{ padding: "12px 16px", fontWeight: 700, color: "#0369a1" }}>
                                {item.subject || "General"}
                              </td>
                              <td style={{ padding: "12px 16px", color: "#475569" }}>
                                {item.teacherName || "Faculty"}
                              </td>
                              <td style={{ padding: "12px 16px", color: "#64748b" }}>
                                {item.timeSlot || "—"}
                              </td>
                              <td style={{ textAlign: "center", padding: "12px 16px" }}>
                                <span
                                  style={{
                                    display: "inline-block",
                                    padding: "3px 10px",
                                    borderRadius: "999px",
                                    fontSize: "12px",
                                    fontWeight: 700,
                                    background: item.status === "Present" ? "#dcfce7" : "#fee2e2",
                                    color: item.status === "Present" ? "#15803d" : "#b91c1c",
                                  }}
                                >
                                  {item.status}
                                </span>
                              </td>
                              <td style={{ padding: "12px 16px", color: "#64748b" }}>
                                {item.remarks || "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: FULL STUDENT PROFILE */}
          {activeTab === "profile" && (
            <div>
              {/* Profile Banner */}
              <div className="sp-profile-banner">
                <div className="sp-profile-avatar-lg">
                  {photoUrl ? <img src={photoUrl} alt={studentName} /> : initials}
                </div>
                <div className="sp-profile-info">
                  <h2>{studentName}</h2>
                  <p>{studentCourse} · Department of {studentDept}</p>
                  <div className="sp-profile-meta-chips">
                    <span className="sp-meta-chip">ID: {studentRoll}</span>
                    <span className="sp-meta-chip">Semester {student?.semester || 1}</span>
                    <span className="sp-meta-chip">Gender: {student?.gender || "Not specified"}</span>
                    {student?.bloodGroup && (
                      <span className="sp-meta-chip" style={{ color: "#b91c1c", background: "#fef2f2" }}>
                        🩸 {student.bloodGroup}
                      </span>
                    )}
                    <span className="sp-meta-chip" style={{ background: "#ecfdf5", color: "#065f46" }}>
                      Active Enrolled
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="sp-btn-print"
                  onClick={() => navigate("/student/change-password")}
                >
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  <span>Change Password</span>
                </button>
              </div>

              {/* Grid of Profile Information Sections */}
              <div className="sp-profile-grid">
                {/* Academic Enrollment Information */}
                <div className="sp-info-card">
                  <div className="sp-info-card-header">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                      <path d="M6 12v5c3 3 9 3 12 0v-5" />
                    </svg>
                    <h3>Academic & Enrollment</h3>
                  </div>
                  <dl className="sp-info-dl">
                    <dt>Student ID / Roll</dt>
                    <dd>{studentRoll}</dd>
                    <dt>Degree Program</dt>
                    <dd>{studentCourse}</dd>
                    <dt>Department</dt>
                    <dd>{studentDept}</dd>
                    <dt>Current Semester</dt>
                    <dd>Semester {student?.semester || 1}</dd>
                    <dt>Admission Date</dt>
                    <dd>{formatDate(student?.admissionDate)}</dd>
                    <dt>Academic Status</dt>
                    <dd><span className="sp-badge sp-badge-pass">Active / Matriculated</span></dd>
                  </dl>
                </div>

                {/* Personal Information */}
                <div className="sp-info-card">
                  <div className="sp-info-card-header">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    <h3>Personal Information</h3>
                  </div>
                  <dl className="sp-info-dl">
                    <dt>Full Name</dt>
                    <dd>{studentName}</dd>
                    <dt>Date of Birth</dt>
                    <dd>{formatDate(student?.dateOfBirth)}</dd>
                    <dt>Gender</dt>
                    <dd>{student?.gender || "Not specified"}</dd>
                    <dt>Blood Group</dt>
                    <dd>{student?.bloodGroup || "Not specified"}</dd>
                    <dt>First / Last Name</dt>
                    <dd>{student?.firstName || "—"} {student?.lastName || ""}</dd>
                  </dl>
                </div>

                {/* Contact Information */}
                <div className="sp-info-card">
                  <div className="sp-info-card-header">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                    <h3>Contact Information</h3>
                  </div>
                  <dl className="sp-info-dl">
                    <dt>Email Address</dt>
                    <dd>{student?.emailAddress || "Not specified"}</dd>
                    <dt>Primary Mobile</dt>
                    <dd>{student?.mobileNumber || "Not specified"}</dd>
                    <dt>Alternate Mobile</dt>
                    <dd>{student?.alternateMobile || "—"}</dd>
                    <dt>Address</dt>
                    <dd>{student?.address || "—"}</dd>
                    <dt>City / State</dt>
                    <dd>{student?.city || "—"}{student?.state ? `, ${student.state}` : ""} {student?.pincode ? `- ${student.pincode}` : ""}</dd>
                  </dl>
                </div>

                {/* Guardian / Parent Information */}
                <div className="sp-info-card">
                  <div className="sp-info-card-header">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                    <h3>Parent & Guardian Details</h3>
                  </div>
                  <dl className="sp-info-dl">
                    <dt>Father&apos;s Name</dt>
                    <dd>{student?.fatherName || "—"}</dd>
                    <dt>Mother&apos;s Name</dt>
                    <dd>{student?.motherName || "—"}</dd>
                    <dt>Guardian Contact</dt>
                    <dd>{student?.guardianMobile || "—"}</dd>
                    <dt>Guardian Email</dt>
                    <dd>{student?.guardianEmail || "—"}</dd>
                    <dt>Occupation</dt>
                    <dd>{student?.occupation || "—"}</dd>
                  </dl>
                </div>

                {/* Previous Education Details */}
                <div className="sp-info-card" style={{ gridColumn: "span 2" }}>
                  <div className="sp-info-card-header">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                    </svg>
                    <h3>Previous Academic Background</h3>
                  </div>
                  <dl className="sp-info-dl" style={{ gridTemplateColumns: "180px 1fr" }}>
                    <dt>Prior Qualification</dt>
                    <dd>{student?.previousQualification || "Not specified"}</dd>
                    <dt>School / College Name</dt>
                    <dd>{student?.previousSchoolCollege || "Not specified"}</dd>
                    <dt>Prior Percentage / Score</dt>
                    <dd>{student?.previousPercentage !== undefined ? `${student.previousPercentage}%` : "—"}</dd>
                  </dl>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: DIGITAL ID CARD */}
          {activeTab === "idcard" && (
            <div className="sp-idcard-container">
              <div style={{ textAlign: "center", marginBottom: "20px" }}>
                <h2 style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", margin: "0 0 6px" }}>
                  Official Digital Student Identity Card
                </h2>
                <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                  Institution-issued digital pass for library access, campus entry, and examinations
                </p>
              </div>

              {/* The Physical-Style ID Card */}
              <div className="sp-idcard-badge" id="student-id-card">
                <div className="sp-idcard-lanyard-slot" />
                <div className="sp-idcard-header">
                  <div className="sp-idcard-logo">
                    <img src="/lj-logo.jpg" alt="LJ College logo" />
                  </div>
                  <h3>LJ INSTITUTE OF TECHNOLOGY</h3>
                  <p>Campus Student Identification Card</p>
                </div>

                <div className="sp-idcard-body">
                  <div className="sp-idcard-photo">
                    {photoUrl ? <img src={photoUrl} alt={studentName} /> : <span>{initials}</span>}
                  </div>

                  <h3 className="sp-idcard-name">{studentName}</h3>
                  <span className="sp-idcard-role">Student · {studentCourse}</span>

                  <div className="sp-idcard-details">
                    <span>Student ID:</span>
                    <strong>{studentRoll}</strong>
                    <span>Department:</span>
                    <strong>{studentDept}</strong>
                    <span>Semester:</span>
                    <strong>Semester {student?.semester || 1}</strong>
                    <span>Blood Group:</span>
                    <strong style={{ color: "#dc2626" }}>{student?.bloodGroup || "—"}</strong>
                    <span>Emergency:</span>
                    <strong>{student?.guardianMobile || student?.mobileNumber || "Campus Security"}</strong>
                    <span>Valid Through:</span>
                    <strong>Academic Year 2026-27</strong>
                  </div>

                  <div className="sp-idcard-footer">
                    <BarcodeDisplay value={studentRoll} />

                    <div className="sp-idcard-signature">
                      <span className="sp-signature-font">A. Sharma</span>
                      <span className="sp-signature-label">Registrar Seal</span>
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ marginTop: "24px", display: "flex", gap: "12px" }}>
                <button type="button" className="sp-hero-btn sp-hero-btn-white" style={{ border: "1px solid #cbd5e1" }} onClick={handlePrint}>
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="6 9 6 2 18 2 18 9" />
                    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                    <rect x="6" y="14" width="12" height="8" />
                  </svg>
                  Print Identity Card
                </button>
              </div>
            </div>
          )}

          {/* TAB 5: ACADEMIC SCHEDULE & NOTICES */}
          {activeTab === "schedule" && (
            <div>
              {/* Weekly Lecture Timetable Panel */}
              <div className="sp-panel" style={{ marginBottom: "24px" }}>
                <div className="sp-panel-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                  <div className="sp-panel-title">
                    <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "#eff6ff", color: "#2563eb", display: "grid", placeItems: "center" }}>
                      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                    </div>
                    <div>
                      <h2>Weekly Lecture Timetable</h2>
                      <p>
                        Regular classroom schedule for {studentCourse}
                        {student?.department ? ` · ${student.department}` : ""}
                        {student?.semester ? ` (${formatSemester(student?.semester, student?.semester)})` : ""}
                      </p>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <span style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Semester View:</span>
                      <select
                        value={timetableSemesterFilter}
                        onChange={(e) => handleSemesterFilterChange(e.target.value)}
                        className="att-select"
                        style={{ fontSize: "12.5px", padding: "5px 10px" }}
                      >
                        <option value="my">My Semester ({student?.semester ? `Semester ${student.semester}` : "Current"})</option>
                        <option value="All Semesters">All Semesters</option>
                        {["Semester 1", "Semester 2", "Semester 3", "Semester 4", "Semester 5", "Semester 6"].map((sem) => (
                          <option key={sem} value={sem}>{sem}</option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => fetchStudentSchedule()}
                      disabled={isRefreshingSchedule}
                      className="dashboard-secondary-button"
                      style={{ fontSize: "12px", padding: "6px 12px", display: "inline-flex", alignItems: "center", gap: "5px" }}
                      title="Fetch latest timetable and notices published by teachers"
                    >
                      <span style={{ display: "inline-block", transform: isRefreshingSchedule ? "rotate(180deg)" : "none", transition: "transform 0.4s ease" }}>
                        🔄
                      </span>
                      {isRefreshingSchedule ? "Refreshing..." : "Refresh"}
                    </button>
                  </div>
                </div>

                <div className="sp-panel-body">
                  {studentTimetable.length === 0 ? (
                    <div className="sp-empty-state">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                      <h4>No Timetable Scheduled Yet</h4>
                      <p>
                        Faculty has not published lecture slots for {student?.department ? `${student.department} · ` : ""}{studentCourse} ({formatSemester(student?.semester, student?.semester)}) yet.
                      </p>
                    </div>
                  ) : (
                    <div className="sp-schedule-grid">
                      {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((dayName) => {
                        const daySlots = studentTimetable.filter((s) => s.day === dayName);
                        if (daySlots.length === 0) return null;
                        return (
                          <div className="sp-schedule-col" key={dayName}>
                            <div className="sp-schedule-day-header">
                              <strong>{dayName}</strong>
                              <span>{daySlots.length} {daySlots.length === 1 ? "Class" : "Classes"}</span>
                            </div>
                            <div className="sp-schedule-items">
                              {daySlots.map((slot, idx) => (
                                <div className="sp-schedule-item" key={slot._id || idx}>
                                  <div className="sp-schedule-time">{slot.time}</div>
                                  <div className="sp-schedule-subj">{slot.subject}</div>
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
                                    <span style={{ fontSize: "11px", color: "#64748b", fontStyle: "italic", marginLeft: "auto" }}>
                                      {slot.instructor || "Faculty"}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Complete Campus Noticeboard */}
              <div className="sp-panel">
                <div className="sp-panel-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                  <div className="sp-panel-title">
                    <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "#fef3c7", color: "#b45309", display: "grid", placeItems: "center" }}>
                      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                      </svg>
                    </div>
                    <div>
                      <h2>Academic Notices & Bulletins</h2>
                      <p>Official circulars and announcements from your faculty</p>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Filter:</span>
                    <select
                      value={noticeCategoryFilter}
                      onChange={(e) => setNoticeCategoryFilter(e.target.value)}
                      className="att-select"
                      style={{ fontSize: "12px", padding: "5px 10px" }}
                    >
                      <option value="all">All Bulletins ({studentNotices.length})</option>
                      <option value="academic">Academic</option>
                      <option value="exam">Examinations</option>
                      <option value="urgent">Urgent</option>
                      <option value="event">Campus Events</option>
                    </select>
                  </div>
                </div>

                <div className="sp-panel-body">
                  {(() => {
                    const filteredNotices = noticeCategoryFilter === "all"
                      ? studentNotices
                      : studentNotices.filter((n) => n.tag === noticeCategoryFilter);
                    if (filteredNotices.length === 0) {
                      return (
                        <div className="sp-empty-state">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                          </svg>
                          <h4>No Notices Published Yet</h4>
                          <p>
                            {noticeCategoryFilter === "all"
                              ? "There are currently no circulars or announcements posted for your cohort."
                              : `No ${noticeCategoryFilter} circulars found.`}
                          </p>
                        </div>
                      );
                    }
                    return (
                      <div className="sp-notice-list">
                        {filteredNotices.map((notice) => (
                          <div className="sp-notice-card" key={notice._id || notice.id} style={{ padding: "18px 20px" }}>
                            <div className="sp-notice-top">
                              <span className={`sp-notice-tag ${notice.tag || "academic"}`}>
                                {notice.tagLabel || "Academic"}
                              </span>
                              <span className="sp-notice-date" style={{ fontWeight: 600 }}>{notice.date}</span>
                            </div>
                            <h3 className="sp-notice-title" style={{ fontSize: "15px", margin: "6px 0 4px", color: "#0f172a" }}>
                              {notice.title}
                            </h3>
                            <p className="sp-notice-desc" style={{ fontSize: "13px", color: "#475569", lineHeight: 1.5, margin: "0 0 8px" }}>
                              {notice.description}
                            </p>
                            <div style={{ fontSize: "11.5px", color: "#64748b" }}>
                              Issued by: <strong>{notice.instructor || "Faculty"}</strong> · Target: <strong>{notice.semester || "All Semesters"}</strong>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Official Exam Result Statement Modal */}
      {selectedResult && (() => {
        const score = Number(selectedResult.score) || 0;
        const grade = getGradeInfo(score);
        const isPass = score >= 40;

        return (
          <div
            className="sp-modal-backdrop"
            onClick={() => setSelectedResult(null)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-exam-title"
          >
            <div
              className="sp-modal-card"
              id="sp-printable-result"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="sp-modal-header">
                <button
                  type="button"
                  className="sp-modal-close-btn"
                  onClick={() => setSelectedResult(null)}
                  aria-label="Close dialog"
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                  <div style={{ width: "32px", height: "32px", borderRadius: "8px", background: "#ffffff", padding: "2px", overflow: "hidden", display: "grid", placeItems: "center" }}>
                    <img src="/lj-logo.jpg" alt="LJ College logo" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                  </div>
                  <span style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#93c5fd" }}>
                    LJ College of Technology & Sciences
                  </span>
                </div>
                <h3 id="modal-exam-title" style={{ margin: 0, fontSize: "19px", fontWeight: 800, color: "#ffffff" }}>
                  Official Assessment Statement
                </h3>
                <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#bfdbfe" }}>
                  Office of the Controller of Examinations · Academic Evaluation Record
                </p>
              </div>

              {/* Modal Body */}
              <div className="sp-modal-body">
                {/* Student Details Strip */}
                <div className="sp-modal-student-strip">
                  <div>
                    <span>Student Name:</span>
                    <strong>{studentName}</strong>
                  </div>
                  <div>
                    <span>Student ID / Roll:</span>
                    <strong>{studentRoll}</strong>
                  </div>
                  <div>
                    <span>Degree / Course:</span>
                    <strong>{studentCourse}</strong>
                  </div>
                  <div>
                    <span>Department:</span>
                    <strong>{studentDept}</strong>
                  </div>
                </div>

                {/* Score Hero Box */}
                <div className="sp-result-score-box">
                  <span style={{ fontSize: "11.5px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#64748b" }}>
                    Examination / Subject
                  </span>
                  <h4 style={{ margin: "4px 0 16px", fontSize: "22px", fontWeight: 800, color: "#0f172a" }}>
                    {selectedResult.assessment}
                  </h4>

                  <div className="sp-result-score-num">
                    {score.toFixed(1).replace(/\.0$/, "")}
                    <small> / 100</small>
                  </div>

                  {/* Visual Progress Meter */}
                  <div className="sp-meter-track" style={{ height: "10px", margin: "14px auto", maxWidth: "320px" }}>
                    <div
                      className={`sp-meter-fill ${score >= 80 ? "high" : score >= 60 ? "mid" : score >= 40 ? "low" : "fail"}`}
                      style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                    />
                  </div>

                  {/* Badges */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "10px", flexWrap: "wrap", marginTop: "14px" }}>
                    <span className={`sp-badge ${grade.badgeClass}`} style={{ fontSize: "13px", padding: "4px 12px" }}>
                      Grade: {grade.grade} ({grade.label})
                    </span>
                    <span className={`sp-badge ${isPass ? "sp-badge-pass" : "sp-badge-fail"}`} style={{ fontSize: "13px", padding: "4px 12px" }}>
                      {isPass ? "Passed" : "Needs Improvement"}
                    </span>
                    <span className="sp-badge" style={{ background: "#f1f5f9", color: "#334155", fontSize: "12px", padding: "4px 10px" }}>
                      GPA Eq: {grade.gpa.toFixed(1)} / 4.0
                    </span>
                  </div>
                </div>

                {/* Evaluation Meta Information */}
                <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "14px 18px", fontSize: "12px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 16px" }}>
                  <div>
                    <span style={{ color: "#64748b" }}>Date Evaluated: </span>
                    <strong style={{ color: "#0f172a" }}>{formatDate(selectedResult.createdAt)}</strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b" }}>Result Status: </span>
                    <strong style={{ color: isPass ? "#059669" : "#dc2626" }}>
                      {isPass ? "Certified Pass" : "Needs Improvement"}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b" }}>Academic Division: </span>
                    <strong style={{ color: "#0f172a" }}>{studentDept}</strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b" }}>Verification: </span>
                    <strong style={{ color: "#2563eb" }}>Digitally Verified</strong>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="sp-modal-footer">
                <button
                  type="button"
                  className="sp-btn-download"
                  onClick={() => window.print()}
                >
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="6 9 6 2 18 2 18 9" />
                    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                    <rect x="6" y="14" width="12" height="8" />
                  </svg>
                  <span>Download / Print Marksheet</span>
                </button>
                <button
                  type="button"
                  className="sp-btn-show"
                  onClick={() => setSelectedResult(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export default StudentDashboard;
