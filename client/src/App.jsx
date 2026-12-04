import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Index from "./pages/index";
import Dashboard from "./pages/dashboard";
import Marks from "./pages/Marks";
import StudentEnrollment from "./pages/StudentEnrollment";
import TeacherEnrollment from "./pages/TeacherEnrollment";
import StudentPasswordRecovery from "./pages/StudentPasswordRecovery";
import StudentChangePassword from "./pages/StudentChangePassword";
import StudentDashboard from "./pages/StudentDashboard";
import TeacherDashboard from "./pages/TeacherDashboard";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Index />} />
      <Route path="/login" element={<Login />} />
      <Route path="/student/login" element={<Navigate to="/login" replace state={{ role: "student" }} />} />
      <Route path="/student/forgot-password" element={<StudentPasswordRecovery />} />
      <Route path="/student/change-password" element={<StudentChangePassword />} />
      <Route path="/student/dashboard" element={<StudentDashboard />} />
      <Route path="/teacher/dashboard" element={<TeacherDashboard initialTab="attendance" />} />
      <Route path="/teacher/attendance" element={<TeacherDashboard initialTab="attendance" />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/dashboard/students/enroll" element={<StudentEnrollment />} />
      <Route path="/dashboard/teachers" element={<TeacherEnrollment initialView="list" />} />
      <Route path="/dashboard/teachers/enroll" element={<TeacherEnrollment initialView="enroll" />} />
      <Route path="/dashboard/marks" element={<Marks />} />
      <Route path="/dashboard/examinations" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;
