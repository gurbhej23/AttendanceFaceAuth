import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";
import MessageOverlay from "../components/MessageOverlay";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";

const getApiError = (err: unknown, fallback: string): string => {
  const e = err as { response?: { data?: { error?: string } } };
  return e?.response?.data?.error || fallback;
};

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [overlay, setOverlay] = useState<{
    title: string;
    message?: string;
    tone?: "info" | "success" | "error";
    loading?: boolean;
  } | null>(null);

  const [formData, setFormData] = useState({
    email: "",
    otp: "",
    new_password: "",
    confirm_password: "",
  });

  // SEND OTP
  const sendOTP = async () => {
    if (!formData.email.trim()) {
      setError("Please enter your registered email address");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await API.post("/employees/send-otp/", {
        email: formData.email.trim(),
      });

      if (response.data.success) {
        setOverlay({
          title: "OTP sent",
          message:
            "Check your email and enter the code to reset your password.",
          tone: "success",
        });
        setStep(2);
      }
    } catch (err: unknown) {
      setError(getApiError(err, "Failed to send OTP"));
    } finally {
      setLoading(false);
    }
  };

  // RESET PASSWORD
  const resetPassword = async () => {
    if (!formData.otp.trim()) {
      setError("Please enter the OTP code");
      return;
    }
    if (!formData.new_password) {
      setError("Please enter a new password");
      return;
    }
    if (formData.new_password !== formData.confirm_password) {
      setError("Passwords do not match");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await API.post("/employees/reset-password/", {
        email: formData.email.trim(),
        otp: formData.otp.trim(),
        new_password: formData.new_password,
      });

      if (response.data.success) {
        setOverlay({
          title: "Password updated",
          message: "Taking you back to login.",
          tone: "success",
          loading: true,
        });
        setTimeout(() => navigate("/"), 1500);
      }
    } catch (err: unknown) {
      setError(getApiError(err, "Reset failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-transparent p-6">
      {overlay && (
        <MessageOverlay
          title={overlay.title}
          message={overlay.message}
          tone={overlay.tone}
          loading={overlay.loading}
          onClose={!overlay.loading ? () => setOverlay(null) : undefined}
        />
      )}

      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl animate-pulse" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-cyan-500/20 blur-3xl animate-pulse" />

      <div className="relative grid w-full max-w-3xl gap-5 rounded-[34px] border border-white/15 bg-linear-to-br from-white/10 via-white/5 to-slate-900/75 p-5 shadow-2xl shadow-black/60 backdrop-blur-2xl lg:grid-cols-[270px_1fr]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-cyan-500/15 blur-3xl" />

        {/* Left Info Panel */}
        <section className="relative z-10 flex flex-col items-center justify-between rounded-[26px] border border-white/12 bg-slate-950/55 p-6 text-center shadow-inner">
          <span className="inline-block rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-cyan-300">
            Account Recovery
          </span>

          <div className="my-6 flex flex-col items-center">
            <div className="grid h-20 w-20 place-items-center rounded-3xl border border-cyan-400/30 bg-linear-to-br from-blue-600/25 to-cyan-500/20 text-cyan-300 shadow-lg shadow-cyan-500/15">
              {step === 1 ? <KeyRound size={36} /> : <ShieldCheck size={36} />}
            </div>
            <h1 className="mt-5 text-2xl font-bold text-white">
              Forgot Password
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              {step === 1
                ? "Verify your registered email to receive a one-time reset code."
                : "Enter the OTP sent to your email and choose a strong new password."}
            </p>
          </div>

          {/* Step Indicator */}
          <div className="w-full space-y-2">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <span>Progress</span>
              <span className="font-mono text-cyan-300">Step {step} / 2</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="h-1.5 rounded-full bg-linear-to-r from-blue-500 to-cyan-400" />
              <div
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  step === 2
                    ? "bg-linear-to-r from-emerald-500 to-teal-400"
                    : "bg-white/10"
                }`}
              />
            </div>
          </div>
        </section>

        {/* Right Form Panel */}
        <section className="relative z-10 flex flex-col justify-center rounded-[26px] border border-white/10 bg-slate-950/35 p-6 sm:p-7">
          {error && (
            <div className="mb-5 rounded-2xl border border-rose-500/35 bg-rose-500/15 px-4 py-3 text-center text-sm text-rose-300">
              {error}
            </div>
          )}

          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Reset via Email OTP
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  We&apos;ll send a verification code to your registered email
                  address.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    size={17}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="email"
                    placeholder="Enter your registered email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        email: e.target.value,
                      })
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void sendOTP();
                      }
                    }}
                    className="w-full rounded-2xl border border-white/15 bg-slate-950/75 py-3.5 pl-11 pr-4 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
                    autoFocus
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => void sendOTP()}
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-blue-600 to-cyan-500 py-3.5 text-sm font-bold text-white shadow-lg shadow-cyan-500/20 transition hover:from-blue-500 hover:to-cyan-400 disabled:opacity-50 cursor-pointer"
              >
                <span>{loading ? "Sending OTP..." : "Send OTP"}</span>
                {!loading && <ArrowRight size={16} />}
              </button>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    Set New Password
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Sent to{" "}
                    <span className="font-medium text-cyan-300">
                      {formData.email}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setError("");
                  }}
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  Change email
                </button>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  OTP Code
                </label>
                <div className="relative">
                  <ShieldCheck
                    size={17}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Enter OTP"
                    value={formData.otp}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        otp: e.target.value,
                      })
                    }
                    className="w-full rounded-2xl border border-white/15 bg-slate-950/75 py-3 pl-11 pr-4 font-mono text-sm tracking-widest text-white placeholder:tracking-normal placeholder:font-sans placeholder:text-slate-500 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
                    autoFocus
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  New Password
                </label>
                <div className="relative">
                  <LockKeyhole
                    size={17}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type={showNewPassword ? "text" : "password"}
                    placeholder="Enter new password"
                    value={formData.new_password}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        new_password: e.target.value,
                      })
                    }
                    className="w-full rounded-2xl border border-white/15 bg-slate-950/75 py-3 pl-11 pr-11 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    aria-label={
                      showNewPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showNewPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Confirm Password
                </label>
                <div className="relative">
                  <LockKeyhole
                    size={17}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm password"
                    value={formData.confirm_password}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        confirm_password: e.target.value,
                      })
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void resetPassword();
                      }
                    }}
                    className="w-full rounded-2xl border border-white/15 bg-slate-950/75 py-3 pl-11 pr-11 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
                <button
                  type="button"
                  onClick={() => void sendOTP()}
                  disabled={loading}
                  className="rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50 cursor-pointer"
                >
                  Resend OTP
                </button>
                <button
                  type="button"
                  onClick={() => void resetPassword()}
                  disabled={loading}
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-emerald-600 to-teal-500 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition hover:from-emerald-500 hover:to-teal-400 disabled:opacity-50 cursor-pointer"
                >
                  <CheckCircle2 size={16} />
                  <span>{loading ? "Updating..." : "Reset Password"}</span>
                </button>
              </div>
            </div>
          )}

          <Link
            to="/"
            className="mt-6 flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 py-2.5 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft size={14} />
            <span>Back to Login</span>
          </Link>
        </section>
      </div>
    </div>
  );
}
