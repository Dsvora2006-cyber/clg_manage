import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";

const states = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
];

const designations = [
  "Professor",
  "Associate Professor",
  "Assistant Professor",
  "Head of Department",
  "Senior Lecturer",
  "Lecturer",
  "Visiting Faculty",
  "Lab Instructor",
];

const qualifications = [
  "Ph.D",
  "Post Doctorate",
  "M.Tech",
  "M.Phil",
  "MCA",
  "M.Sc",
  "B.Tech",
  "Master's Degree",
  "Other",
];

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const genderOptions = ["Female", "Male", "Non-binary", "Prefer not to say"];
const statusOptions = ["Active", "On Leave", "Inactive"];

function toDateInputValue(value) {
  if (!value) return "";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString().slice(0, 10);
}

function buildTeacherEditForm(teacher) {
  const nameParts = String(teacher?.name || "").trim().split(/\s+/).filter(Boolean);
  return {
    firstName: teacher?.firstName || nameParts[0] || "",
    lastName: teacher?.lastName || nameParts.slice(1).join(" ") || "",
    email: teacher?.email || "",
    phone: teacher?.phone || "",
    alternatePhone: teacher?.alternatePhone || "",
    dateOfBirth: toDateInputValue(teacher?.dateOfBirth),
    gender: teacher?.gender || "",
    bloodGroup: teacher?.bloodGroup || "",
    joiningDate: toDateInputValue(teacher?.joiningDate),
    departmentId: teacher?.departmentId ? String(teacher.departmentId) : "",
    department: teacher?.department || "",
    courseId: teacher?.courseId ? String(teacher.courseId) : "",
    course: teacher?.course || "",
    designation: teacher?.designation || "Assistant Professor",
    qualification: teacher?.qualification || "Ph.D",
    experienceYears:
      teacher?.experienceYears !== undefined && teacher?.experienceYears !== null
        ? String(teacher.experienceYears)
        : "0",
    specialization: teacher?.specialization || "",
    status: teacher?.status || "Active",
    address: teacher?.address || "",
    city: teacher?.city || "",
    state: teacher?.state || "",
    pincode: teacher?.pincode || "",
  };
}

const defaultDepartments = [
  { _id: "6b03bb00a10d4c6dd893e25f", name: "Applied Sciences" },
  { _id: "6b03bb00a10d4c6dd893e260", name: "Architecture" },
  { _id: "6aeff4901ecb9d41a8d6072e", name: "Business Administration" },
  { _id: "6b03bb00a10d4c6dd893e261", name: "Business Management" },
  { _id: "6aeff4901ecb9d41a8d60731", name: "Commerce" },
  { _id: "6aeff4901ecb9d41a8d6072b", name: "Computer Applications" },
  { _id: "6aeef2eacedfaedf42c05519", name: "Computer Science & IT" },
  { _id: "6b03bb00a10d4c6dd893e262", name: "Diploma Engineering (LJ Polytechnic)" },
  { _id: "6b03bb00a10d4c6dd893e263", name: "Doctoral Program (Ph.D.)" },
  { _id: "6aeff4901ecb9d41a8d60733", name: "Engineering" },
  { _id: "6b03bb00a10d4c6dd893e264", name: "Event Management" },
  { _id: "6aeff4901ecb9d41a8d60736", name: "Information Technology" },
  { _id: "6b03bb00a10d4c6dd893e265", name: "Integrated Bachelor's Programme (After 10th)" },
  { _id: "6b03bb00a10d4c6dd893e266", name: "Media and Communication" },
  { _id: "6b03bb00a10d4c6dd893e267", name: "Pharmacy" },
  { _id: "6b03bb00a10d4c6dd893e268", name: "Physiotherapy" },
  { _id: "6b03bb00a10d4c6dd893e269", name: "Planning" },
  { _id: "6b03bb00a10d4c6dd893e26a", name: "Sports Management" },
];

