import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { jsonBody, studentRequest } from "../studentApi";

function StudentChangePassword() {
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;
    studentRequest("/api/student-auth/me")
      .then(({ student: record }) => {
        if (active) setStudent(record);
      })
      .catch((requestError) => {
        if (requestError.status === 401) {
          navigate("/login", { replace: true, state: { role: "student" } });
        } else if (active) {
          setError(requestError.message || "Unable to load your account.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => { active = false; };
  }, [navigate]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("The new password and confirmation do not match.");
      return;
    }

    setIsSaving(true);
    try {
      await studentRequest("/api/student-auth/password", {
        method: "PATCH",
        body: jsonBody({ currentPassword, newPassword, confirmPassword }),
      });
      navigate("/student/dashboard", { replace: true });
    } catch (requestError) {
      setError(requestError.message || "Unable to update your password.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="student-auth-page">
      <section className="student-auth-card" aria-labelledby="student-change-password-title">
        <Link className="student-auth-brand" to="/" style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
          <img src="/lj-logo.jpg" alt="LJ College logo" style={{ width: "32px", height: "32px", objectFit: "contain", borderRadius: "6px" }} />
          <span>LJ College</span>
        </Link>
        <p className="student-auth-eyebrow">ACCOUNT SECURITY</p>
        <h1 id="student-change-password-title">{student?.requiresPasswordChange ? "Set a new password" : "Change password"}</h1>
        <p className="student-auth-description">
          {student?.requiresPasswordChange
            ? "Set a private password to finish signing in to your student account."
            : "Choose a new password for your student account."}
        </p>

        {isLoading ? <p className="student-auth-description">Loading your account...</p> : (
          <form className="student-auth-form" onSubmit={handleSubmit}>
            {!student?.requiresPasswordChange && (
              <>
                <label htmlFor="current-password">Current password</label>
                <input
                  id="current-password"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  required
                />
              </>
            )}
            <label htmlFor="new-password">New password</label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              minLength="8"
              maxLength="128"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
            />
            <label htmlFor="confirm-password">Confirm new password</label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              minLength="8"
              maxLength="128"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
            />
            {error && <p className="student-auth-error" role="alert">{error}</p>}
            <button type="submit" disabled={isSaving}>
              {isSaving ? "Saving password..." : "Save new password"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}

export default StudentChangePassword;
