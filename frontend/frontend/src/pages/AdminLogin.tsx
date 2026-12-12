import { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import Button from "../components/Button";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  ShieldUser,
  UserRound,
} from "lucide-react";

export default function AdminLogin() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ employee_id: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPass, setShowPass] = useState(false);

  const handleLogin = async () => {
    if (!formData.employee_id || !formData.password) {
      setError("Administrator ID and password required");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await API.post("/employees/admin-login/", {
        employee_id: formData.employee_id,
        password: formData.password,
      });

      if (response.data.success) {
        const empId = response.data.employee_id;
        const empName = response.data.name;
        const token = response.data.access || "authenticated";
        const role = String(response.data.role || "").toLowerCase();

        if (role !== "admin" && role !== "hr") {
          setError("Access denied. Admin or HR role required.");
          return;
        }

        localStorage.setItem("token", token);
        localStorage.setItem("employee_id", empId);
        localStorage.setItem("employee_name", empName);
        localStorage.setItem("role", role);

        navigate("/attendance-sheet", { replace: true });
      } else {
        setError(response.data.error || "Admin login failed");
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      setError(error.response?.data?.error || "Invalid credentials");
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
    <div className="relative flex flex-col gap-5 min-h-screen items-center justify-center overflow-hidden bg-transparent p-6">
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl animate-pulse" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-cyan-500/20 blur-3xl animate-pulse" />

      <div className="w-80 grid grid-cols-2 gap-2 rounded-2xl border border-white/15 bg-slate-900/80 p-1.5 backdrop-blur-xl shadow-lg">
        <Button
          text={
            <span className="flex items-center justify-center gap-2">
              <UserRound size={16} />
              <span>Employee</span>
            </span>
          }
          onClick={() => navigate("/", { replace: true })}
          className="bg-transparent py-2.5 text-sm text-slate-400 hover:bg-white/5 hover:text-white cursor-pointer"
        />

        <Button
          text={
            <span className="flex items-center justify-center gap-2">
              <ShieldUser size={16} />
              <span>Admin</span>
            </span>
          }
          className="bg-linear-to-r from-indigo-600 to-cyan-500 py-2.5 text-sm text-white shadow-lg shadow-indigo-500/25 cursor-pointer"
        />
      </div>

      <div className="relative grid w-full max-w-3xl gap-5 rounded-[34px] border border-white/15 bg-linear-to-br from-white/10 via-white/5 to-slate-900/75 p-5 shadow-2xl shadow-black/60 backdrop-blur-2xl lg:grid-cols-[270px_1fr]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-indigo-500/15 blur-3xl" />

        <section className="relative z-10 flex flex-col items-center justify-between rounded-[26px] border border-white/12 bg-slate-950/55 p-6 text-center shadow-inner">
          <span className="inline-block rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-indigo-300">
            Admin Portal
          </span>

          <div className="relative mx-auto my-5 flex h-36 w-36 items-center justify-center rounded-full border border-indigo-300/35 bg-slate-950/85 shadow-xl shadow-indigo-500/15">
            <div className="absolute left-5 top-5 h-5 w-5 border-l-2 border-t-2 border-indigo-300" />
            <div className="absolute right-5 top-5 h-5 w-5 border-r-2 border-t-2 border-indigo-300" />
            <div className="absolute bottom-5 left-5 h-5 w-5 border-b-2 border-l-2 border-indigo-300" />
            <div className="absolute bottom-5 right-5 h-5 w-5 border-b-2 border-r-2 border-indigo-300" />
            <div className="flex h-22 w-22 items-center justify-center rounded-full bg-linear-to-br from-indigo-950 to-slate-950 text-indigo-200 ring-1 ring-white/10">
              <ShieldUser size={52} strokeWidth={1.3} />
            </div>
          </div>

          <div>
            <h1 className="bg-linear-to-r from-white via-indigo-100 to-cyan-300 bg-clip-text text-3xl font-bold text-transparent">
              Attendance
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              HR &amp; Administration Console
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-slate-300">
              <ShieldCheck size={13} className="text-indigo-300" />
              <span>Role-Protected Access</span>
            </div>
          </div>
        </section>

        <section className="relative z-10 flex flex-col justify-center rounded-[26px] border border-white/12 bg-slate-950/45 p-6 shadow-inner">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-white">Administrator Sign In</h2>
            <p className="mt-1 text-xs text-slate-400">
              Restricted to Admin &amp; HR accounts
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
                Administrator ID
              </label>
              <div className="relative">
                <UserRound
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  placeholder="Enter Admin ID"
                  value={formData.employee_id}
                  autoComplete="username"
                  name="username"
                  onChange={(e) =>
                    setFormData({ ...formData, employee_id: e.target.value })
                  }
                  onKeyDown={handleKeyPress}
                  className="w-full rounded-2xl border border-white/15 bg-slate-950/80 py-3.5 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-indigo-400"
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
                  type={showPass ? "text" : "password"}
                  placeholder="Enter Password"
                  value={formData.password}
                  autoComplete="current-password"
                  name="password"
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  onKeyDown={handleKeyPress}
                  className="w-full rounded-2xl border border-white/15 bg-slate-950/80 py-3.5 pl-11 pr-12 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-indigo-400"
                />
                <Button
                  text={showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                />
              </div>
              <div className="flex justify-end">
                <Button
                  text="Forgot Password?"
                  onClick={() => navigate("/forgot-password")}
                  className="mt-2 text-xs font-semibold text-indigo-300 hover:text-indigo-200 cursor-pointer"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-3.5 text-center text-xs text-red-300">
                {error}
              </div>
            )}

            <Button
              text={
                <span className="flex items-center justify-center gap-2">
                  <span>{loading ? "Verifying..." : "Secure Login"}</span>
                  {!loading && <ArrowRight size={17} />}
                </span>
              }
              onClick={handleLogin}
              disabled={loading}
              className="w-full bg-linear-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            />
          </form>
        </section>
      </div>
    </div>
  );
}