const defaultCourses = [
  { _id: "6b03bb00ec61589d4b4e16b0", name: "B.Sc.", department: { _id: "6b03bb00a10d4c6dd893e25f", name: "Applied Sciences" } },
  { _id: "6b03bb00ec61589d4b4e16b1", name: "M.Sc.", department: { _id: "6b03bb00a10d4c6dd893e25f", name: "Applied Sciences" } },
  { _id: "6b03bb00ec61589d4b4e16b2", name: "B.Arch", department: { _id: "6b03bb00a10d4c6dd893e260", name: "Architecture" } },
  { _id: "6b03bb00ec61589d4b4e16b3", name: "BBA", department: { _id: "6b03bb00a10d4c6dd893e261", name: "Business Management" } },
  { _id: "6b03bb00ec61589d4b4e16b4", name: "iMBA", department: { _id: "6b03bb00a10d4c6dd893e261", name: "Business Management" } },
  { _id: "6b03bb00ec61589d4b4e16b5", name: "MBA", department: { _id: "6b03bb00a10d4c6dd893e261", name: "Business Management" } },
  { _id: "6aeff4901ecb9d41a8d6072f", name: "BBA", department: { _id: "6aeff4901ecb9d41a8d6072e", name: "Business Administration" } },
  { _id: "6aeff4901ecb9d41a8d60730", name: "MBA", department: { _id: "6aeff4901ecb9d41a8d6072e", name: "Business Administration" } },
  { _id: "6aeff4901ecb9d41a8d60732", name: "B.Com", department: { _id: "6aeff4901ecb9d41a8d60731", name: "Commerce" } },
  { _id: "6aeff4901ecb9d41a8d6072c", name: "BCA", department: { _id: "6aeff4901ecb9d41a8d6072b", name: "Computer Applications" } },
  { _id: "6aeff4901ecb9d41a8d6072d", name: "MCA", department: { _id: "6aeff4901ecb9d41a8d6072b", name: "Computer Applications" } },
  { _id: "6b03bb00ec61589d4b4e16b6", name: "BSc-IT", department: { _id: "6aeff4901ecb9d41a8d6072b", name: "Computer Applications" } },
  { _id: "6b03bb00ec61589d4b4e16b7", name: "MSc-IT", department: { _id: "6aeff4901ecb9d41a8d6072b", name: "Computer Applications" } },
  { _id: "6aeef2fdcedfaedf42c0551a", name: "MCA", department: { _id: "6aeef2eacedfaedf42c05519", name: "Computer Science & IT" } },
  { _id: "6b03b8ebec61589d4b4e16af", name: "BCA", department: { _id: "6aeef2eacedfaedf42c05519", name: "Computer Science & IT" } },
  { _id: "6b03b8ebec61589d4b4e16ad", name: "B.Tech CSE", department: { _id: "6aeef2eacedfaedf42c05519", name: "Computer Science & IT" } },
  { _id: "6b03b8ebec61589d4b4e16ae", name: "M.Tech CSE", department: { _id: "6aeef2eacedfaedf42c05519", name: "Computer Science & IT" } },
  { _id: "6b03bb00ec61589d4b4e16b8", name: "Diploma Engineering", department: { _id: "6b03bb00a10d4c6dd893e262", name: "Diploma Engineering (LJ Polytechnic)" } },
  { _id: "6b03bb00ec61589d4b4e16b9", name: "Ph.D.", department: { _id: "6b03bb00a10d4c6dd893e263", name: "Doctoral Program (Ph.D.)" } },
  { _id: "6b03bb00ec61589d4b4e16ba", name: "B.E.", department: { _id: "6aeff4901ecb9d41a8d60733", name: "Engineering" } },
  { _id: "6b03bb00ec61589d4b4e16bb", name: "M.E.", department: { _id: "6aeff4901ecb9d41a8d60733", name: "Engineering" } },
  { _id: "6aeff4901ecb9d41a8d60734", name: "BTECH", department: { _id: "6aeff4901ecb9d41a8d60733", name: "Engineering" } },
  { _id: "6aeff4901ecb9d41a8d60735", name: "MTECH", department: { _id: "6aeff4901ecb9d41a8d60733", name: "Engineering" } },
  { _id: "6b03bb00ec61589d4b4e16bc", name: "BBA (Event Management)", department: { _id: "6b03bb00a10d4c6dd893e264", name: "Event Management" } },
  { _id: "6aeff4901ecb9d41a8d60737", name: "Bscit", department: { _id: "6aeff4901ecb9d41a8d60736", name: "Information Technology" } },
  { _id: "6aeff4901ecb9d41a8d60738", name: "Mscit", department: { _id: "6aeff4901ecb9d41a8d60736", name: "Information Technology" } },
  { _id: "6b03bb00ec61589d4b4e16bd", name: "Integrated Bachelor's Programme (After 10th)", department: { _id: "6b03bb00a10d4c6dd893e265", name: "Integrated Bachelor's Programme (After 10th)" } },
  { _id: "6b03bb00ec61589d4b4e16be", name: "BA (Media & Communication)", department: { _id: "6b03bb00a10d4c6dd893e266", name: "Media and Communication" } },
  { _id: "6b03bb00ec61589d4b4e16bf", name: "MA (Media & Communication)", department: { _id: "6b03bb00a10d4c6dd893e266", name: "Media and Communication" } },
  { _id: "6b03bb00ec61589d4b4e16c0", name: "B.Pharm.", department: { _id: "6b03bb00a10d4c6dd893e267", name: "Pharmacy" } },
  { _id: "6b03bb00ec61589d4b4e16c1", name: "M.Pharm.", department: { _id: "6b03bb00a10d4c6dd893e267", name: "Pharmacy" } },
  { _id: "6b03bb00ec61589d4b4e16c2", name: "BPT", department: { _id: "6b03bb00a10d4c6dd893e268", name: "Physiotherapy" } },
  { _id: "6b03bb00ec61589d4b4e16c3", name: "MPT", department: { _id: "6b03bb00a10d4c6dd893e268", name: "Physiotherapy" } },
  { _id: "6b03bb00ec61589d4b4e16c4", name: "M.Plan", department: { _id: "6b03bb00a10d4c6dd893e269", name: "Planning" } },
  { _id: "6b03bb00ec61589d4b4e16c5", name: "BBA (Sports Management)", department: { _id: "6b03bb00a10d4c6dd893e26a", name: "Sports Management" } },
];

const currentDate = new Date();
const today = [
  currentDate.getFullYear(),
  String(currentDate.getMonth() + 1).padStart(2, "0"),
  String(currentDate.getDate()).padStart(2, "0"),
].join("-");

const initialForm = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  alternatePhone: "",
  dateOfBirth: "",
  gender: "",
  bloodGroup: "",
  joiningDate: today,
  departmentId: "",
  courseId: "",
  designation: "Assistant Professor",
  qualification: "Ph.D",
  experienceYears: "0",
  specialization: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
};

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

function TextField({ name, label, type = "text", form, setForm, required = true, ...props }) {
  return (
    <div className="enrollment-field">
      <label htmlFor={name}>{label}{required ? " *" : ""}</label>
      <input
        id={name}
        name={name}
        type={type}
        value={form[name]}
        onChange={(event) => setForm({ ...form, [name]: event.target.value })}
        required={required}
        {...props}
      />
    </div>
  );
}

function SelectField({ name, label, options, form, setForm, required = true, disabled = false, onChange }) {
  return (
    <div className="enrollment-field">
      <label htmlFor={name}>{label}{required ? " *" : ""}</label>
      <select
        id={name}
        name={name}
        value={form[name]}
        onChange={onChange || ((event) => setForm({ ...form, [name]: event.target.value }))}
        required={required}
        disabled={disabled}
      >
        <option value="">Select {label.toLowerCase()}</option>
        {options.map((option) => (
          <option key={option.value ?? option} value={option.value ?? option}>
            {option.label ?? option}
          </option>
        ))}
      </select>
    </div>
  );
}

function EnrollmentSection({ title, description, children }) {
  return (
    <section className="enrollment-section" aria-label={title}>
      <div className="enrollment-section-heading">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      <div className="enrollment-grid">{children}</div>
    </section>
  );
}

