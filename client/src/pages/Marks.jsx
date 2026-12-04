import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

async function readApiResponse(response) {
  const body = await response.text();
  let data;

  try {
    data = body ? JSON.parse(body) : {};
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(data.message || `The request failed (${response.status}).`);
  }

  return data;
}

function getConnectionError(error) {
  if (error instanceof TypeError) {
    return "Cannot connect to the backend. Start the server and make sure MongoDB is running.";
  }
  return error.message || "The request failed.";
}

const emptyForm = {
  departmentId: "",
  courseId: "",
  studentId: "",
  assessment: "",
  score: "",
};

function Marks() {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [marks, setMarks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");
  const [isAddingMark, setIsAddingMark] = useState(false);
  const [isSavingMark, setIsSavingMark] = useState(false);
  const [deletingMarkId, setDeletingMarkId] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const addMarkPanelRef = useRef(null);
  const departmentSelectRef = useRef(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/students").then(readApiResponse),
      fetch("/api/marks").then(readApiResponse),
      fetch("/api/catalog/departments").then(readApiResponse),
      fetch("/api/catalog/courses").then(readApiResponse),
    ])
      .then(([studentRecords, markRecords, departmentRecords, courseRecords]) => {
        setStudents(studentRecords);
        setMarks(markRecords);
        setDepartments(departmentRecords);
        setCourses(courseRecords);
      })
      .catch((error) => setLoadError(getConnectionError(error)))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    if (!isAddingMark) return undefined;

    const frame = requestAnimationFrame(() => {
      addMarkPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      departmentSelectRef.current?.focus({ preventScroll: true });
    });

    return () => cancelAnimationFrame(frame);
  }, [isAddingMark]);

  const averageScore = marks.length
    ? marks.reduce((total, mark) => total + mark.score, 0) / marks.length
    : null;
  const passCount = marks.filter((mark) => mark.score >= 40).length;
  const selectedDepartment = departments.find(
    (department) => department._id === form.departmentId,
  );
  const departmentCourses = courses.filter(
    (course) => course.department?._id === form.departmentId,
  );
  const selectedCourse = departmentCourses.find((course) => course._id === form.courseId);
  const selectedCourseNameIsUnique = selectedCourse
    ? courses.filter(
        (course) =>
          course.name.toLocaleLowerCase() === selectedCourse.name.toLocaleLowerCase(),
      ).length === 1
    : false;
  const courseStudents = selectedCourse
    ? students.filter((student) => {
        if (student.courseId) return student.courseId === selectedCourse._id;
        return (
          student.course === selectedCourse.name &&
          (student.department
            ? student.department === selectedDepartment?.name
            : selectedCourseNameIsUnique)
        );
      })
    : [];
  const filteredMarks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return marks.filter((mark) =>
      !query ||
      [
        mark.student?.name,
        mark.student?.studentId,
        mark.student?.rollNo,
        mark.student?.course,
        mark.assessment,
      ].some((value) => value?.toLowerCase().includes(query)),
    );
  }, [marks, search]);

  const openAddMark = () => {
    setForm(emptyForm);
    setFormError("");
    setIsAddingMark(true);
  };

  const handleDepartmentChange = (event) => {
    setForm({
      ...emptyForm,
      departmentId: event.target.value,
    });
    setFormError("");
  };

  const handleCourseChange = (event) => {
    setForm({
      ...emptyForm,
      departmentId: form.departmentId,
      courseId: event.target.value,
    });
    setFormError("");
  };

  const handleSaveMark = async (event) => {
    event.preventDefault();
    setIsSavingMark(true);
    setFormError("");

    try {
      const response = await fetch("/api/marks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: form.studentId,
          assessment: form.assessment,
          score: Number(form.score),
        }),
      });
      const savedMark = await readApiResponse(response);
      setMarks((current) => [
        savedMark,
        ...current.filter(
          (mark) =>
            !(
              mark.student?._id === savedMark.student?._id &&
              mark.assessment.toLocaleLowerCase() === savedMark.assessment.toLocaleLowerCase()
            ),
        ),
      ]);
      setForm(emptyForm);
      setIsAddingMark(false);
    } catch (error) {
      setFormError(getConnectionError(error));
    } finally {
      setIsSavingMark(false);
    }
  };

  const handleDeleteMark = async (mark) => {
    if (!window.confirm(`Delete the ${mark.assessment} mark for ${mark.student.name}?`)) {
      return;
    }

    setDeletingMarkId(mark._id);
    setLoadError("");
    try {
      const response = await fetch(`/api/marks/${mark._id}`, { method: "DELETE" });
      await readApiResponse(response);
      setMarks((current) => current.filter((item) => item._id !== mark._id));
    } catch (error) {
      setLoadError(getConnectionError(error));
    } finally {
      setDeletingMarkId("");
    }
  };

  return (
    <div className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <Link className="dashboard-brand" to="/dashboard" aria-label="LJ College Admin home">
          <span className="dashboard-brand-mark">
            <img src="/lj-logo.jpg" alt="LJ College logo" />
          </span>
          <span><strong>LJ College</strong><small>ADMIN PORTAL</small></span>
        </Link>
        <p className="dashboard-nav-label">WORKSPACE</p>
        <nav className="dashboard-nav" aria-label="Main navigation">
          <Link className="dashboard-nav-item" to="/dashboard">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13h6V4H4v9Zm0 7h6v-4H4v4Zm10 0h6v-9h-6v9Zm0-16v4h6V4h-6Z" /></svg>
            Overview
          </Link>
          <Link className="dashboard-nav-item" to="/dashboard#student-records">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 11a4 4 0 1 0-3.99-4A4 4 0 0 0 16 11ZM8 11a3.5 3.5 0 1 0-.01-7A3.5 3.5 0 0 0 8 11Zm0 2c-2.67 0-8 1.34-8 4v3h11v-3c0-1.11.59-2.05 1.56-2.79A14.3 14.3 0 0 0 8 13Zm8 0c-.34 0-.72.02-1.12.06A4.9 4.9 0 0 1 17 17v3h7v-3c0-2.66-5.33-4-8-4Z" /></svg>
            Students
            <span className="dashboard-nav-count">{students.length}</span>
          </Link>
          <Link className="dashboard-nav-item" to="/dashboard/teachers">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" /></svg>
            Teachers
          </Link>
          <Link className="dashboard-nav-item is-active" to="/dashboard/marks" aria-current="page">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2ZM8 17H6v-2h2v2Zm0-4H6v-2h2v2Zm0-4H6V7h2v2Zm10 8h-8v-2h8v2Zm0-4h-8v-2h8v2Zm0-4h-8V7h8v2Z" /></svg>
            Marks
          </Link>
        </nav>
        <div className="dashboard-sidebar-bottom">
          <div className="dashboard-help-card">
            <span className="dashboard-help-icon" aria-hidden="true">?</span>
            <strong>Need a hand?</strong>
            <p>Add and review assessment marks for your students.</p>
          </div>
          <button className="dashboard-logout" type="button" onClick={() => navigate("/")}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17v-2h4v-6h-4V7l-5 5 5 5Zm9-14H5a2 2 0 0 0-2 2v4h2V5h14v14H5v-4H3v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2Z" /></svg>
            Sign out
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="dashboard-breadcrumb"><span>Workspace</span><span aria-hidden="true">/</span><strong>Marks</strong></div>
          <div className="dashboard-admin">
            <div className="dashboard-admin-copy"><strong>Administrator</strong><span>College admin</span></div>
            <span className="dashboard-admin-avatar" aria-label="Administrator">A</span>
          </div>
        </header>

        <main className="dashboard-content marks-content">
          <section className="dashboard-heading">
            <div>
              <p className="dashboard-eyebrow">ACADEMIC MANAGEMENT</p>
              <h1>Student marks</h1>
              <p>Record assessment results and keep track of student progress.</p>
            </div>
            <button className="dashboard-primary-button" type="button" onClick={openAddMark}>
              <span aria-hidden="true">+</span> Add marks
            </button>
          </section>

          <section className="dashboard-metrics marks-metrics" aria-label="Marks overview">
            <article className="dashboard-metric-card">
              <div className="dashboard-metric-top"><span>Marks recorded</span><span className="dashboard-metric-icon metric-blue" aria-hidden="true">▤</span></div>
              <strong>{marks.length}</strong><small>Assessment results on file</small>
            </article>
            <article className="dashboard-metric-card">
              <div className="dashboard-metric-top"><span>Class average</span><span className="dashboard-metric-icon metric-purple" aria-hidden="true">％</span></div>
              <strong>{averageScore === null ? "—" : <>{averageScore.toFixed(1)}<small className="marks-metric-unit"> / 100</small></>}</strong><small>Across all recorded results</small>
            </article>
            <article className="dashboard-metric-card">
              <div className="dashboard-metric-top"><span>Passing results</span><span className="dashboard-metric-icon metric-green" aria-hidden="true">✓</span></div>
              <strong>{passCount}</strong><small>Score of 40 or higher</small>
            </article>
          </section>

          {isAddingMark && (
            <section className="dashboard-panel marks-form-panel" aria-labelledby="marks-form-title" ref={addMarkPanelRef}>
              <div className="dashboard-panel-heading">
                <div><h2 id="marks-form-title">Add student marks</h2><p>Marks are out of 100; 40 is the passing score.</p></div>
                <button className="marks-close-button" type="button" aria-label="Close form" onClick={() => setIsAddingMark(false)}>×</button>
              </div>
              <form className="marks-entry-form" onSubmit={handleSaveMark}>
                  <div className="marks-field">
                    <label htmlFor="mark-department">Department</label>
                    <select
                      id="mark-department"
                      ref={departmentSelectRef}
                      value={form.departmentId}
                      onChange={handleDepartmentChange}
                      required
                      disabled={isLoading || departments.length === 0}
                    >
                      <option value="" disabled>
                        {isLoading ? "Loading departments..." : departments.length ? "Select a department" : "No departments available"}
                      </option>
                      {departments.map((department) => (
                        <option key={department._id} value={department._id}>{department.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="marks-field">
                    <label htmlFor="mark-course">Course</label>
                    <select
                      id="mark-course"
                      value={form.courseId}
                      onChange={handleCourseChange}
                      required
                      disabled={!form.departmentId || departmentCourses.length === 0}
                    >
                      <option value="" disabled>
                        {!form.departmentId ? "Select a department first" : departmentCourses.length ? "Select a course" : "No courses available"}
                      </option>
                      {departmentCourses.map((course) => (
                        <option key={course._id} value={course._id}>{course.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="marks-field">
                    <label htmlFor="mark-student">Student</label>
                    <select id="mark-student" value={form.studentId} onChange={(event) => setForm({ ...form, studentId: event.target.value })} required disabled={!form.courseId || courseStudents.length === 0}>
                      <option value="" disabled>
                        {!form.courseId ? "Select a course first" : courseStudents.length ? "Select a student" : "No students in this course"}
                      </option>
                      {courseStudents.map((student) => (
                        <option key={student._id} value={student._id}>
                          {student.name} · {student.studentId || student.rollNo} · {student.course}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="marks-field">
                    <label htmlFor="mark-assessment">Assessment</label>
                    <input id="mark-assessment" value={form.assessment} maxLength="120" onChange={(event) => setForm({ ...form, assessment: event.target.value })} placeholder="e.g. Mathematics Midterm" required />
                  </div>
                  <div className="marks-field marks-score-field">
                    <label htmlFor="mark-score">Score</label>
                    <div><input id="mark-score" type="number" min="0" max="100" step="0.01" value={form.score} onChange={(event) => setForm({ ...form, score: event.target.value })} placeholder="0–100" required /><span>/ 100</span></div>
                  </div>
                  {students.length === 0 && !isLoading && (
                    <p className="marks-form-hint">
                      No students are available yet. <Link to="/dashboard#student-records">Add a student</Link> before saving marks.
                    </p>
                  )}
                  {form.courseId && courseStudents.length === 0 && students.length > 0 && (
                    <p className="marks-form-hint">No students are enrolled in this course yet.</p>
                  )}
                  {formError && <p className="dashboard-error marks-form-error" role="alert">{formError}</p>}
                  <div className="marks-form-actions">
                    <button className="dashboard-primary-button" type="submit" disabled={isSavingMark || courseStudents.length === 0}>{isSavingMark ? "Saving..." : "Save marks"}</button>
                    <button className="dashboard-cancel-button" type="button" disabled={isSavingMark} onClick={() => { setIsAddingMark(false); setFormError(""); }}>Cancel</button>
                  </div>
                  <p className="marks-form-hint">Saving the same assessment for a student updates their existing score.</p>
              </form>
            </section>
          )}

          <section className="dashboard-panel marks-list-panel">
            <div className="dashboard-panel-heading">
              <div><h2>Assessment results</h2><p>Latest marks recorded for your students.</p></div>
              <label className="dashboard-search">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 14h-.79l-.28-.27A6.5 6.5 0 1 0 14 15.5l.27.28v.79l5 4.99L20.49 20l-4.99-5Zm-5 0A4.5 4.5 0 1 1 10.5 5a4.5 4.5 0 0 1 0 9Z" /></svg>
                <input type="search" aria-label="Search marks" placeholder="Search students or assessments..." value={search} onChange={(event) => setSearch(event.target.value)} />
              </label>
            </div>
            {loadError && <p className="marks-alert dashboard-error" role="alert">{loadError}</p>}
            <div className="dashboard-table-wrap">
              <table className="dashboard-table marks-table">
                <thead><tr><th>Student</th><th>Course</th><th>Assessment</th><th>Score</th><th>Result</th><th>Date recorded</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
                <tbody>
                  {isLoading ? (
                    <tr><td className="dashboard-empty" colSpan="7">Loading marks...</td></tr>
                  ) : filteredMarks.length === 0 ? (
                    <tr><td className="dashboard-empty" colSpan="7">{marks.length === 0 ? "No marks recorded yet. Add marks to see student results here." : "No results match your search."}</td></tr>
                  ) : filteredMarks.map((mark) => (
                    <tr key={mark._id}>
                      <td><span className="dashboard-student-cell"><span className="dashboard-student-avatar">{mark.student?.name?.trim().charAt(0).toUpperCase() || "S"}</span><strong>{mark.student?.name || "Student record unavailable"}</strong></span></td>
                      <td><span className="dashboard-course-badge">{mark.student?.course || "—"}</span></td>
                      <td className="marks-assessment-name">{mark.assessment}</td>
                      <td><strong className="marks-score-value">{Number(mark.score).toFixed(2).replace(/\.00$/, "")}<span> / 100</span></strong></td>
                      <td><span className={`marks-result-badge ${mark.score >= 40 ? "marks-result-pass" : "marks-result-fail"}`}>{mark.score >= 40 ? "Pass" : "Needs improvement"}</span></td>
                      <td>{mark.updatedAt ? new Date(mark.updatedAt).toLocaleDateString() : "—"}</td>
                      <td><button className="marks-delete-button" type="button" aria-label={`Delete ${mark.assessment} mark for ${mark.student?.name || "student"}`} disabled={deletingMarkId === mark._id} onClick={() => handleDeleteMark(mark)}>{deletingMarkId === mark._id ? "..." : "Delete"}</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="dashboard-table-footer">Showing {filteredMarks.length} of {marks.length} results</div>
          </section>
          <footer className="dashboard-footer">Campus Student Portal <span>·</span> Admin workspace</footer>
        </main>
      </div>
    </div>
  );
}

export default Marks;
