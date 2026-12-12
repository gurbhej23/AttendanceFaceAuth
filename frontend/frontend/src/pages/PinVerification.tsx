import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import { ArrowLeft, Eye, EyeOff, KeyRound, ScanFace } from "lucide-react";

const getApiError = (err: unknown, fallback: string): string => {
  const e = err as { response?: { data?: { error?: string } } };
  return e.response?.data?.error || fallback;
};

export default function PinVerification() {
  const navigate = useNavigate();
  const employeeId = localStorage.getItem("employee_id") || "";
  const employeeName = localStorage.getItem("employee_name") || "Employee";
  const hasAttendancePin =
    localStorage.getItem("has_attendance_pin") === "true";

  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!employeeId || employeeId === "undefined") {
      localStorage.clear();
      navigate("/", { replace: true });
    }
  }, [employeeId, navigate]);

  const handleSubmit = async () => {
    const cleanPin = pin.trim();
    if (!/^\d{4,6}$/.test(cleanPin)) {
      setError("Please enter a valid 4 to 6 digit PIN");
      return;
    }

    if (!hasAttendancePin && cleanPin !== confirmPin.trim()) {
      setError("PINs do not match");
      return;
    }

    setLoading(true);
    setError("");

    try {
      if (hasAttendancePin) {
        const res = await API.post("/attendance/verify-pin/", {
          employee_id: employeeId,
          pin: cleanPin,
        });

        if (res.data.success) {
          if (res.data.employee_id) {
            localStorage.setItem("employee_id", res.data.employee_id);
          }
          if (res.data.employee_name) {
            localStorage.setItem("employee_name", res.data.employee_name);
          }
          if (res.data.profile_img) {
            localStorage.setItem("profile_img", res.data.profile_img);
          }
          if (res.data.cv_file) {
            localStorage.setItem("cv_file", res.data.cv_file);
          }
          navigate("/dashboard", { replace: true });
        } else {
          setError(res.data.error || "Invalid PIN");
        }
      } else {
        const res = await API.post("/employees/set-pin/", {
          employee_id: employeeId,
          pin: cleanPin,
        });

        if (res.data.success) {
          localStorage.setItem("has_attendance_pin", "true");
          navigate("/dashboard", { replace: true });
        } else {
          setError(res.data.error || "Failed to save PIN");
        }
      }
    } catch (err) {
      setError(
        getApiError(
          err,
          hasAttendancePin
            ? "Invalid PIN. Please try again."
            : "Could not save PIN. Please try again.",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center overflow-hidden bg-transparent p-6">
      <div className="relative w-full max-w-md rounded-[36px] border border-white/15 bg-linear-to-br from-white/10 via-white/5 to-slate-900/75 p-8 shadow-2xl backdrop-blur-2xl">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-cyan-400/30 bg-cyan-500/20 text-cyan-300 shadow-lg shadow-cyan-500/15">
          <KeyRound size={30} />
        </div>

        <h1 className="mt-5 text-center text-2xl font-bold text-white">
          {hasAttendancePin ? "PIN Verification" : "Create Attendance PIN"}
        </h1>
        <p className="mt-2 text-center text-sm text-slate-400">
          {hasAttendancePin
            ? `${employeeName}, your attendance is already marked today. Enter your PIN to continue.`
            : `${employeeName}, you haven't set a PIN yet. Create a 4–6 digit PIN to continue.`}
        </p>

        {error && (
          <div className="mt-5 rounded-2xl border border-rose-500/30 bg-rose-500/15 p-3.5 text-center text-sm text-rose-300">
            {error}
          </div>
        )}

        <div className="relative mt-6">
          <input
            type={showPin ? "text" : "password"}
            inputMode="numeric"
            maxLength={6}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && hasAttendancePin) {
                e.preventDefault();
                void handleSubmit();
              }
            }}
            placeholder={
              hasAttendancePin ? "Enter 4–6 digit PIN" : "Create 4–6 digit PIN"
            }
            className="w-full rounded-2xl border border-white/15 bg-slate-950/75 px-4 py-4 pr-12 text-center font-mono text-2xl font-bold tracking-[0.4em] text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
            autoFocus
          />
          <button
            type="button"
            onClick={() => setShowPin((prev) => !prev)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
            aria-label={showPin ? "Hide PIN" : "Show PIN"}
          >
            {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        {!hasAttendancePin && (
          <div className="relative mt-3">
            <input
              type={showPin ? "text" : "password"}
              inputMode="numeric"
              maxLength={6}
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleSubmit();
                }
              }}
              placeholder="Confirm PIN"
              className="w-full rounded-2xl border border-white/15 bg-slate-950/75 px-4 py-4 text-center font-mono text-2xl font-bold tracking-[0.4em] text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
            />
          </div>
        )}

        <button
          type="button"
          onClick={() => void handleSubmit()}
          disabled={loading}
          className="mt-5 w-full rounded-2xl bg-linear-to-r from-blue-600 to-cyan-500 py-3.5 text-sm font-bold text-white shadow-lg shadow-cyan-500/20 transition hover:from-blue-500 hover:to-cyan-400 disabled:opacity-50 cursor-pointer"
        >
          {loading
            ? hasAttendancePin
              ? "Verifying..."
              : "Saving PIN..."
            : hasAttendancePin
              ? "Verify PIN & Continue"
              : "Save PIN & Continue"}
        </button>

        <button
          type="button"
          onClick={() => navigate("/verify-face", { replace: true })}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-cyan-400/25 bg-cyan-500/10 py-3 text-sm font-medium text-cyan-300 transition hover:bg-cyan-500/20 cursor-pointer"
        >
          <ScanFace size={16} />
          <span>Use Face Verification instead</span>
        </button>

        <button
          type="button"
          onClick={() => {
            localStorage.clear();
            navigate("/", { replace: true });
          }}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span>Back to login</span>
        </button>
      </div>
    </div>
  );
}
