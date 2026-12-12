import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound, Mail, ScanFace } from "lucide-react";

export default function VerificationChoice() {
  const navigate = useNavigate();
  const employeeName = localStorage.getItem("employee_name") || "Employee";
  const attendanceMarkedToday =
    localStorage.getItem("attendance_marked_today") === "true";

  useEffect(() => {
    const id = localStorage.getItem("employee_id");
    if (!id || id === "undefined") {
      localStorage.clear();
      navigate("/", { replace: true });
    }
  }, [navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center overflow-hidden bg-transparent p-6">
      {/* <div className="absolute -left-25 -top-30 h-87.5 w-87.5 rounded-full bg-blue-500/20 blur-3xl" />
      <div className="absolute -bottom-30 -right-25 h-87.5 w-87.5 rounded-full bg-cyan-500/20 blur-3xl" /> */}

      <div className="relative w-full max-w-lg rounded-[36px] border border-white/15 bg-white/8 p-8 shadow-2xl backdrop-blur-2xl">
        <div className="text-center">
          <p className="text-sm text-slate-400">Welcome back</p>
          <h1 className="mt-2 text-3xl font-bold text-white">{employeeName}</h1>
          <p className="mt-3 text-slate-400">
            Choose how you want to verify your attendance login
          </p>
        </div>

        <div className="mt-8 grid gap-4">
          <button
            type="button"
            onClick={() => navigate("/verify-face", { replace: true })}
            className="flex items-center gap-4 rounded-3xl border border-cyan-500/30 bg-cyan-600/15 p-5 text-left transition hover:border-cyan-400 hover:bg-cyan-600/25 cursor-pointer"
          >
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-cyan-600 text-white">
              <ScanFace size={28} />
            </div>
            <div>
              <p className="text-lg font-bold text-white">Face Verification</p>
              <p className="mt-1 text-sm text-slate-400">
                Use your camera and face profile
              </p>
            </div>
          </button>

          {attendanceMarkedToday ? (
            <button
              type="button"
              onClick={() => navigate("/verify-pin", { replace: true })}
              className="flex items-center gap-4 rounded-3xl border border-indigo-500/30 bg-indigo-600/15 p-5 text-left transition hover:border-indigo-400 hover:bg-indigo-600/25 cursor-pointer"
            >
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-indigo-600 text-white">
                <KeyRound size={28} />
              </div>
              <div>
                <p className="text-lg font-bold text-white">PIN Verification</p>
                <p className="mt-1 text-sm text-slate-400">
                  Attendance already marked today — enter your PIN
                </p>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate("/verify-otp", { replace: true })}
              className="flex items-center gap-4 rounded-3xl border border-violet-500/30 bg-violet-600/15 p-5 text-left transition hover:border-violet-400 hover:bg-violet-600/25 cursor-pointer"
            >
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-violet-600 text-white">
                <Mail size={28} />
              </div>
              <div>
                <p className="text-lg font-bold text-white">Email OTP Verify</p>
                <p className="mt-1 text-sm text-slate-400">
                  Receive a code on your registered email
                </p>
              </div>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            localStorage.clear();
            navigate("/", { replace: true });
          }}
          className="mt-6 w-full rounded-2xl border border-slate-700 py-3 text-sm text-slate-400 transition hover:bg-slate-800 hover:text-slate-200 cursor-pointer"
        >
          Back to login
        </button>
      </div>
    </div>
  );
}
