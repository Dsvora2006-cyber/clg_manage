import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const states = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
];
const qualifications = [
  "10th",
  "12th",
  "Diploma",
  "Bachelor's Degree",
  "Postgraduate Degree",
  "Other",
];
const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const currentDate = new Date();
const today = [
  currentDate.getFullYear(),
  String(currentDate.getMonth() + 1).padStart(2, "0"),
  String(currentDate.getDate()).padStart(2, "0"),
].join("-");
const initialForm = {
  firstName: "",
  lastName: "",
  dateOfBirth: "",
  gender: "",
  bloodGroup: "",
  emailAddress: "",
  mobileNumber: "",
  alternateMobile: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  departmentId: "",
  courseId: "",
  admissionDate: "",
  previousQualification: "",
  previousSchoolCollege: "",
  previousPercentage: "",
  fatherName: "",
  motherName: "",
  guardianMobile: "",
  guardianEmail: "",
  occupation: "",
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
    if (response.status >= 502 && response.status <= 504 && !data.message) {
      throw new Error(
        `Cannot connect to the backend server (HTTP ${response.status}). Make sure the backend is running on port 5000 (npm run dev in server) and MongoDB is running.`,
      );
    }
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
        <option value="" disabled>Select {label.toLowerCase()}</option>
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

function StudentEnrollment() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [departments, setDepartments] = useState(defaultDepartments);
  const [courses, setCourses] = useState(defaultCourses);
  const [isLoadingDepartments, setIsLoadingDepartments] = useState(true);
  const [academicError, setAcademicError] = useState("");
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    fetch("/api/catalog/departments")
      .then(readApiResponse)
      .then((records) => {
        if (isCurrent && Array.isArray(records) && records.length > 0) {
          setDepartments(records);
        }
      })
      .catch((requestError) => {
        if (isCurrent) {
          console.warn("Could not load live departments:", requestError.message);
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoadingDepartments(false);
      });

    return () => {
      isCurrent = false;
    };
  }, []);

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
          const filtered = defaultCourses.filter(
            (c) => c.department?._id === form.departmentId || c.department === form.departmentId,
          );
          setCourses(filtered.length > 0 ? filtered : defaultCourses);
        } else {
          setCourses(defaultCourses);
        }
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          if (form.departmentId) {
            const filtered = defaultCourses.filter(
              (c) => c.department?._id === form.departmentId || c.department === form.departmentId,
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
    if (newDeptId) {
      const filtered = defaultCourses.filter(
        (c) => c.department?._id === newDeptId || c.department === newDeptId,
      );
      setCourses(filtered.length > 0 ? filtered : defaultCourses);
    } else {
      setCourses(defaultCourses);
    }
    setAcademicError("");
  };

  const handleCourseChange = (event) => {
    const selectedCourseId = event.target.value;
    const course =
      courses.find((item) => item._id === selectedCourseId) ||
      defaultCourses.find((item) => item._id === selectedCourseId);
    setForm({
      ...form,
      departmentId: course?.department?._id || course?.department || form.departmentId,
      courseId: selectedCourseId,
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
    setIsSaving(true);

    try {
      const requestBody = new FormData(event.currentTarget);
      requestBody.delete("profilePhoto");
      if (profilePhoto) requestBody.append("profilePhoto", profilePhoto);

      const response = await fetch("/api/students", {
        method: "POST",
        body: requestBody,
      });
      await readApiResponse(response);
      navigate("/dashboard", { replace: true });
    } catch (requestError) {
      setError(
        requestError instanceof TypeError
          ? "Cannot connect to the backend. Start the server and make sure MongoDB is running."
          : requestError.message || "Unable to enroll the student.",
      );
    } finally {
      setIsSaving(false);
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
          <Link className="dashboard-nav-item is-active" to="/dashboard#student-records" aria-current="page">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 11a4 4 0 1 0-3.99-4A4 4 0 0 0 16 11ZM8 11a3.5 3.5 0 1 0-.01-7A3.5 3.5 0 0 0 8 11Zm0 2c-2.67 0-8 1.34-8 4v3h11v-3c0-1.11.59-2.05 1.56-2.79A14.3 14.3 0 0 0 8 13Zm8 0c-.34 0-.72.02-1.12.06A4.9 4.9 0 0 1 17 17v3h7v-3c0-2.66-5.33-4-8-4Z" /></svg>
            Students
          </Link>
          <Link className="dashboard-nav-item" to="/dashboard/teachers">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" /></svg>
            Teachers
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
            <p>Add a student to your college records.</p>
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
            <Link to="/dashboard#student-records">Students</Link><span aria-hidden="true">/</span>
            <strong>Enroll student</strong>
          </div>
          <div className="dashboard-admin">
            <div className="dashboard-admin-copy"><strong>Administrator</strong><span>College admin</span></div>
            <span className="dashboard-admin-avatar" aria-label="Administrator">A</span>
          </div>
        </header>

        <main className="dashboard-content enrollment-content">
          <section className="dashboard-heading">
            <div>
              <p className="dashboard-eyebrow">STUDENT MANAGEMENT</p>
              <h1>Enroll a student</h1>
              <p>Complete the student&apos;s personal, contact, academic, and guardian information.</p>
            </div>
          </section>

          <section className="dashboard-panel enrollment-panel" aria-labelledby="enrollment-form-title">
            <div className="enrollment-panel-heading">
              <span className="enrollment-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4ZM6 10V7H4v3H1v2h3v3h2v-3h3v-2H6Zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4Z" /></svg>
              </span>
              <div>
                <h2 id="enrollment-form-title">Student information</h2>
                <p>Fields marked with * are required. Student ID is generated automatically; the temporary password is 123.</p>
              </div>
            </div>

            <form className="enrollment-form" onSubmit={handleSubmit}>
              <EnrollmentSection title="Personal information" description="Basic identity and profile details.">
                <TextField name="firstName" label="Student first name" autoComplete="given-name" form={form} setForm={setForm} />
                <TextField name="lastName" label="Student last name" autoComplete="family-name" form={form} setForm={setForm} />
                <TextField name="dateOfBirth" label="Date of birth" type="date" max={today} form={form} setForm={setForm} />
                <SelectField name="gender" label="Gender" options={["Female", "Male", "Non-binary", "Prefer not to say"]} form={form} setForm={setForm} />
                <SelectField name="bloodGroup" label="Blood group" options={bloodGroups} form={form} setForm={setForm} required={false} />
                <div className="enrollment-field enrollment-photo-field">
                  <label htmlFor="profilePhoto">Profile photo <span>(optional, max 5 MB)</span></label>
                  <input id="profilePhoto" name="profilePhoto" type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} />
                  {photoPreview && <img className="enrollment-photo-preview" src={photoPreview} alt="Selected student profile preview" />}
                </div>
              </EnrollmentSection>

              <EnrollmentSection title="Contact information" description="How the student and college can get in touch.">
                <TextField name="emailAddress" label="Email address" type="email" autoComplete="email" form={form} setForm={setForm} />
                <TextField name="mobileNumber" label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" form={form} setForm={setForm} />
                <TextField name="alternateMobile" label="Alternate mobile" type="tel" inputMode="tel" form={form} setForm={setForm} required={false} />
                <TextField name="city" label="City" autoComplete="address-level2" form={form} setForm={setForm} />
                <SelectField name="state" label="State" options={states} form={form} setForm={setForm} />
                <TextField name="pincode" label="Pincode" type="text" inputMode="numeric" autoComplete="postal-code" maxLength="10" form={form} setForm={setForm} />
                <div className="enrollment-field enrollment-field-wide">
                  <label htmlFor="address">Address *</label>
                  <textarea id="address" name="address" rows="3" autoComplete="street-address" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} required />
                </div>
              </EnrollmentSection>

              <EnrollmentSection title="Academic information" description="Admission, course, and previous qualification.">
                <div className="enrollment-field enrollment-field-wide">
                  <label htmlFor="departmentId">Department *</label>
                  <select
                    id="departmentId"
                    name="departmentId"
                    value={form.departmentId}
                    onChange={handleDepartmentChange}
                    required
                  >
                    <option value="">
                      Select a department
                    </option>
                    {departments.map((department) => (
                      <option key={department._id} value={department._id}>{department.name}</option>
                    ))}
                  </select>
                  {!isLoadingDepartments && departments.length === 0 && !academicError && (
                    <small>
                      No departments are available. Run <code>npm run seed:catalog</code> from the server folder to add starter options.
                    </small>
                  )}
                </div>
                <div className="enrollment-field">
                  <label htmlFor="courseId">Course *</label>
                  <select
                    id="courseId"
                    name="courseId"
                    value={form.courseId}
                    onChange={handleCourseChange}
                    required
                  >
                    <option value="">
                      {courses.length ? "Select a course" : "Select a course"}
                    </option>
                    {courses.map((course) => (
                      <option key={course._id} value={course._id}>
                        {course.name}{course.department?.name ? ` — ${course.department.name}` : ""}
                      </option>
                    ))}
                  </select>
                </div>
                {academicError && <p className="dashboard-error enrollment-error enrollment-field-wide" role="alert">{academicError}</p>}
                <div className="enrollment-field">
                  <label htmlFor="studentId">Student ID</label>
                  <input id="studentId" value="Generated when you save" readOnly aria-describedby="studentId-help" />
                  <small id="studentId-help">Share the generated ID and default password 123 with the student. They can change the password from their dashboard.</small>
                </div>
                <TextField name="admissionDate" label="Admission date" type="date" form={form} setForm={setForm} />
                <SelectField name="previousQualification" label="Previous qualification" options={qualifications} form={form} setForm={setForm} />
                <TextField name="previousSchoolCollege" label="Previous school / college" form={form} setForm={setForm} />
                <TextField name="previousPercentage" label="Previous percentage" type="number" min="0" max="100" step="0.01" form={form} setForm={setForm} />
              </EnrollmentSection>

              <EnrollmentSection title="Parent / guardian information" description="Primary parent and guardian contact details.">
                <TextField name="fatherName" label="Father's name" form={form} setForm={setForm} />
                <TextField name="motherName" label="Mother's name" form={form} setForm={setForm} />
                <TextField name="guardianMobile" label="Guardian mobile" type="tel" inputMode="tel" form={form} setForm={setForm} />
                <TextField name="guardianEmail" label="Guardian email" type="email" form={form} setForm={setForm} required={false} />
                <TextField name="occupation" label="Occupation" form={form} setForm={setForm} required={false} />
              </EnrollmentSection>

              {error && <p className="dashboard-error enrollment-error" role="alert">{error}</p>}
              <div className="enrollment-actions">
                <Link className="dashboard-cancel-button" to="/dashboard">Cancel</Link>
                <button className="dashboard-primary-button" type="submit" disabled={isSaving}>
                  {isSaving ? "Enrolling..." : "Enroll student"}
                </button>
              </div>
            </form>
          </section>
          <footer className="dashboard-footer">Campus Student Portal <span>·</span> Admin workspace</footer>
        </main>
      </div>
    </div>
  );
}

export default StudentEnrollment;