function TeacherEnrollment({ initialView = "enroll" }) {
  const location = useLocation();

  // Determine active view: "enroll" or "list"
  const pathView = location.pathname.endsWith("/enroll")
    ? "enroll"
    : location.pathname.endsWith("/teachers")
    ? "list"
    : initialView;

  const [viewOverride, setViewOverride] = useState(null);
  const activeView = viewOverride ?? pathView;
  const setActiveView = setViewOverride;

  const [form, setForm] = useState(initialForm);
  const [departments, setDepartments] = useState(defaultDepartments);
  const [courses, setCourses] = useState(defaultCourses);
  const [allCourses, setAllCourses] = useState(defaultCourses);
  const [teachers, setTeachers] = useState([]);
  const [isLoadingTeachers, setIsLoadingTeachers] = useState(true);
  const [teachersLoadError, setTeachersLoadError] = useState("");
  const [teacherSearch, setTeacherSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [selectedTeacherModal, setSelectedTeacherModal] = useState(null);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [editForm, setEditForm] = useState(() => buildTeacherEditForm(null));
  const [editError, setEditError] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  const [academicError, setAcademicError] = useState("");
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Load teachers from backend
  const loadTeachers = useCallback(async () => {
    try {
      const data = await fetch("/api/teachers", { cache: "no-store" }).then(readApiResponse);
      setTeachers(Array.isArray(data) ? data : []);
      setTeachersLoadError("");
      setIsLoadingTeachers(false);
      return true;
    } catch (err) {
      setTeachersLoadError(
        err instanceof TypeError
          ? "Cannot connect to the backend. Waiting for server on port 5000 and MongoDB..."
          : err.message || "Could not load teachers.",
      );
      setIsLoadingTeachers(false);
      return false;
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    let retryTimer = null;

    const runLoad = async () => {
      const ok = await loadTeachers();
      if (isMounted && !ok) {
        retryTimer = setTimeout(runLoad, 3000);
      }
    };

    runLoad();

    const handleFocus = () => {
      if (document.visibilityState === "visible") {
        loadTeachers();
      }
    };
    window.addEventListener("focus", handleFocus);
    window.addEventListener("pageshow", handleFocus);

    return () => {
      isMounted = false;
      if (retryTimer) clearTimeout(retryTimer);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("pageshow", handleFocus);
    };
  }, [loadTeachers]);

  // Fetch live departments from catalog
  useEffect(() => {
    let isCurrent = true;
    fetch("/api/catalog/departments")
      .then(readApiResponse)
      .then((records) => {
        if (isCurrent && Array.isArray(records) && records.length > 0) {
          setDepartments(records);
        }
      })
      .catch(() => {
        // Fallback to defaultDepartments is preserved
      });

    fetch("/api/catalog/courses")
      .then(readApiResponse)
      .then((records) => {
        if (isCurrent && Array.isArray(records) && records.length > 0) {
          setAllCourses(records);
        }
      })
      .catch(() => { });

    return () => {
      isCurrent = false;
    };
  }, []);

  // Fetch live courses based on department selection
  useEffect(() => {
    const controller = new AbortController();
    const coursesUrl = form.departmentId
      ? `/api/catalog/courses?departmentId=${encodeURIComponent(form.departmentId)}`
      : "/api/catalog/courses";

    fetch(coursesUrl, { signal: controller.signal })
      .then(readApiResponse)
      .then((records) => {
        if (Array.isArray(records) && records.length > 0) {
          setCourses(records);
        } else if (form.departmentId) {
          // Filter default courses by department
          const filtered = defaultCourses.filter(
            (c) => c.department?._id === form.departmentId,
          );
          setCourses(filtered.length > 0 ? filtered : defaultCourses);
        }
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          // If network failed, filter default courses
          if (form.departmentId) {
            const filtered = defaultCourses.filter(
              (c) => c.department?._id === form.departmentId,
            );
            setCourses(filtered.length > 0 ? filtered : defaultCourses);
          } else {
            setCourses(defaultCourses);
          }
        }
      });

    return () => controller.abort();
  }, [form.departmentId]);

  const handleDepartmentChange = (event) => {
    const newDeptId = event.target.value;
    setForm({
      ...form,
      departmentId: newDeptId,
      courseId: "",
    });
    setAcademicError("");
  };

  const handleCourseChange = (event) => {
    const course = courses.find((item) => item._id === event.target.value);
    setForm({
      ...form,
      departmentId: course?.department?._id || form.departmentId,
      courseId: event.target.value,
    });
    setAcademicError("");
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    setError("");

    if (!file) {
      setProfilePhoto(null);
      setPhotoPreview("");
      return;
    }

    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      event.target.value = "";
      setProfilePhoto(null);
      setPhotoPreview("");
      setError("Choose a JPEG, PNG, or WebP image smaller than 5 MB.");
      return;
    }

    setProfilePhoto(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(reader.result);
    reader.onerror = () => setError("Could not preview the selected profile photo.");
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccessMessage("");
    setIsSaving(true);

    try {
      const requestBody = new FormData(event.currentTarget);
      requestBody.delete("profilePhoto");
      if (profilePhoto) requestBody.append("profilePhoto", profilePhoto);

      // Also ensure department name is appended
      const selectedDept = departments.find((d) => d._id === form.departmentId);
      if (selectedDept) {
        requestBody.append("department", selectedDept.name);
      }
      const selectedCourse = courses.find((c) => c._id === form.courseId);
      if (selectedCourse) {
        requestBody.append("course", selectedCourse.name);
      }

      const response = await fetch("/api/teachers", {
        method: "POST",
        body: requestBody,
      });
      const enrollment = await readApiResponse(response);

      // Refresh teachers list and reset form
      loadTeachers();
      setForm(initialForm);
      setProfilePhoto(null);
      setPhotoPreview("");
      setSuccessMessage(
        `Teacher enrolled successfully. ID: ${enrollment.teacher.employeeId}. Initial password: 123.`,
      );

      // Switch to list view so user immediately sees newly added teacher
      setTimeout(() => {
        setActiveView("list");
      }, 700);
    } catch (requestError) {
      setError(
        requestError instanceof TypeError
          ? "Cannot connect to the backend. Start the server and make sure MongoDB is running."
          : requestError.message || "Unable to enroll the teacher.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const editFilteredCourses = useMemo(() => {
    if (!editForm.departmentId) return allCourses;
    return allCourses.filter(
      (c) => String(c.department?._id || c.department) === String(editForm.departmentId),
    );
  }, [allCourses, editForm.departmentId]);

  const openEditTeacher = (teacher) => {
    setSelectedTeacherModal(null);
    setDeleteConfirmId(null);
    setEditError("");
    const initial = buildTeacherEditForm(teacher);
    if (!initial.departmentId && teacher?.department && departments.length > 0) {
      const matchedDept = departments.find(
        (d) => d.name.toLowerCase() === teacher.department.trim().toLowerCase(),
      );
      if (matchedDept) initial.departmentId = String(matchedDept._id);
    }
    if (!initial.courseId && teacher?.course && allCourses.length > 0) {
      const matchedCourse = allCourses.find(
        (c) =>
          c.name.toLowerCase() === teacher.course.trim().toLowerCase() &&
          (!initial.departmentId || String(c.department?._id || c.department) === initial.departmentId),
      );
      if (matchedCourse) initial.courseId = String(matchedCourse._id);
    }
    setEditForm(initial);
    setEditingTeacher(teacher);
  };

  const handleSaveTeacherEdit = async (event) => {
    event.preventDefault();
    if (!editingTeacher?._id) return;
    setEditError("");
    setIsSavingEdit(true);

    try {
      const response = await fetch(`/api/teachers/${editingTeacher._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      const updated = await readApiResponse(response);
      setTeachers((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
      setEditingTeacher(null);
      setSuccessMessage(
        `Updated ${updated.name || "faculty member"} (${updated.employeeId || updated.teacherId}) successfully.`,
      );
    } catch (requestError) {
      setEditError(
        requestError instanceof TypeError
          ? "Cannot connect to the backend. Start the server and make sure MongoDB is running."
          : requestError.message || "Could not update teacher.",
      );
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteTeacher = async (teacherId) => {
    try {
      await fetch(`/api/teachers/${teacherId}`, { method: "DELETE" }).then(readApiResponse);
      setTeachers((prev) => prev.filter((t) => t._id !== teacherId));
      setDeleteConfirmId(null);
      if (selectedTeacherModal?._id === teacherId) {
        setSelectedTeacherModal(null);
      }
    } catch (err) {
      alert(err.message || "Could not remove teacher.");
    }
  };

  // Filtered teachers list
  const filteredTeachers = teachers.filter((teacher) => {
    const q = teacherSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      [
        teacher.name,
        teacher.firstName,
        teacher.lastName,
        teacher.teacherId,
        teacher.employeeId,
        teacher.department,
        teacher.course,
        teacher.designation,
        teacher.qualification,
        teacher.email,
        teacher.phone,
        teacher.specialization,
      ].some((val) => val && String(val).toLowerCase().includes(q));

    const matchesDept =
      !departmentFilter ||
      teacher.department === departmentFilter ||
      teacher.departmentId === departmentFilter;

    return matchesSearch && matchesDept;
  });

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
          </Link>
          <Link className="dashboard-nav-item is-active" to="/dashboard/teachers" aria-current="page">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" /></svg>
            Teachers
            <span className="dashboard-nav-count">{teachers.length}</span>
          </Link>
          <Link className="dashboard-nav-item" to="/dashboard/marks">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2ZM8 17H6v-2h2v2Zm0-4H6v-2h2v2Zm0-4H6V7h2v2Zm10 8h-8v-2h8v2Zm0-4h-8v-2h8v2Zm0-4h-8V7h8v2Z" /></svg>
            Marks
          </Link>
        </nav>
        <div className="dashboard-sidebar-bottom">
          <div className="dashboard-help-card">
            <span className="dashboard-help-icon" aria-hidden="true">?</span>
            <strong>Need a hand?</strong>
            <p>Enroll faculty and manage teaching records.</p>
          </div>
          <Link className="dashboard-logout enrollment-back-link" to="/dashboard">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2Z" /></svg>
            Back to dashboard
          </Link>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="dashboard-breadcrumb">
            <Link to="/dashboard">Workspace</Link><span aria-hidden="true">/</span>
            <Link to="/dashboard/teachers">Teachers</Link><span aria-hidden="true">/</span>
            <strong>{activeView === "list" ? "Teacher directory" : "Enroll teacher"}</strong>
          </div>
          <div className="dashboard-admin">
            <div className="dashboard-admin-copy"><strong>Administrator</strong><span>College admin</span></div>
            <span className="dashboard-admin-avatar" aria-label="Administrator">A</span>
          </div>
        </header>

        <main className="dashboard-content enrollment-content">
          <section className="dashboard-heading">
            <div>
              <p className="dashboard-eyebrow">FACULTY MANAGEMENT</p>
              <h1>{activeView === "list" ? "Faculty & Teachers Directory" : "Enroll a teacher"}</h1>
              <p>
                {activeView === "list"
                  ? "View, search, and manage all enrolled college faculty members."
                  : "Complete the faculty member's personal, contact, academic, and employment information."}
              </p>
            </div>

            {/* Quick Action Button: View Teachers or Enroll Teacher */}
            <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
              {activeView === "enroll" ? (
                <button
                  type="button"
                  className="dashboard-primary-button"
                  style={{ background: "#4a68e4" }}
                  onClick={() => setActiveView("list")}
                  aria-label="View teacher list"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: 17, height: 17, fill: "currentColor" }}>
                    <path d="M16 11a4 4 0 1 0-3.99-4A4 4 0 0 0 16 11ZM8 11a3.5 3.5 0 1 0-.01-7A3.5 3.5 0 0 0 8 11Zm0 2c-2.67 0-8 1.34-8 4v3h11v-3c0-1.11.59-2.05 1.56-2.79A14.3 14.3 0 0 0 8 13Zm8 0c-.34 0-.72.02-1.12.06A4.9 4.9 0 0 1 17 17v3h7v-3c0-2.66-5.33-4-8-4Z" />
                  </svg>
                  View Teachers ({teachers.length})
                </button>
              ) : (
                <button
                  type="button"
                  className="dashboard-primary-button"
                  style={{ background: "#2563eb" }}
                  onClick={() => setActiveView("enroll")}
                  aria-label="Enroll a new teacher"
                >
                  <span aria-hidden="true">+</span> Enroll Teacher
                </button>
              )}
            </div>
          </section>

          {/* Tab Navigation Pill Bar */}
          <nav className="teacher-view-tabs" aria-label="Teacher view selector">
            <button
              type="button"
              className={`teacher-view-tab ${activeView === "enroll" ? "is-active" : ""}`}
              onClick={() => setActiveView("enroll")}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2Z" /></svg>
              Enroll Teacher
            </button>
            <button
              type="button"
              className={`teacher-view-tab ${activeView === "list" ? "is-active" : ""}`}
              onClick={() => setActiveView("list")}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" /></svg>
              View Teachers
              <span className="teacher-view-tab-count">{teachers.length}</span>
            </button>
          </nav>

          {teachersLoadError && (
            <div
              role="alert"
              style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#b91c1c",
                padding: "12px 16px",
                borderRadius: "8px",
                marginBottom: "16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "10px",
              }}
            >
              <span>{teachersLoadError} (Auto-retrying every 3s...)</span>
              <button
                type="button"
                className="dashboard-cancel-button"
                style={{ minHeight: "32px" }}
                onClick={loadTeachers}
              >
                Retry Now
              </button>
            </div>
          )}

          {/* Success notification banner */}
          {successMessage && (
            <div style={{
              background: "#ecfdf5",
              border: "1px solid #a7f3d0",
              color: "#065f46",
              padding: "12px 16px",
              borderRadius: "8px",
              marginBottom: "16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between"
            }}>
              <span>{successMessage}</span>
              <button
                type="button"
                onClick={() => setSuccessMessage("")}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#065f46", fontWeight: "bold" }}
              >
                ✕
              </button>
            </div>
          )}

          {/* VIEW 1: TEACHER LIST */}
          {activeView === "list" ? (
            <section className="dashboard-panel" aria-label="Teachers directory">
              {/* Quick statistics strip */}
              <div className="teacher-stats-strip" style={{ padding: "16px 20px 0" }}>
                <div className="teacher-stat-card">
                  <span className="teacher-stat-icon" style={{ background: "#eff6ff", color: "#2563eb" }}>
                    <svg viewBox="0 0 24 24"><path d="M16 11a4 4 0 1 0-3.99-4A4 4 0 0 0 16 11ZM8 11a3.5 3.5 0 1 0-.01-7A3.5 3.5 0 0 0 8 11Zm0 2c-2.67 0-8 1.34-8 4v3h11v-3c0-1.11.59-2.05 1.56-2.79A14.3 14.3 0 0 0 8 13Zm8 0c-.34 0-.72.02-1.12.06A4.9 4.9 0 0 1 17 17v3h7v-3c0-2.66-5.33-4-8-4Z" /></svg>
                  </span>
                  <div className="teacher-stat-info">
                    <strong>{teachers.length}</strong>
                    <span>Total Faculty Members</span>
                  </div>
                </div>
                <div className="teacher-stat-card">
                  <span className="teacher-stat-icon" style={{ background: "#ecfdf5", color: "#059669" }}>
                    <svg viewBox="0 0 24 24"><path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17Z" /></svg>
                  </span>
                  <div className="teacher-stat-info">
                    <strong>{teachers.filter((t) => t.status !== "Inactive").length}</strong>
                    <span>Active Status</span>
                  </div>
                </div>
                <div className="teacher-stat-card">
                  <span className="teacher-stat-icon" style={{ background: "#f5f3ff", color: "#7c3aed" }}>
                    <svg viewBox="0 0 24 24"><path d="M12 3 1 8.5 12 14l9-4.5V16h2V8.5L12 3Zm-7 9.5V17l7 4 7-4v-4.5l-7 3.5-7-3.5Z" /></svg>
                  </span>
                  <div className="teacher-stat-info">
                    <strong>{new Set(teachers.map((t) => t.department)).size}</strong>
                    <span>Departments</span>
                  </div>
                </div>
              </div>

              {/* Search & Filter Toolbar */}
              <div className="teacher-list-toolbar">
                <div className="teacher-list-search-wrap">
                  <label className="teacher-search-input">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 14h-.79l-.28-.27A6.5 6.5 0 1 0 14 15.5l.27.28v.79l5 4.99L20.49 20l-4.99-5Zm-5 0A4.5 4.5 0 1 1 10.5 5a4.5 4.5 0 0 1 0 9Z" /></svg>
                    <input
                      type="search"
                      placeholder="Search by name, ID, department, designation, email..."
                      value={teacherSearch}
                      onChange={(e) => setTeacherSearch(e.target.value)}
                      aria-label="Search teachers"
                    />
                  </label>

                  <select
                    className="teacher-dept-filter"
                    value={departmentFilter}
                    onChange={(e) => setDepartmentFilter(e.target.value)}
                    aria-label="Filter by department"
                  >
                    <option value="">All Departments</option>
                    {departments.map((dept) => (
                      <option key={dept._id} value={dept.name}>{dept.name}</option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  className="dashboard-primary-button"
                  onClick={() => setActiveView("enroll")}
                  style={{ height: 38 }}
                >
                  <span aria-hidden="true">+</span> Enroll New Teacher
                </button>
              </div>

              {/* Teachers Data Table */}
              <div className="dashboard-table-wrap">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>Faculty Member</th>
                      <th>Department & Program</th>
                      <th>Designation & Qualification</th>
                      <th>Contact</th>
                      <th>Experience</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoadingTeachers ? (
                      <tr><td className="dashboard-empty" colSpan="7">Loading faculty records...</td></tr>
                    ) : filteredTeachers.length === 0 ? (
                      <tr>
                        <td className="dashboard-empty" colSpan="7">
                          {teacherSearch || departmentFilter ? (
                            <div>
                              <p>No teachers match your search filter.</p>
                              <button
                                type="button"
                                className="dashboard-cancel-button"
                                onClick={() => { setTeacherSearch(""); setDepartmentFilter(""); }}
                                style={{ marginTop: 8 }}
                              >
                                Clear filters
                              </button>
                            </div>
                          ) : (
                            <div>
                              <p>No teachers enrolled yet.</p>
                              <button
                                type="button"
                                className="dashboard-primary-button"
                                onClick={() => setActiveView("enroll")}
                                style={{ marginTop: 8 }}
                              >
                                + Enroll the first teacher
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ) : (
                      filteredTeachers.map((teacher) => {
                        const initials = (teacher.firstName?.[0] || teacher.name?.[0] || "T").toUpperCase();
                        return (
                          <tr key={teacher._id || teacher.teacherId}>
                            <td>
                              <div className="teacher-name-cell">
                                <div className="teacher-avatar-circle">
                                  {teacher.profilePhoto ? (
                                    <img
                                      src={teacher.profilePhoto}
                                      alt={teacher.name}
                                      className="teacher-avatar-img"
                                      onError={(e) => { e.currentTarget.style.display = "none"; }}
                                    />
                                  ) : initials}
                                </div>
                                <div className="teacher-name-text">
                                  <strong>{teacher.name || `${teacher.firstName} ${teacher.lastName}`}</strong>
                                  <small>{teacher.employeeId || teacher.teacherId || "ID Pending"}</small>
                                </div>
                              </div>
                            </td>
                            <td>
                              <div>
                                <span className="teacher-badge teacher-badge-dept">
                                  {teacher.department || "General"}
                                </span>
                                {teacher.course && (
                                  <div style={{ marginTop: 4 }}>
                                    <span className="teacher-badge teacher-badge-course">
                                      {teacher.course}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </td>
                            <td>
                              <div>
                                <strong style={{ fontSize: 12, color: "#1e293b" }}>{teacher.designation}</strong>
                                <div style={{ marginTop: 2, display: "flex", gap: 4 }}>
                                  <span className="teacher-badge teacher-badge-designation">
                                    {teacher.qualification}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td>
                              <div style={{ fontSize: 11 }}>
                                <div>
                                  <a href={`mailto:${teacher.email}`} style={{ color: "#2563eb", textDecoration: "none" }}>
                                    {teacher.email}
                                  </a>
                                </div>
                                <div style={{ color: "#64748b", marginTop: 2 }}>{teacher.phone}</div>
                              </div>
                            </td>
                            <td>
                              <span style={{ fontWeight: 600, color: "#334155" }}>
                                {teacher.experienceYears ? `${teacher.experienceYears} yrs` : "0 yrs"}
                              </span>
                            </td>
                            <td>
                              <span className="teacher-status-active">
                                <span className="teacher-status-dot" />
                                {teacher.status || "Active"}
                              </span>
                            </td>
                            <td>
                              <div className="teacher-actions-cell">
                                <button
                                  type="button"
                                  className="teacher-btn-view-profile"
                                  onClick={() => setSelectedTeacherModal(teacher)}
                                  title="View full profile"
                                >
                                  View
                                </button>
                                <button
                                  type="button"
                                  className="teacher-btn-view-profile"
                                  style={{ color: "#0f766e", borderColor: "#99f6e4", background: "#f0fdfa" }}
                                  onClick={() => openEditTeacher(teacher)}
                                  title="Edit faculty details"
                                >
                                  Edit
                                </button>
                                {deleteConfirmId === teacher._id ? (
                                  <div style={{ display: "flex", gap: 4 }}>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteTeacher(teacher._id)}
                                      style={{ background: "#dc2626", color: "#fff", border: "none", borderRadius: 4, padding: "3px 7px", fontSize: 10, cursor: "pointer" }}
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeleteConfirmId(null)}
                                      style={{ background: "#cbd5e1", border: "none", borderRadius: 4, padding: "3px 7px", fontSize: 10, cursor: "pointer" }}
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    className="teacher-btn-delete"
                                    onClick={() => setDeleteConfirmId(teacher._id)}
                                    title="Delete faculty record"
                                  >
                                    <svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12ZM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4Z" /></svg>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              <div className="dashboard-table-footer">
                Showing {filteredTeachers.length} of {teachers.length} faculty members
              </div>
            </section>
          ) : (
            /* VIEW 2: TEACHER ENROLLMENT FORM */
            <section className="dashboard-panel enrollment-panel" aria-labelledby="teacher-enrollment-title">
              <div className="enrollment-panel-heading">
                <span className="enrollment-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                  </svg>
                </span>
                <div>
                  <h2 id="teacher-enrollment-title">Teacher enrollment application</h2>
                  <p>All fields marked with an asterisk (*) are mandatory for institutional records.</p>
                </div>

                {/* View Teachers Button right in panel header */}
                <button
                  type="button"
                  className="dashboard-primary-button"
                  style={{ marginLeft: "auto", background: "#4a68e4" }}
                  onClick={() => setActiveView("list")}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: 15, height: 15, fill: "currentColor" }}>
                    <path d="M16 11a4 4 0 1 0-3.99-4A4 4 0 0 0 16 11ZM8 11a3.5 3.5 0 1 0-.01-7A3.5 3.5 0 0 0 8 11Zm0 2c-2.67 0-8 1.34-8 4v3h11v-3c0-1.11.59-2.05 1.56-2.79A14.3 14.3 0 0 0 8 13Zm8 0c-.34 0-.72.02-1.12.06A4.9 4.9 0 0 1 17 17v3h7v-3c0-2.66-5.33-4-8-4Z" />
                  </svg>
                  View Teachers ({teachers.length})
                </button>
              </div>

              <form className="enrollment-form" onSubmit={handleSubmit} noValidate>
                <EnrollmentSection
                  title="Personal details"
                  description="Identity, birth, demographic details, and profile photo of the faculty member."
                >
                  <TextField name="firstName" label="First name" form={form} setForm={setForm} />
                  <TextField name="lastName" label="Last name" form={form} setForm={setForm} />
                  <TextField
                    name="dateOfBirth"
                    label="Date of birth"
                    type="date"
                    max={today}
                    form={form}
                    setForm={setForm}
                  />
                  <SelectField
                    name="gender"
                    label="Gender"
                    options={["Female", "Male", "Non-binary", "Prefer not to say"]}
                    form={form}
                    setForm={setForm}
                  />
                  <SelectField
                    name="bloodGroup"
                    label="Blood group"
                    options={bloodGroups}
                    form={form}
                    setForm={setForm}
                    required={false}
                  />

                  <div className="enrollment-field enrollment-photo-field">
                    <label htmlFor="profilePhoto">
                      Profile photo <span>(JPEG, PNG, or WebP, up to 5 MB)</span>
                    </label>
                    <input
                      id="profilePhoto"
                      name="profilePhoto"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoChange}
                    />
                    {photoPreview && (
                      <img
                        src={photoPreview}
                        alt="Profile preview"
                        className="enrollment-photo-preview"
                      />
                    )}
                  </div>
                </EnrollmentSection>

                <EnrollmentSection
                  title="Contact & address"
                  description="Institutional email, direct phone number, and residential address."
                >
                  <TextField
                    name="email"
                    label="Institutional email address"
                    type="email"
                    form={form}
                    setForm={setForm}
                    placeholder="faculty@college.edu"
                  />
                  <TextField
                    name="phone"
                    label="Mobile phone number"
                    type="tel"
                    form={form}
                    setForm={setForm}
                    placeholder="+91 98765 43210"
                  />
                  <TextField
                    name="alternatePhone"
                    label="Alternate phone number"
                    type="tel"
                    form={form}
                    setForm={setForm}
                    required={false}
                    placeholder="+91 91234 56789"
                  />
                  <div className="enrollment-field enrollment-field-wide">
                    <label htmlFor="address">Residential address *</label>
                    <textarea
                      id="address"
                      name="address"
                      value={form.address}
                      onChange={(event) => setForm({ ...form, address: event.target.value })}
                      required
                      placeholder="Enter complete residential street address"
                    />
                  </div>
                  <TextField name="city" label="City" form={form} setForm={setForm} />
                  <SelectField
                    name="state"
                    label="State / Union Territory"
                    options={states}
                    form={form}
                    setForm={setForm}
                  />
                  <TextField
                    name="pincode"
                    label="Postal code / Pincode"
                    form={form}
                    setForm={setForm}
                    pattern="[0-9]{4,10}"
                    placeholder="e.g. 380009"
                  />
                </EnrollmentSection>

                <EnrollmentSection
                  title="Academic & employment details"
                  description="Department affiliation, teaching designation, qualifications, and experience."
                >
                  {/* Department Select - Always interactive, never disabled */}
                  <SelectField
                    name="departmentId"
                    label="Department"
                    options={departments.map((department) => ({
                      value: department._id,
                      label: department.name,
                    }))}
                    form={form}
                    setForm={setForm}
                    disabled={false}
                    onChange={handleDepartmentChange}
                  />

                  {/* Course Select - Always interactive, never disabled */}
                  <SelectField
                    name="courseId"
                    label="Primary teaching program / Course"
                    options={courses.map((course) => ({
                      value: course._id,
                      label: course.name,
                    }))}
                    form={form}
                    setForm={setForm}
                    required={false}
                    disabled={false}
                    onChange={handleCourseChange}
                  />

                  <SelectField
                    name="designation"
                    label="Designation"
                    options={designations}
                    form={form}
                    setForm={setForm}
                  />
                  <SelectField
                    name="qualification"
                    label="Highest academic qualification"
                    options={qualifications}
                    form={form}
                    setForm={setForm}
                  />
                  <TextField
                    name="experienceYears"
                    label="Teaching experience (years)"
                    type="number"
                    min="0"
                    max="60"
                    form={form}
                    setForm={setForm}
                    required={false}
                  />
                  <TextField
                    name="joiningDate"
                    label="Date of joining"
                    type="date"
                    form={form}
                    setForm={setForm}
                  />
                  <div className="enrollment-field enrollment-field-wide">
                    <label htmlFor="specialization">Subject / Specialization</label>
                    <input
                      id="specialization"
                      name="specialization"
                      type="text"
                      value={form.specialization}
                      onChange={(event) => setForm({ ...form, specialization: event.target.value })}
                      placeholder="e.g. Mathematics, Data Structures, Cloud Computing"
                    />
                  </div>
                </EnrollmentSection>

                {academicError && (
                  <p className="enrollment-error dashboard-error" role="alert">
                    {academicError}
                  </p>
                )}
                {error && (
                  <p className="enrollment-error dashboard-error" role="alert">
                    {error}
                  </p>
                )}

                <div className="enrollment-actions">
                  <button
                    type="button"
                    className="dashboard-cancel-button"
                    onClick={() => setActiveView("list")}
                  >
                    View Teacher List
                  </button>
                  <Link className="dashboard-cancel-button" to="/dashboard">
                    Cancel
                  </Link>
                  <button
                    type="submit"
                    className="dashboard-primary-button"
                    disabled={isSaving}
                  >
                    {isSaving ? "Enrolling teacher..." : "Enroll teacher"}
                  </button>
                </div>
              </form>
            </section>
          )}
        </main>
      </div>

      {/* FULL TEACHER PROFILE MODAL */}
      {selectedTeacherModal && (
        <div
          className="teacher-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-teacher-name"
          onClick={() => setSelectedTeacherModal(null)}
        >
          <div
            className="teacher-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="teacher-modal-header">
              <h3>Faculty Member Profile</h3>
              <button
                type="button"
                className="teacher-modal-close-btn"
                onClick={() => setSelectedTeacherModal(null)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <div className="teacher-modal-body">
              <div className="teacher-modal-hero">
                {selectedTeacherModal.profilePhoto ? (
                  <img
                    src={selectedTeacherModal.profilePhoto}
                    alt={selectedTeacherModal.name}
                    className="teacher-modal-avatar"
                  />
                ) : (
                  <div
                    className="teacher-avatar-circle"
                    style={{ width: 72, height: 72, fontSize: 26 }}
                  >
                    {(selectedTeacherModal.firstName?.[0] || selectedTeacherModal.name?.[0] || "T").toUpperCase()}
                  </div>
                )}
                <div className="teacher-modal-hero-info">
                  <h2 id="modal-teacher-name">{selectedTeacherModal.name || `${selectedTeacherModal.firstName} ${selectedTeacherModal.lastName}`}</h2>
                  <p>
                    <strong>{selectedTeacherModal.designation}</strong>
                    <span>·</span>
                    <span>{selectedTeacherModal.department}</span>
                  </p>
                  <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <span className="teacher-status-active">
                      <span className="teacher-status-dot" />
                      {selectedTeacherModal.status || "Active"}
                    </span>
                    <span className="teacher-badge teacher-badge-dept">
                      ID: {selectedTeacherModal.employeeId || selectedTeacherModal.teacherId}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="teacher-modal-section-title">Academic & Professional</h4>
                <div className="teacher-modal-info-grid">
                  <div className="teacher-modal-item">
                    <small>Department</small>
                    <strong>{selectedTeacherModal.department || "—"}</strong>
                  </div>
                  <div className="teacher-modal-item">
                    <small>Teaching Program / Course</small>
                    <strong>{selectedTeacherModal.course || "General Faculty"}</strong>
                  </div>
                  <div className="teacher-modal-item">
                    <small>Highest Qualification</small>
                    <strong>{selectedTeacherModal.qualification || "—"}</strong>
                  </div>
                  <div className="teacher-modal-item">
                    <small>Experience</small>
                    <strong>{selectedTeacherModal.experienceYears ? `${selectedTeacherModal.experienceYears} Years` : "Fresher"}</strong>
                  </div>
                  <div className="teacher-modal-item">
                    <small>Date of Joining</small>
                    <strong>{selectedTeacherModal.joiningDate ? new Date(selectedTeacherModal.joiningDate).toLocaleDateString() : "—"}</strong>
                  </div>
                  <div className="teacher-modal-item">
                    <small>Specialization / Domain</small>
                    <strong>{selectedTeacherModal.specialization || "General"}</strong>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="teacher-modal-section-title">Contact Information</h4>
                <div className="teacher-modal-info-grid">
                  <div className="teacher-modal-item">
                    <small>Institutional Email</small>
                    <strong>
                      <a href={`mailto:${selectedTeacherModal.email}`} style={{ color: "#2563eb", textDecoration: "none" }}>
                        {selectedTeacherModal.email}
                      </a>
                    </strong>
                  </div>
                  <div className="teacher-modal-item">
                    <small>Primary Phone</small>
                    <strong>
                      <a href={`tel:${selectedTeacherModal.phone}`} style={{ color: "#2563eb", textDecoration: "none" }}>
                        {selectedTeacherModal.phone}
                      </a>
                    </strong>
                  </div>
                  {selectedTeacherModal.alternatePhone && (
                    <div className="teacher-modal-item">
                      <small>Alternate Phone</small>
                      <strong>{selectedTeacherModal.alternatePhone}</strong>
                    </div>
                  )}
                  <div className="teacher-modal-item">
                    <small>Blood Group</small>
                    <strong>{selectedTeacherModal.bloodGroup || "—"}</strong>
                  </div>
                  <div className="teacher-modal-item">
                    <small>Gender</small>
                    <strong>{selectedTeacherModal.gender || "—"}</strong>
                  </div>
                  <div className="teacher-modal-item">
                    <small>Date of Birth</small>
                    <strong>{selectedTeacherModal.dateOfBirth ? new Date(selectedTeacherModal.dateOfBirth).toLocaleDateString() : "—"}</strong>
                  </div>
                  <div className="teacher-modal-item teacher-modal-item-full">
                    <small>Residential Address</small>
                    <strong>
                      {[
                        selectedTeacherModal.address,
                        selectedTeacherModal.city,
                        selectedTeacherModal.state,
                        selectedTeacherModal.pincode,
                      ]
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
                onClick={() => openEditTeacher(selectedTeacherModal)}
              >
                Edit Teacher
              </button>
              <button
                type="button"
                className="dashboard-cancel-button"
                style={{ minHeight: "36px" }}
                onClick={() => setSelectedTeacherModal(null)}
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT TEACHER MODAL */}
      {editingTeacher && (
        <div
          className="teacher-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-edit-teacher-title"
          onClick={() => !isSavingEdit && setEditingTeacher(null)}
        >
          <div
            className="teacher-modal-card"
            style={{ maxWidth: "760px" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="teacher-modal-header">
              <h3 id="modal-edit-teacher-title">
                Edit Faculty · {editingTeacher.employeeId || editingTeacher.teacherId}
              </h3>
              <button
                type="button"
                className="teacher-modal-close-btn"
                onClick={() => !isSavingEdit && setEditingTeacher(null)}
                aria-label="Close edit teacher modal"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveTeacherEdit}>
              <div className="teacher-modal-body">
                <div>
                  <h4 className="teacher-modal-section-title">Personal Details</h4>
                  <div className="enrollment-grid">
                    <div className="enrollment-field">
                      <label htmlFor="edit-t-firstName">First Name *</label>
                      <input
                        id="edit-t-firstName"
                        type="text"
                        required
                        value={editForm.firstName}
                        onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-t-lastName">Last Name *</label>
                      <input
                        id="edit-t-lastName"
                        type="text"
                        required
                        value={editForm.lastName}
                        onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-t-dob">Date of Birth</label>
                      <input
                        id="edit-t-dob"
                        type="date"
                        max={today}
                        value={editForm.dateOfBirth}
                        onChange={(e) => setEditForm({ ...editForm, dateOfBirth: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-t-gender">Gender</label>
                      <select
                        id="edit-t-gender"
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
                      <label htmlFor="edit-t-bloodGroup">Blood Group</label>
                      <select
                        id="edit-t-bloodGroup"
                        value={editForm.bloodGroup}
                        onChange={(e) => setEditForm({ ...editForm, bloodGroup: e.target.value })}
                      >
                        <option value="">Not specified</option>
                        {bloodGroups.map((bg) => (
                          <option key={bg} value={bg}>{bg}</option>
                        ))}
                      </select>
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-t-status">Status</label>
                      <select
                        id="edit-t-status"
                        value={editForm.status}
                        onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                      >
                        {statusOptions.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="teacher-modal-section-title">Academic &amp; Employment</h4>
                  <div className="enrollment-grid">
                    <div className="enrollment-field">
                      <label htmlFor="edit-t-dept">Department *</label>
                      <select
                        id="edit-t-dept"
                        required
                        value={editForm.departmentId}
                        onChange={(e) => {
                          const newDeptId = e.target.value;
                          const deptObj = departments.find((d) => String(d._id) === newDeptId);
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
                        {departments.map((d) => (
                          <option key={d._id} value={d._id}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-t-course">Primary Course / Program</label>
                      <select
                        id="edit-t-course"
                        value={editForm.courseId}
                        onChange={(e) => {
                          const newCourseId = e.target.value;
                          const courseObj = allCourses.find((c) => String(c._id) === newCourseId);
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
                        <option value="">General Faculty / All Courses</option>
                        {editFilteredCourses.map((c) => (
                          <option key={c._id} value={c._id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-t-designation">Designation *</label>
                      <select
                        id="edit-t-designation"
                        required
                        value={editForm.designation}
                        onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })}
                      >
                        {designations.map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-t-qualification">Qualification *</label>
                      <select
                        id="edit-t-qualification"
                        required
                        value={editForm.qualification}
                        onChange={(e) => setEditForm({ ...editForm, qualification: e.target.value })}
                      >
                        {qualifications.map((q) => (
                          <option key={q} value={q}>{q}</option>
                        ))}
                      </select>
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-t-exp">Experience (Years)</label>
                      <input
                        id="edit-t-exp"
                        type="number"
                        min="0"
                        max="60"
                        value={editForm.experienceYears}
                        onChange={(e) => setEditForm({ ...editForm, experienceYears: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-t-joining">Joining Date</label>
                      <input
                        id="edit-t-joining"
                        type="date"
                        value={editForm.joiningDate}
                        onChange={(e) => setEditForm({ ...editForm, joiningDate: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field enrollment-field-wide">
                      <label htmlFor="edit-t-spec">Subject / Specialization</label>
                      <input
                        id="edit-t-spec"
                        type="text"
                        placeholder="e.g. Mathematics, Data Structures, Cloud Computing"
                        value={editForm.specialization}
                        onChange={(e) => setEditForm({ ...editForm, specialization: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="teacher-modal-section-title">Contact &amp; Address</h4>
                  <div className="enrollment-grid">
                    <div className="enrollment-field">
                      <label htmlFor="edit-t-email">Institutional Email *</label>
                      <input
                        id="edit-t-email"
                        type="email"
                        required
                        value={editForm.email}
                        onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-t-phone">Primary Phone *</label>
                      <input
                        id="edit-t-phone"
                        type="tel"
                        required
                        value={editForm.phone}
                        onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-t-altPhone">Alternate Phone</label>
                      <input
                        id="edit-t-altPhone"
                        type="tel"
                        value={editForm.alternatePhone}
                        onChange={(e) => setEditForm({ ...editForm, alternatePhone: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-t-city">City</label>
                      <input
                        id="edit-t-city"
                        type="text"
                        value={editForm.city}
                        onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-t-state">State</label>
                      <select
                        id="edit-t-state"
                        value={editForm.state}
                        onChange={(e) => setEditForm({ ...editForm, state: e.target.value })}
                      >
                        <option value="">Select state</option>
                        {states.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>
                    <div className="enrollment-field">
                      <label htmlFor="edit-t-pincode">Pincode</label>
                      <input
                        id="edit-t-pincode"
                        type="text"
                        maxLength="10"
                        value={editForm.pincode}
                        onChange={(e) => setEditForm({ ...editForm, pincode: e.target.value })}
                      />
                    </div>
                    <div className="enrollment-field enrollment-field-wide">
                      <label htmlFor="edit-t-address">Residential Address</label>
                      <textarea
                        id="edit-t-address"
                        rows="2"
                        value={editForm.address}
                        onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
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
                  onClick={() => setEditingTeacher(null)}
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

export default TeacherEnrollment;
