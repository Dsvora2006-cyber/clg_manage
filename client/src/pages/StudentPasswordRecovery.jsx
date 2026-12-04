import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { jsonBody, studentRequest } from "../studentApi";

function StudentPasswordRecovery() {
  const navigate = useNavigate();
  const [studentId, setStudentId] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isCodeRequested, setIsCodeRequested] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const requestCode = async (event) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      const result = await studentRequest("/api/student-auth/forgot-password", {
        method: "POST",
        body: jsonBody({ studentId }),
      });
      setNotice(result.message);
      setIsCodeRequested(true);
    } catch (requestError) {
      setError(requestError.message || "Unable to request a recovery code.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetPassword = async (event) => {
    event.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("The new password and confirmation do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await studentRequest("/api/student-auth/reset-password", {
        method: "POST",
        body: jsonBody({ studentId, code, newPassword }),
      });
      navigate("/login", { replace: true, state: { role: "student", message: result.message } });
    } catch (requestError) {
      setError(requestError.message || "Unable to reset your password.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="student-auth-page">
      <section className="student-auth-card" aria-labelledby="student-recovery-title">
        <Link className="student-auth-brand" to="/" style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
          <img src="/lj-logo.jpg" alt="LJ College logo" style={{ width: "32px", height: "32px", objectFit: "contain", borderRadius: "6px" }} />
          <span>LJ College</span>
        </Link>
        <p className="student-auth-eyebrow">ACCOUNT RECOVERY</p>
        <h1 id="student-recovery-title">Reset your password</h1>
        <p className="student-auth-description">
          {isCodeRequested
            ? "Enter the six-digit code sent to your registered email and choose a new password."
            : "We will send a verification code to the email address registered with your student account."}
        </p>

        {!isCodeRequested ? (
          <form className="student-auth-form" onSubmit={requestCode}>
            <label htmlFor="recovery-student-id">Student ID</label>
            <input
              id="recovery-student-id"
              autoComplete="username"
              value={studentId}
              onChange={(event) => setStudentId(event.target.value)}
              required
            />
            {error && <p className="student-auth-error" role="alert">{error}</p>}
            <button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Sending code..." : "Send verification code"}
            </button>
          </form>
        ) : (
          <>
            <p className="student-auth-success" role="status">{notice}</p>
            <form className="student-auth-form" onSubmit={resetPassword}>
              <label htmlFor="recovery-code">Verification code</label>
              <input
                id="recovery-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength="6"
                pattern="[0-9]{6}"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                required
              />
              <label htmlFor="recovery-new-password">New password</label>
              <input
                id="recovery-new-password"
                type="password"
                autoComplete="new-password"
                minLength="8"
                maxLength="128"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                required
              />
              <label htmlFor="recovery-confirm-password">Confirm new password</label>
              <input
                id="recovery-confirm-password"
                type="password"
                autoComplete="new-password"
                minLength="8"
                maxLength="128"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
              />
              {error && <p className="student-auth-error" role="alert">{error}</p>}
              <button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Resetting password..." : "Reset password"}
              </button>
              <button
                className="student-auth-secondary"
                type="button"
                disabled={isSubmitting}
                onClick={() => { setIsCodeRequested(false); setNotice(""); setError(""); }}
              >
                Request another code
              </button>
            </form>
          </>
        )}

        <Link className="student-auth-link" to="/login" state={{ role: "student" }}>Back to sign in</Link>
      </section>
    </main>
  );
}

export default StudentPasswordRecovery;
