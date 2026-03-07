import { motion } from "framer-motion";
import { Eye, EyeOff, Loader2, Lock, Mail, User } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";

function strengthScore(password) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}

function RegisterForm({ onSubmit, onSwitch }) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
    mode: "onTouched",
  });

  const password = watch("password");
  const score = useMemo(() => strengthScore(password || ""), [password]);
  const strengthText = ["Very Weak", "Weak", "Fair", "Good", "Strong"][score];
  const strengthColor = ["bg-rose-400", "bg-orange-400", "bg-amber-400", "bg-cyan-400", "bg-emerald-400"][score];

  return (
    <motion.div
      key="register-form"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="flex h-full flex-col"
    >
      <div className="mb-4">
        <p className="mb-2 inline-flex rounded-full border border-violet-300/45 bg-violet-300/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-violet-200">
          Final Evolution
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">Create account</h1>
        <p className="mt-2 text-sm text-slate-300">Start your productivity leveling journey.</p>
      </div>

      <form className="flex flex-1 flex-col gap-3" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div>
          <label htmlFor="register-username" className="sr-only">
            Username
          </label>
          <div className="group relative">
            <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 group-focus-within:text-violet-300" />
            <input
              id="register-username"
              type="text"
              className={`peer w-full rounded-xl border bg-slate-950/75 px-12 pb-2 pt-6 text-sm text-white placeholder-transparent outline-none transition-all duration-300 focus:shadow-[0_0_0_3px_rgba(167,139,250,0.2)] ${
                errors.username ? "border-rose-400/80" : "border-slate-500/40 focus:border-violet-300/70"
              }`}
              placeholder="Username"
              aria-invalid={errors.username ? "true" : "false"}
              aria-describedby={errors.username ? "register-username-error" : undefined}
              {...register("username", {
                required: "Username is required.",
                minLength: { value: 3, message: "Username must be at least 3 characters." },
              })}
            />
            <span className="pointer-events-none absolute left-12 top-1/2 -translate-y-1/2 text-sm text-slate-400 transition-all duration-200 peer-placeholder-shown:top-1/2 peer-focus:top-3 peer-focus:text-xs peer-focus:text-violet-200 peer-[:not(:placeholder-shown)]:top-3 peer-[:not(:placeholder-shown)]:text-xs">
              Username
            </span>
          </div>
          {errors.username ? (
            <motion.p id="register-username-error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-1 text-xs text-rose-300">
              {errors.username.message}
            </motion.p>
          ) : null}
        </div>

        <div>
          <label htmlFor="register-email" className="sr-only">
            Email
          </label>
          <div className="group relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 group-focus-within:text-violet-300" />
            <input
              id="register-email"
              type="email"
              className={`peer w-full rounded-xl border bg-slate-950/75 px-12 pb-2 pt-6 text-sm text-white placeholder-transparent outline-none transition-all duration-300 focus:shadow-[0_0_0_3px_rgba(167,139,250,0.2)] ${
                errors.email ? "border-rose-400/80" : "border-slate-500/40 focus:border-violet-300/70"
              }`}
              placeholder="Email"
              aria-invalid={errors.email ? "true" : "false"}
              aria-describedby={errors.email ? "register-email-error" : undefined}
              {...register("email", {
                required: "Email is required.",
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: "Enter a valid email address.",
                },
              })}
            />
            <span className="pointer-events-none absolute left-12 top-1/2 -translate-y-1/2 text-sm text-slate-400 transition-all duration-200 peer-placeholder-shown:top-1/2 peer-focus:top-3 peer-focus:text-xs peer-focus:text-violet-200 peer-[:not(:placeholder-shown)]:top-3 peer-[:not(:placeholder-shown)]:text-xs">
              Email
            </span>
          </div>
          {errors.email ? (
            <motion.p id="register-email-error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-1 text-xs text-rose-300">
              {errors.email.message}
            </motion.p>
          ) : null}
        </div>

        <div>
          <label htmlFor="register-password" className="sr-only">
            Password
          </label>
          <div className="group relative">
            <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 group-focus-within:text-violet-300" />
            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              className={`peer w-full rounded-xl border bg-slate-950/75 px-12 pb-2 pt-6 text-sm text-white placeholder-transparent outline-none transition-all duration-300 focus:shadow-[0_0_0_3px_rgba(167,139,250,0.2)] ${
                errors.password ? "border-rose-400/80" : "border-slate-500/40 focus:border-violet-300/70"
              }`}
              placeholder="Password"
              aria-invalid={errors.password ? "true" : "false"}
              aria-describedby={errors.password ? "register-password-error" : undefined}
              {...register("password", {
                required: "Password is required.",
                minLength: { value: 8, message: "Password must be at least 8 characters." },
              })}
            />
            <span className="pointer-events-none absolute left-12 top-1/2 -translate-y-1/2 text-sm text-slate-400 transition-all duration-200 peer-placeholder-shown:top-1/2 peer-focus:top-3 peer-focus:text-xs peer-focus:text-violet-200 peer-[:not(:placeholder-shown)]:top-3 peer-[:not(:placeholder-shown)]:text-xs">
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
            <motion.p id="register-password-error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-1 text-xs text-rose-300">
              {errors.password.message}
            </motion.p>
          ) : null}
          <div className="mt-2">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-700/60">
              <div
                className={`h-full transition-all duration-300 ${strengthColor}`}
                style={{ width: `${Math.max(20, score * 25)}%` }}
              />
            </div>
            <p className="mt-1 text-xs text-slate-300">Strength: {strengthText}</p>
          </div>
        </div>

        <div>
          <label htmlFor="register-confirm-password" className="sr-only">
            Confirm Password
          </label>
          <div className="group relative">
            <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 group-focus-within:text-violet-300" />
            <input
              id="register-confirm-password"
              type={showConfirmPassword ? "text" : "password"}
              className={`peer w-full rounded-xl border bg-slate-950/75 px-12 pb-2 pt-6 text-sm text-white placeholder-transparent outline-none transition-all duration-300 focus:shadow-[0_0_0_3px_rgba(167,139,250,0.2)] ${
                errors.confirmPassword ? "border-rose-400/80" : "border-slate-500/40 focus:border-violet-300/70"
              }`}
              placeholder="Confirm Password"
              aria-invalid={errors.confirmPassword ? "true" : "false"}
              aria-describedby={errors.confirmPassword ? "register-confirm-password-error" : undefined}
              {...register("confirmPassword", {
                required: "Please confirm your password.",
                validate: (value) => value === password || "Passwords do not match.",
              })}
            />
            <span className="pointer-events-none absolute left-12 top-1/2 -translate-y-1/2 text-sm text-slate-400 transition-all duration-200 peer-placeholder-shown:top-1/2 peer-focus:top-3 peer-focus:text-xs peer-focus:text-violet-200 peer-[:not(:placeholder-shown)]:top-3 peer-[:not(:placeholder-shown)]:text-xs">
              Confirm Password
            </span>
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-300 hover:text-white"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
            >
              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.confirmPassword ? (
            <motion.p
              id="register-confirm-password-error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-1 text-xs text-rose-300"
            >
              {errors.confirmPassword.message}
            </motion.p>
          ) : null}
        </div>

        <motion.button
          type="submit"
          disabled={isSubmitting}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="mt-1 inline-flex items-center justify-center gap-2 rounded-xl border border-violet-200/50 bg-gradient-to-r from-violet-400 to-cyan-400 px-4 py-3 font-semibold text-slate-950 transition-shadow duration-300 hover:shadow-[0_0_28px_rgba(167,139,250,0.45)] disabled:cursor-not-allowed disabled:opacity-65"
        >
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {isSubmitting ? "Creating..." : "Create Account"}
        </motion.button>

        <button
          type="button"
          className="mt-auto pt-1 text-sm font-medium text-slate-300 transition-colors hover:text-violet-200"
          onClick={onSwitch}
        >
          Already have an account? Login
        </button>
      </form>
    </motion.div>
  );
}

export default RegisterForm;
