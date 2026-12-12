// src/pages/Login.tsx

import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import API from "../services/api";
import Button from "../components/Button";
import MessageOverlay from "../components/MessageOverlay";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldUser,
  UserRound,
} from "lucide-react";

export default function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    employee_id: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [success, setSuccess] = useState("");
  const [overlay, setOverlay] = useState<{
    title: string;
    message?: string;
    loading?: boolean;
  } | null>(null);

  const handleLogin = async () => {
    if (!formData.employee_id || !formData.password) {
      setError("Employee ID and password required");
      return;
    }

    setLoading(true);
    setError("");
    setOverlay({
      title: "Checking credentials",
      message: "Please wait while we verify your employee account.",
      loading: true,
    });

    try {
      const response = await API.post("/employees/login/", {
        employee_id: formData.employee_id,
        password: formData.password,
      });

      if (response.data.success) {
        const empId = response.data.employee_id;
        const empName = response.data.name;
        const token = response.data.access || "authenticated";
        const role = response.data.role || "employee";

        const alreadyMarked = Boolean(response.data.attendance_marked_today);
        const hasPin = Boolean(response.data.has_attendance_pin);

        localStorage.setItem("token", token);
        localStorage.setItem("employee_id", empId);
        localStorage.setItem("employee_name", empName);
        localStorage.setItem("role", role);
        localStorage.setItem("profile_img", response.data.profile_img || "");
        localStorage.setItem("cv_file", response.data.cv_file || "");
        localStorage.setItem("attendance_marked_today", String(alreadyMarked));
        localStorage.setItem("has_attendance_pin", String(hasPin));

        if (alreadyMarked) {
          setSuccess("Attendance already marked today. Enter your PIN...");

          setOverlay({
            title: "Login successful",
            message: "Attendance already marked today. Enter your PIN to continue.",
            loading: true,
          });

          setTimeout(() => {
            navigate("/verify-pin", { replace: true });
          }, 1000);
        } else {
          setSuccess("Login successful. Choose your verification method...");

          setOverlay({
            title: "Login successful",
            message: "Choose face or email OTP verification.",
            loading: true,
          });

          setTimeout(() => {
            navigate("/verify-choice", { replace: true });
          }, 1000);
        }
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      setError(error.response?.data?.error || "Invalid credentials");
      setOverlay(null);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleLogin();
    }
  };

  return (
    <div className="relative flex flex-col min-h-screen items-center justify-center overflow-hidden bg-transparent p-6">
      {overlay && (
        <MessageOverlay
          title={overlay.title}
          message={overlay.message}
          loading={overlay.loading}
          tone="info"
        />
      )}

      <div className="w-80 mb-5 grid grid-cols-2 gap-2 rounded-2xl border border-white/15 bg-slate-900/80 p-1.5 backdrop-blur-xl shadow-lg">
        <Button
          text={
            <span className="flex items-center justify-center gap-2">
              <UserRound size={16} />
              <span>Employee</span>
            </span>
          }
          className="bg-linear-to-r from-blue-600 to-cyan-500 py-2.5 text-sm text-white shadow-lg shadow-cyan-500/25 cursor-pointer"
        />

        <Button
          text={
            <span className="flex items-center justify-center gap-2">
              <ShieldUser size={16} />
              <span>Admin</span>
            </span>
          }
          onClick={() => navigate("/admin-login", { replace: true })}
          className="bg-transparent py-2.5 text-sm text-slate-400 hover:bg-white/5 hover:text-white cursor-pointer"
        />
      </div>

      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl animate-pulse" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-cyan-500/20 blur-3xl animate-pulse" />

      <div className="relative grid w-full max-w-3xl gap-5 rounded-[34px] border border-white/15 bg-linear-to-br from-white/10 via-white/5 to-slate-900/75 p-5 shadow-2xl shadow-black/60 backdrop-blur-2xl lg:grid-cols-[270px_1fr]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-cyan-500/15 blur-3xl" />

        <section className="relative z-10 flex flex-col items-center justify-between rounded-[26px] border border-white/12 bg-slate-950/55 p-6 text-center shadow-inner">
          <span className="inline-block rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-cyan-300">
            Employee Portal
          </span>

          <div className="relative mx-auto my-5 flex h-36 w-36 items-center justify-center rounded-full border border-cyan-300/35 bg-slate-950/85 shadow-xl shadow-cyan-500/15">
            <div className="absolute left-5 top-5 h-5 w-5 border-l-2 border-t-2 border-cyan-300" />
            <div className="absolute right-5 top-5 h-5 w-5 border-r-2 border-t-2 border-cyan-300" />
            <div className="absolute bottom-5 left-5 h-5 w-5 border-b-2 border-l-2 border-cyan-300" />
            <div className="absolute bottom-5 right-5 h-5 w-5 border-b-2 border-r-2 border-cyan-300" />
            <div className="absolute h-0.5 w-24 bg-cyan-300/80 shadow-lg shadow-cyan-300" />
            <div className="flex h-22 w-22 items-center justify-center rounded-full bg-linear-to-br from-slate-800 to-slate-950 text-cyan-200 ring-1 ring-white/10">
              <UserRound size={48} strokeWidth={1.6} />
            </div>
          </div>

          <div>
            <h1 className="bg-linear-to-r from-white via-blue-100 to-cyan-300 bg-clip-text text-3xl font-bold text-transparent">
              Attendance
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Smart Face Recognition System
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>Face · PIN · Email OTP</span>
            </div>
          </div>
        </section>

        <section className="relative z-10 flex flex-col justify-center rounded-[26px] border border-white/12 bg-slate-950/45 p-6 shadow-inner">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-white">Sign in to your account</h2>
            <p className="mt-1 text-xs text-slate-400">
              Enter your employee credentials to continue
            </p>
          </div>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              handleLogin();
            }}
          >
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Employee ID
              </label>
              <div className="relative">
                <UserRound
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  placeholder="Enter employee ID"
                  value={formData.employee_id}
                  autoComplete="username"
                  name="username"
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      employee_id: e.target.value,
                    })
                  }
                  onKeyDown={handleKeyPress}
                  className="w-full rounded-2xl border border-white/15 bg-slate-950/80 py-3.5 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Password
              </label>

              <div className="relative">
                <LockKeyhole
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter password"
                  value={formData.password}
                  autoComplete="current-password"
                  name="password"
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      password: e.target.value,
                    })
                  }
                  onKeyDown={handleKeyPress}
                  className="w-full rounded-2xl border border-white/15 bg-slate-950/80 py-3.5 pl-11 pr-12 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400"
                />

                <Button
                  text={showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                />
              </div>

              <div className="flex justify-end">
                <Button
                  text="Forgot Password?"
                  onClick={() => navigate("/forgot-password")}
                  className="mt-2 text-xs font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
                />
              </div>
            </div>
            {success && (
              <div className="rounded-2xl border border-green-500/30 bg-green-500/10 p-3.5 text-center text-xs text-green-300">
                {success}
              </div>
            )}

            {error && (
              <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-3.5 text-center text-xs text-red-300">
                {error}
              </div>
            )}

            <Button
              text={
                <span className="flex items-center justify-center gap-2">
                  <span>{loading ? "Verifying..." : "Login"}</span>
                  {!loading && <ArrowRight size={17} />}
                </span>
              }
              type="submit"
              disabled={loading}
              className="w-full bg-linear-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 py-3.5 text-sm text-white font-bold shadow-lg shadow-cyan-500/25 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            />
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5 text-center border-t border-white/10 pt-4">
            <p className="text-xs text-slate-400">Don&apos;t have an account?</p>

            <Link
              to="/register"
              className="text-xs font-semibold text-cyan-300 transition hover:text-cyan-200"
            >
              Register Here
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
