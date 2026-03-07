import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useLocation, useNavigate } from "react-router-dom";
import AuthCard from "../components/auth/AuthCard";
import LoginForm from "../components/auth/LoginForm";
import RegisterForm from "../components/auth/RegisterForm";
import Snowfall from "../components/effects/Snowfall";
import { useAuth } from "../context/AuthContext";

function AuthPage({ initialView = "login" }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const shouldStartFlipped = useMemo(() => {
    if (location.pathname === "/register") return true;
    if (location.pathname === "/login") return false;
    return initialView === "register";
  }, [initialView, location.pathname]);

  const [isFlipped, setIsFlipped] = useState(shouldStartFlipped);

  useEffect(() => {
    setIsFlipped(shouldStartFlipped);
  }, [shouldStartFlipped]);

  const syncAuthUrl = (nextFlipped) => {
    const target = nextFlipped ? "/register" : "/login";
    if (window.location.pathname !== target) {
      window.history.replaceState(window.history.state, "", target);
    }
  };

  const handleFlip = (nextFlipped) => {
    setIsFlipped(nextFlipped);
    syncAuthUrl(nextFlipped);
  };

  const handleLogin = async ({ username, password }) => {
    try {
      await login(username, password);
      toast.success("Login successful.");
      navigate(location.state?.from?.pathname || "/dashboard", { replace: true });
    } catch (error) {
      const message = error.response?.data?.detail || "Unable to login. Check your credentials.";
      toast.error(message);
      throw error;
    }
  };

  const handleRegister = async ({ username, email, password }) => {
    try {
      await register({ username, email, password });
      toast.success("Account created successfully.");
      await login(username, password);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      const payload = error.response?.data;
      const message =
        typeof payload === "string"
          ? payload
          : Object.values(payload || {})
              .flat()
              .join(" ") || "Registration failed.";
      toast.error(message);
      throw error;
    }
  };

  return (
    <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-[#0f172a] px-4 py-6 sm:px-6">
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-[#0f172a] to-[#020617]" />
      <Snowfall className="z-[1] opacity-70" flakeCount={120} />
      <div className="pointer-events-none absolute inset-0 z-[2] bg-[radial-gradient(circle_at_18%_20%,rgba(56,189,248,0.14),transparent_40%),radial-gradient(circle_at_82%_8%,rgba(147,51,234,0.18),transparent_42%)]" />

      <div className="relative z-10 flex w-full justify-center">
        <AuthCard
          isFlipped={isFlipped}
          front={<LoginForm onSubmit={handleLogin} onSwitch={() => handleFlip(true)} />}
          back={<RegisterForm onSubmit={handleRegister} onSwitch={() => handleFlip(false)} />}
        />
      </div>
    </main>
  );
}

export default AuthPage;
