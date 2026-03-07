import { motion } from "framer-motion";
import { Eye, EyeOff, Lock, Loader2, User } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

function LoginForm({ onSubmit, onSwitch }) {
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      username: "",
      password: "",
    },
    mode: "onTouched",
  });

  return (
    <motion.div
      key="login-form"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="flex h-full flex-col"
    >
      <div className="mb-5">
        <p className="mb-2 inline-flex rounded-full border border-cyan-300/45 bg-cyan-300/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-200">
          Discipline Weapon
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">Welcome back</h1>
        <p className="mt-2 text-sm text-slate-300">Login to continue your Final Evolution.</p>
      </div>

      <form className="flex flex-1 flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div>
          <label htmlFor="login-username" className="sr-only">
            Username
          </label>
          <div className="group relative">
            <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-cyan-300" />
            <input
              id="login-username"
              type="text"
              className={`peer w-full rounded-xl border bg-slate-950/70 px-12 pb-2 pt-6 text-sm text-white placeholder-transparent outline-none transition-all duration-300 focus:shadow-[0_0_0_3px_rgba(34,211,238,0.2)] ${
                errors.username ? "border-rose-400/80" : "border-slate-500/40 focus:border-cyan-300/70"
              }`}
              placeholder="Username"
              aria-invalid={errors.username ? "true" : "false"}
              aria-describedby={errors.username ? "login-username-error" : undefined}
              {...register("username", {
                required: "Username is required.",
                minLength: { value: 3, message: "Username must be at least 3 characters." },
              })}
            />
            <span className="pointer-events-none absolute left-12 top-1/2 -translate-y-1/2 text-sm text-slate-400 transition-all duration-200 peer-placeholder-shown:top-1/2 peer-placeholder-shown:text-sm peer-focus:top-3 peer-focus:text-xs peer-focus:text-cyan-200 peer-[:not(:placeholder-shown)]:top-3 peer-[:not(:placeholder-shown)]:text-xs">
              Username
            </span>
          </div>
          {errors.username ? (
            <motion.p
              id="login-username-error"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-1 text-xs text-rose-300"
            >
              {errors.username.message}
            </motion.p>
          ) : null}
        </div>

        <div>
          <label htmlFor="login-password" className="sr-only">
            Password
          </label>
          <div className="group relative">
            <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-cyan-300" />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              className={`peer w-full rounded-xl border bg-slate-950/70 px-12 pb-2 pt-6 text-sm text-white placeholder-transparent outline-none transition-all duration-300 focus:shadow-[0_0_0_3px_rgba(34,211,238,0.2)] ${
                errors.password ? "border-rose-400/80" : "border-slate-500/40 focus:border-cyan-300/70"
              }`}
              placeholder="Password"
              aria-invalid={errors.password ? "true" : "false"}
              aria-describedby={errors.password ? "login-password-error" : undefined}
              {...register("password", {
                required: "Password is required.",
                minLength: { value: 8, message: "Password must be at least 8 characters." },
              })}
            />
            <span className="pointer-events-none absolute left-12 top-1/2 -translate-y-1/2 text-sm text-slate-400 transition-all duration-200 peer-placeholder-shown:top-1/2 peer-placeholder-shown:text-sm peer-focus:top-3 peer-focus:text-xs peer-focus:text-cyan-200 peer-[:not(:placeholder-shown)]:top-3 peer-[:not(:placeholder-shown)]:text-xs">
              Password
            </span>
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-300 hover:text-white"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password ? (
            <motion.p
              id="login-password-error"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-1 text-xs text-rose-300"
            >
              {errors.password.message}
            </motion.p>
          ) : null}
        </div>

        <motion.button
          type="submit"
          disabled={isSubmitting}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-200/50 bg-gradient-to-r from-cyan-400 to-violet-500 px-4 py-3 font-semibold text-slate-950 transition-shadow duration-300 hover:shadow-[0_0_28px_rgba(56,189,248,0.45)] disabled:cursor-not-allowed disabled:opacity-65"
        >
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {isSubmitting ? "Logging in..." : "Login"}
        </motion.button>

        <button
          type="button"
          className="mt-auto pt-1 text-sm font-medium text-slate-300 transition-colors hover:text-cyan-200"
          onClick={onSwitch}
        >
          Create Account
        </button>
      </form>
    </motion.div>
  );
}

export default LoginForm;
