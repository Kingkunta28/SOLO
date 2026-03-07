import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import GlobalCountdown from "./components/GlobalCountdown";
import AnimatedBackground from "./components/effects/AnimatedBackground";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardPage from "./pages/DashboardPage";
import DailyWorkoutPage from "./pages/DailyWorkoutPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import WorkoutsPage from "./pages/WorkoutsPage";

function App() {
  const location = useLocation();
  const isAuthPage = location.pathname === "/login" || location.pathname === "/register";

  return (
    <>
      {!isAuthPage ? (
        <>
          <div className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-[#0f172a] to-[#020617]" />
          <AnimatedBackground className="z-0" />
          <div className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(circle_at_18%_16%,rgba(56,189,248,0.12),transparent_40%),radial-gradient(circle_at_82%_8%,rgba(147,51,234,0.14),transparent_42%),radial-gradient(circle_at_50%_88%,rgba(96,165,250,0.12),transparent_48%)]" />
        </>
      ) : null}
      <GlobalCountdown />
      <div className="relative z-10">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/daily-workout"
            element={
              <ProtectedRoute>
                <DailyWorkoutPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/workouts"
            element={
              <ProtectedRoute>
                <WorkoutsPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </div>
    </>
  );
}

export default App;
