import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { jsonBody, studentRequest } from "../studentApi";

const ADMIN_EMAIL = "admin@gmail.com";
const ADMIN_PASSWORD = "123";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const normalizedInput = email.trim();
    if (normalizedInput.toLowerCase() === ADMIN_EMAIL) {
      if (password === ADMIN_PASSWORD) {
        navigate("/dashboard", { replace: true });
      } else {
        setError("Invalid email or password.");
        setIsSubmitting(false);
      }
      return;
    }

    try {
      if (/^(ttech|teach)/i.test(normalizedInput)) {
        const data = await studentRequest("/api/teacher-auth/login", {
          method: "POST",
          body: jsonBody({ teacherId: normalizedInput, password }),
        });
        if (data.teacher) {
          localStorage.setItem("teacher_session", JSON.stringify(data.teacher));
        }
        navigate("/teacher/dashboard", { replace: true });
        return;
      }

      const isEmail = normalizedInput.includes("@");
      try {
        const studentData = await studentRequest("/api/student-auth/login", {
          method: "POST",
          body: jsonBody({
            studentId: normalizedInput,
            email: isEmail ? normalizedInput : "",
            password,
          }),
        });
        if (studentData?.student) {
          localStorage.setItem("student_session", JSON.stringify(studentData.student));
        }
        navigate("/student/dashboard", { replace: true });
        return;
      } catch (studentErr) {
        if (isEmail) {
          const teacherData = await studentRequest("/api/teacher-auth/login", {
            method: "POST",
            body: jsonBody({ email: normalizedInput, password }),
          });
          if (teacherData.teacher) {
            localStorage.setItem("teacher_session", JSON.stringify(teacherData.teacher));
          }
          navigate("/teacher/dashboard", { replace: true });
          return;
        }
        throw studentErr;
      }
    } catch (requestError) {
      setError(requestError.message || "Unable to sign in.");
    }
    setIsSubmitting(false);
  };

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-brand" aria-label="LJ College">
          <span className="login-brand-mark">
            <img src="/lj-logo.jpg" alt="LJ College logo" />
          </span>
          <span>LJ College</span>
        </div>

        <div className="login-intro">
          <h1 id="login-title">Welcome back</h1>
          <p>Sign in to continue.</p>
        </div>

        {location.state?.message && (
          <p className="student-auth-success" role="status">{location.state.message}</p>
        )}

        <form className="login-fields" key={location.key} onSubmit={handleSubmit} autoComplete="off">
          <label htmlFor="login-email">Email ID</label>
          <input
            id="login-email"
            type="text"
            placeholder="Ente Your Email"
            autoComplete="off"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            placeholder="Enter your password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          {error && <p className="student-auth-error" role="alert">{error}</p>}

          <button className="login-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="login-help">
          <Link to="/student/forgot-password">Forgot password?</Link>
        </p>
      </section>
      <p className="login-footer">LJ College · Portal sign in</p>
    </main>
  );
}

export default Login;
