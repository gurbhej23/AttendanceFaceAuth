// src/pages/Dashboard.tsx
import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import Button from "../components/Button";
import Clock3D from "../components/Clock3D";
import Input from "../components/Input";
import StylishDatePicker from "../components/StylishDatePicker";
import Table from "../components/Table";
import { getCurrentLocation } from "../services/attendanceSecurity";
import {
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Clock3,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  ScanFace,
  Timer,
  TriangleAlert,
  UserRoundPen,
  Users,
  X,
  XCircle,
} from "lucide-react";

interface AttendanceRecord {
  employee_id: string;
  employee_name: string;
  date: string;
  check_in: string;
  check_out: string;
  duration: string;
  status: string;
  reason?: string;
  half_day_until?: string;
  profile_img?: string;
  cv_file?: string;
}

interface MonthlySummary {
  present_count: number;
  late_count: number;
  absent_count: number;
  half_day_count: number;
  leave_count: number;
  total_working_hours: string;
}

interface LeaveRequest {
  date: string;
  status: string;
  reason: string;
  leave_type: string;
  leave_end_date?: string;
}

const getLocalDate = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

const getApiError = (err: unknown, fallback: string): string => {
  const e = err as { response?: { data?: { error?: string } } };
  return e?.response?.data?.error || fallback;
};

const getMediaUrl = (path?: string | null) => {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return `http://localhost:8000${path.startsWith("/") ? path : `/${path}`}`;
};

const getStatusBadgeClass = (s: string) => {
  switch (s) {
    case "present":
      return "bg-green-500/20 text-green-300";
    case "late":
      return "bg-yellow-500/20 text-yellow-300";
    case "absent":
      return "bg-red-500/20 text-red-300";
    case "half_day":
    case "half day":
      return "bg-orange-500/20 text-orange-300";
    case "leave":
    case "leave_approved":
      return "bg-purple-500/20 text-purple-300";
    case "leave_pending":
      return "bg-slate-500/20 text-slate-300";
    case "leave_rejected":
      return "bg-red-500/20 text-red-300";
    default:
      return "bg-slate-500/20 text-slate-400";
  }
};

const getStatusCardStyle = (s: string) => {
  switch (s) {
    case "present":
      return {
        bg: "from-green-500/20 to-emerald-500/10",
        border: "border-green-500/20",
        text: "text-green-300",
        icon: "✅",
      };
    case "late":
      return {
        bg: "from-yellow-500/20 to-yellow-500/10",
        border: "border-yellow-500/20",
        text: "text-yellow-400",
        icon: <TriangleAlert color="#febd1e" />,
      };
    case "absent":
      return {
        bg: "from-red-500/20 to-red-500/10",
        border: "border-red-500/20",
        text: "text-red-300",
        icon: <X />,
      };
    case "half_day":
    case "half day":
      return {
        bg: "from-orange-500/20 to-orange-500/10",
        border: "border-orange-500/20",
        text: "text-orange-300",
        icon: "🌗",
      };
    case "leave":
    case "leave_approved":
      return {
        bg: "from-purple-500/20 to-purple-500/10",
        border: "border-purple-500/20",
        text: "text-purple-300",
        icon: "🏖️",
      };
    default:
      return {
        bg: "from-slate-500/20 to-slate-500/10",
        border: "border-slate-500/20",
        text: "text-slate-300",
        icon: "⏳",
      };
  }
};

const leaveStatusBadge = (s: string) => {
  switch (s) {
    case "leave_pending":
      return "bg-yellow-500/20 text-yellow-300";
    case "leave_approved":
      return "bg-green-500/20 text-green-300";
    case "leave_rejected":
      return "bg-red-500/20 text-red-300";
    default:
      return "bg-slate-500/20 text-slate-400";
  }
};

const leaveStatusLabel = (s: string) => {
  switch (s) {
    case "leave_pending":
      return "Pending";
    case "leave_approved":
      return "Approved";
    case "leave_rejected":
      return "Rejected";
    default:
      return s;
  }
};

export default function Dashboard() {
  const navigate = useNavigate();

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPresentModal, setShowPresentModal] = useState(false);
  const [attendancePin, setAttendancePin] = useState("");
  const [verifyingPin, setVerifyingPin] = useState(false);
  const [showAbsentModal, setShowAbsentModal] = useState(false);
  const [showHalfDayModal, setShowHalfDayModal] = useState(false);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [showLeavesModal, setShowLeavesModal] = useState(false);
  const [showReasonModal, setShowReasonModal] = useState(false);
  const [viewReason, setViewReason] = useState<string | null>(null);

  const [absentReason, setAbsentReason] = useState("");
  const [halfDayReason, setHalfDayReason] = useState("");
  const [halfDayUntil, setHalfDayUntil] = useState("");
  const [leaveReason, setLeaveReason] = useState("");
  const [leaveType, setLeaveType] = useState("casual");
  const [leaveDate, setLeaveDate] = useState(getLocalDate());
  const [leaveEndDate, setLeaveEndDate] = useState(getLocalDate());

  const [selectedDate, setSelectedDate] = useState(getLocalDate());
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [showMenu, setShowMenu] = useState(false);

  const [monthlySummary, setMonthlySummary] = useState<MonthlySummary | null>(
    null,
  );
  const [myLeaveRequests, setMyLeaveRequests] = useState<LeaveRequest[]>([]);

  // Late alert state
  const [lateAlert, setLateAlert] = useState<{
    show: boolean;
    minutesLate: number;
  }>({ show: false, minutesLate: 0 });

  const employeeName = localStorage.getItem("employee_name");
  const employeeId = localStorage.getItem("employee_id");
  const profileImg = getMediaUrl(localStorage.getItem("profile_img"));
  const today = getLocalDate();

  const todayRecord = records.find((r) => r.date === today);
  const todayStatus = todayRecord?.status || "";
  const cardStyle = getStatusCardStyle(todayStatus);

  const anyModalOpen =
    showPresentModal ||
    showAbsentModal ||
    showHalfDayModal ||
    showLeaveModal ||
    showLeavesModal ||
    showReasonModal;

  // ── Auto-dismiss alerts ───────────────────────────────────────────────
  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setErrorMessage("");
    setTimeout(() => setSuccessMessage(""), 4000);
  };
  const showError = (msg: string) => {
    setErrorMessage(msg);
    setSuccessMessage("");
    setTimeout(() => setErrorMessage(""), 4000);
  };

  // ── Fetch records ─────────────────────────────────────────────────────
  const fetchRecords = useCallback(async () => {
    try {
      const response = await API.get("/attendance/mark-report/", {
        params: { date: selectedDate, employee_id: employeeId },
      });
      setRecords(response.data.records || []);
      setLoading(false);
    } catch {
      setLoading(false);
    }
  }, [employeeId, selectedDate]);

  // ── Fetch monthly summary ─────────────────────────────────────────────
  const fetchMonthlySummary = useCallback(async () => {
    const now = new Date();
    try {
      const res = await API.get("/attendance/monthly-summary/", {
        params: {
          employee_id: employeeId,
          year: now.getFullYear(),
          month: now.getMonth() + 1,
        },
      });
      if (res.data.success) setMonthlySummary(res.data);
    } catch {
      /* silent */
    }
  }, [employeeId]);

  // ── Fetch leave requests ──────────────────────────────────────────────
  const fetchLeaveRequests = useCallback(async () => {
    try {
      const res = await API.get("/attendance/my-leave-requests/", {
        params: { employee_id: employeeId },
      });
      if (res.data.success) setMyLeaveRequests(res.data.records || []);
    } catch {
      /* silent */
    }
  }, [employeeId]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (
      !token ||
      token === "undefined" ||
      !employeeId ||
      employeeId === "undefined"
    ) {
      localStorage.clear();
      navigate("/", { replace: true });
      return;
    }
    fetchRecords();
    fetchMonthlySummary();
    fetchLeaveRequests();
    const interval = setInterval(fetchRecords, 5000);
    return () => clearInterval(interval);
  }, [
    selectedDate,
    employeeId,
    fetchRecords,
    fetchMonthlySummary,
    fetchLeaveRequests,
    navigate,
  ]);

  // ── Handlers ──────────────────────────────────────────────────────────
  const handleLogout = () => {
    localStorage.clear();
    navigate("/", { replace: true });
  };

  const requireEmployeeId = () => {
    if (!employeeId || employeeId === "undefined") {
      localStorage.clear();
      navigate("/", { replace: true });
      return false;
    }
    return true;
  };

  const markPresent = () => {
    if (!requireEmployeeId()) return;
    setAttendancePin("");
    setShowPresentModal(true);
  };

  const submitPinMarkPresent = async () => {
    if (!requireEmployeeId()) return;
    const trimmedPin = attendancePin.trim();
    if (!trimmedPin) {
      showError("Please enter your attendance PIN or use Face Verification.");
      return;
    }
    setVerifyingPin(true);
    try {
      const location = await getCurrentLocation();
      const res = await API.post("/attendance/mark-present/", {
        employee_id: employeeId,
        pin: trimmedPin,
        ...location,
      });
      showSuccess(res.data.message || "✅ Marked as present");
      setShowPresentModal(false);
      setAttendancePin("");
      if (res.data.is_late && res.data.minutes_late > 0) {
        setLateAlert({ show: true, minutesLate: res.data.minutes_late });
      }
      fetchRecords();
    } catch (err: unknown) {
      showError(getApiError(err, "Failed to mark present"));
    } finally {
      setVerifyingPin(false);
    }
  };

  const markAbsent = async () => {
    if (!requireEmployeeId()) return;
    if (!absentReason.trim()) {
      showError("Please enter reason for absence");
      return;
    }
    try {
      await API.post("/attendance/mark-absent/", {
        employee_id: employeeId,
        reason: absentReason,
      });
      setShowAbsentModal(false);
      setAbsentReason("");
      showSuccess("Marked as absent");
      fetchRecords();
    } catch (err: unknown) {
      showError(getApiError(err, "Failed to mark absent"));
    }
  };

  const markHalfDay = async () => {
    if (!requireEmployeeId()) return;
    if (!halfDayReason.trim() || !halfDayUntil) {
      showError("Please enter half day reason and until time");
      return;
    }
    try {
      const res = await API.post("/attendance/mark-half-day/", {
        employee_id: employeeId,
        reason: halfDayReason,
        half_day_until: halfDayUntil,
      });
      setShowHalfDayModal(false);
      setHalfDayReason("");
      setHalfDayUntil("");
      showSuccess(res.data.message || "Marked as half day");
      fetchRecords();
    } catch (err: unknown) {
      showError(getApiError(err, "Failed to mark half day"));
    }
  };

  const requestLeave = async () => {
    if (!requireEmployeeId()) return;
    if (!leaveReason.trim()) {
      showError("Please enter reason for leave");
      return;
    }
    if (!leaveDate) {
      showError("Please select leave start date");
      return;
    }
    if (leaveEndDate < leaveDate) {
      showError("Leave end date cannot be before the start date");
      return;
    }
    try {
      const res = await API.post("/attendance/request-leave/", {
        employee_id: employeeId,
        reason: leaveReason,
        leave_date: leaveDate,
        leave_end_date: leaveEndDate,
        leave_type: leaveType,
      });
      setShowLeaveModal(false);
      setLeaveReason("");
      setLeaveType("casual");
      setLeaveDate(getLocalDate());
      setLeaveEndDate(getLocalDate());
      showSuccess(res.data.message || "Leave requested");
      fetchRecords();
      fetchLeaveRequests();
    } catch (err: unknown) {
      showError(getApiError(err, "Failed to request leave"));
    }
  };

  const now = new Date();
  const monthLabel = now.toLocaleString("en-IN", {
    month: "long",
    year: "numeric",
  });

  // ── Render ────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-transparent px-4 pt-5 sm:px-5 lg:px-6">
      {/* LATE ALERT BANNER */}
      {lateAlert.show && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-yellow-500/95 text-slate-900 px-6 py-3 flex items-center justify-between shadow-xl">
          <div className="flex items-center gap-3">
            <span className="text-2xl">⚠️</span>
            <div>
              <p className="font-bold">You checked in late!</p>
              <p className="text-sm">
                {lateAlert.minutesLate} minutes late today. Please be on time
                tomorrow.
              </p>
            </div>
          </div>
          <Button
            text="✕ "
            onClick={() => setLateAlert({ show: false, minutesLate: 0 })}
            className="text-slate-900 font-bold text-xl hover:opacity-70 cursor-pointer"
          />
        </div>
      )}

      {/* SUCCESS / ERROR TOASTS */}
      {successMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 bg-emerald-500/15 backdrop-blur-2xl border border-emerald-400/35 text-emerald-200 px-5 py-3.5 rounded-2xl text-sm font-semibold shadow-2xl shadow-emerald-950/50">
          <CheckCircle2 size={18} className="text-emerald-300 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 bg-rose-500/15 backdrop-blur-2xl border border-rose-400/35 text-rose-200 px-5 py-3.5 rounded-2xl text-sm font-semibold shadow-2xl shadow-rose-950/50">
          <XCircle size={18} className="text-rose-300 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <aside className="group hidden lg:flex items-start fixed left-3 top-4 bottom-4 z-30 w-20 hover:w-68 flex-col rounded-4xl border border-white/15 bg-linear-to-b from-slate-900/95 via-slate-900/90 to-slate-950/95 p-3 shadow-2xl shadow-black/60 backdrop-blur-2xl transition-all duration-300 ease-out overflow-hidden">
        {/* Profile Header */}
        <div className="mb-4 flex w-full items-center gap-3 border-b border-white/10 pb-4 px-1">
          <div className="relative h-11 w-11 shrink-0">
            <div className="h-11 w-11 overflow-hidden rounded-2xl border border-cyan-400/30 bg-slate-800 shadow-lg shadow-cyan-500/10">
              {profileImg ? (
                <button onClick={() => navigate("/profile")} className="h-full w-full cursor-pointer">
                  <img
                    src={profileImg}
                    alt={employeeName || "Employee"}
                    className="h-full w-full object-cover"
                  />
                </button>
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-blue-500 to-cyan-400 font-bold text-white">
                  {employeeName?.charAt(0) || "E"}
                </div>
              )}
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-slate-900 bg-emerald-400" />
          </div>
          <div className="min-w-0 w-0 overflow-hidden opacity-0 transition-all duration-300 group-hover:w-auto group-hover:opacity-100">
            <p className="truncate font-bold text-sm text-white">{employeeName}</p>
            <p className="truncate text-[11px] font-mono text-cyan-300/80">{employeeId}</p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-2.5 w-full">
          {[
            {
              icon: <LayoutDashboard size={19} />,
              label: "Dashboard",
              action: () => window.scrollTo({ top: 0, behavior: "smooth" }),
              tone: "border-cyan-400/25 bg-cyan-500/15 text-cyan-200 hover:border-cyan-400/50 hover:bg-cyan-500/25",
              iconTone: "bg-cyan-500/20 text-cyan-300",
            },
            {
              icon: <UserRoundPen size={19} />,
              label: "Profile",
              action: () => navigate("/profile"),
              tone: "border-white/10 bg-white/[0.04] text-slate-200 hover:border-blue-400/40 hover:bg-blue-500/15 hover:text-white",
              iconTone: "bg-blue-500/20 text-blue-300",
            },
            {
              icon: <CalendarDays size={19} />,
              label: "My Leaves",
              action: () => setShowLeavesModal(true),
              tone: "border-white/10 bg-white/[0.04] text-slate-200 hover:border-purple-400/40 hover:bg-purple-500/15 hover:text-white",
              iconTone: "bg-purple-500/20 text-purple-300",
            },
            {
              icon: <CalendarPlus size={19} />,
              label: "Request Leave",
              action: () => setShowLeaveModal(true),
              tone: "border-white/10 bg-white/[0.04] text-slate-200 hover:border-violet-400/40 hover:bg-violet-500/15 hover:text-white",
              iconTone: "bg-violet-500/20 text-violet-300",
            },
            {
              icon: <Users size={19} />,
              label: "Teams",
              action: () => navigate("/teams"),
              tone: "border-white/10 bg-white/[0.04] text-slate-200 hover:border-emerald-400/40 hover:bg-emerald-500/15 hover:text-white",
              iconTone: "bg-emerald-500/20 text-emerald-300",
            },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.action}
              className={`flex h-12 w-full cursor-pointer items-center justify-center group-hover:justify-start gap-0 group-hover:gap-3 rounded-2xl border p-1.5 text-sm font-medium transition-all duration-200 ${item.tone}`}
              title={item.label}
            >
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${item.iconTone}`}>
                {item.icon}
              </span>
              <span className="w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-300 group-hover:w-auto group-hover:opacity-100">
                {item.label}
              </span>
            </button>
          ))}
        </nav>

        {/* Logout */}
        <div className="mt-3 w-full border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex h-12 w-full cursor-pointer items-center justify-center group-hover:justify-start gap-0 group-hover:gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/15 p-1.5 text-sm font-semibold text-rose-200 transition hover:border-rose-400/50 hover:bg-rose-500/25"
            title="Logout"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-rose-500/20 text-rose-300">
              <LogOut size={19} />
            </span>
            <span className="w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-300 group-hover:w-auto group-hover:opacity-100">
              Logout
            </span>
          </button>
        </div>
      </aside>

      <div
        className={`max-w-8xl mx-auto transition-all duration-300 lg:ml-24 ${anyModalOpen ? "blur-sm pointer-events-none select-none" : ""}`}
      >
        {/* WELCOME CARD WITH 3D CLOCK */}
        <div className="relative overflow-hidden bg-linear-to-r from-white/8 via-white/5 to-cyan-500/10 backdrop-blur-xl border border-white/15 rounded-4xl px-6 py-5 shadow-2xl mb-4">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-cyan-500/15 blur-2xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-cyan-400/30 bg-slate-800 shadow-lg shadow-cyan-500/15">
                {profileImg ? (
                  <button onClick={() => navigate("/profile")} className="h-full w-full cursor-pointer">
                    <img
                      src={profileImg}
                      alt={employeeName || "Employee"}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-blue-500 to-cyan-400 text-lg font-bold text-white">
                    {employeeName?.charAt(0) || "E"}
                  </div>
                )}
              </div>
              <div className="text-left">
                <span className="inline-block rounded-full border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                  Welcome Back
                </span>
                <h2 className="mt-1 text-xl sm:text-2xl font-bold bg-linear-to-r from-white via-blue-200 to-cyan-300 bg-clip-text text-transparent">
                  {employeeName}
                </h2>
                {employeeId && (
                  <p className="text-xs text-slate-400 mt-0.5 font-mono">{employeeId}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Clock3D />
              <div className="flex justify-end lg:hidden">
                <button
                  onClick={() => setShowMenu(!showMenu)}
                  className="bg-white/10 border border-white/10 text-white px-3 flex justify-center py-3 rounded-xl backdrop-blur-lg transition-all duration-300 cursor-pointer"
                >
                  <span
                    className={`inline-block transition-transform duration-300 ${showMenu ? "rotate-180" : "rotate-0"
                      }`}
                  >
                    <Menu />
                  </span>
                </button>
              </div>
            </div>

            <div
              className={`flex flex-wrap justify-center gap-3 overflow-hidden transition-all duration-500 ease-in-out lg:hidden ${showMenu ? "max-h-125 opacity-100 mt-4" : "max-h-0 opacity-0"
                }`}
            >
              <Button
                text="Check Out"
                onClick={() => navigate("/check-out")}
                className="bg-blue-600 text-white cursor-pointer p-4"
              />
              <Button
                text="Half Day"
                onClick={() => setShowHalfDayModal(true)}
                className="bg-orange-600 text-white cursor-pointer p-4"
              />
              <Button
                text="My Leaves"
                onClick={() => setShowLeavesModal(true)}
                className="bg-purple-600 text-white p-4"
              />
              <Button
                text="Profile"
                onClick={() => navigate("/profile")}
                className="bg-slate-700 text-white p-4"
              />
              <Button
                text="Teams"
                onClick={() => navigate("/teams")}
                className="bg-emerald-600 text-white p-4"
              />
              <Button
                text="Logout"
                onClick={handleLogout}
                className="bg-red-600 text-white p-4"
              />
            </div>
          </div>
        </div>

        {/* MARK ATTENDANCE SECTION WITH 4 PROFESSIONAL ACTION CARDS */}
        <div className="mb-4 relative overflow-hidden bg-linear-to-br from-white/8 via-white/5 to-slate-900/60 backdrop-blur-xl border border-white/15 rounded-4xl p-6 shadow-2xl">
          <div className="pointer-events-none absolute -left-12 -bottom-12 h-40 w-40 rounded-full bg-blue-500/10 blur-2xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white mt-1.5 capitalize">
                {todayRecord
                  ? `Today's Status: ${todayStatus.replace("_", " ")}`
                  : "Mark Your Attendance for Today"}
              </h2>
              <p className="text-sm text-slate-400 mt-0.5">
                {todayRecord
                  ? "You can still request leave or update half-day if needed."
                  : "Select an action card below to record today's attendance."}
              </p>
            </div>

            <span
              className={`rounded-2xl border px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider ${todayRecord
                ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
                : "border-amber-400/30 bg-amber-500/15 text-amber-300"
                }`}
            >
              {todayRecord ? "Recorded Today" : "Action Needed"}
            </span>
          </div>

          <div className="relative grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              {
                title: "Present",
                subtitle: "Face scan or PIN check-in",
                icon: <CheckCircle2 size={24} />,
                onClick: markPresent,
                cardBg:
                  "from-emerald-500/15 via-green-500/10 to-slate-900/60 border-emerald-400/25 hover:border-emerald-400/60 hover:shadow-emerald-500/20",
                iconBg: "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30",
                accentText: "text-emerald-300",
              },
              {
                title: "Absent",
                subtitle: "Submit absence reason",
                icon: <XCircle size={24} />,
                onClick: () => setShowAbsentModal(true),
                cardBg:
                  "from-rose-500/15 via-red-500/10 to-slate-900/60 border-rose-400/25 hover:border-rose-400/60 hover:shadow-rose-500/20",
                iconBg: "bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/30",
                accentText: "text-rose-300",
              },
              {
                title: "Half Day",
                subtitle: "Set early leave time",
                icon: <Clock3 size={24} />,
                onClick: () => setShowHalfDayModal(true),
                cardBg:
                  "from-amber-500/15 via-orange-500/10 to-slate-900/60 border-amber-400/25 hover:border-amber-400/60 hover:shadow-amber-500/20",
                iconBg: "bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/30",
                accentText: "text-amber-300",
              },
              {
                title: "Leave",
                subtitle: "Request casual or sick leave",
                icon: <CalendarPlus size={24} />,
                onClick: () => setShowLeaveModal(true),
                cardBg:
                  "from-violet-500/15 via-purple-500/10 to-slate-900/60 border-violet-400/25 hover:border-violet-400/60 hover:shadow-violet-500/20",
                iconBg: "bg-violet-500/20 text-violet-300 ring-1 ring-violet-400/30",
                accentText: "text-violet-300",
              },
            ].map((card) => {
              const isDisabled = card.title !== "Leave" && Boolean(todayRecord);
              return (
                <button
                  key={card.title}
                  type="button"
                  disabled={isDisabled}
                  onClick={card.onClick}
                  className={`group relative flex items-center justify-between gap-4 rounded-3xl border bg-linear-to-br p-5 text-left shadow-lg transition-all duration-200 ${isDisabled
                    ? "opacity-45 cursor-not-allowed"
                    : "hover:-translate-y-0.5 hover:shadow-xl cursor-pointer"
                    } ${card.cardBg}`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-transform duration-200 ${isDisabled ? "" : "group-hover:scale-105"
                        } ${card.iconBg}`}
                    >
                      {card.icon}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base sm:text-lg font-bold text-white">
                        {card.title}
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5 truncate">
                        {isDisabled ? "Already marked today" : card.subtitle}
                      </p>
                    </div>
                  </div>
                  <ArrowRight
                    size={18}
                    className={`shrink-0 opacity-60 transition-transform duration-200 ${isDisabled ? "" : "group-hover:translate-x-1 group-hover:opacity-100"
                      } ${card.accentText}`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* TOP CARDS */}
        <div className="relative z-20 grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div className="relative rounded-3xl border border-white/15 bg-linear-to-br from-white/8 via-white/5 to-slate-900/60 p-5 shadow-xl backdrop-blur-xl transition-all duration-200 hover:border-cyan-400/35">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                  Selected Date
                </p>
                <p className="text-xs text-slate-500 mt-0.5">Filter attendance log</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/30">
                <CalendarDays size={19} />
              </div>
            </div>
            <StylishDatePicker
              value={selectedDate}
              max={today}
              onChange={(date) => setSelectedDate(date > today ? today : date)}
            />
          </div>

          <div
            className={`relative overflow-hidden rounded-3xl border bg-linear-to-br ${cardStyle.bg} via-slate-900/60 ${cardStyle.border} p-5 shadow-xl backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className={`text-[11px] font-semibold uppercase tracking-widest ${cardStyle.text}`}>
                  Today&apos;s Status
                </p>
                <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-white capitalize">
                  {todayStatus ? todayStatus.replace("_", " ") : "Not Marked"}
                </h2>
                <p className="mt-1.5 text-xs text-slate-400">
                  {todayRecord?.check_in && todayRecord.check_in !== "--"
                    ? `Checked in at ${todayRecord.check_in}`
                    : "Current daily attendance status"}
                </p>
              </div>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15 text-xl shadow-inner">
                {cardStyle.icon}
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-3xl border border-cyan-400/25 bg-linear-to-br from-blue-500/15 via-cyan-500/10 to-slate-900/60 p-5 shadow-xl backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-400/50">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-cyan-300">
                  Working Hours
                </p>
                <h2 className="mt-2 text-2xl sm:text-3xl font-bold font-mono text-white">
                  {todayRecord?.duration || "--"}
                </h2>
                <p className="mt-1.5 text-xs text-slate-400">
                  {todayRecord?.check_out && todayRecord.check_out !== "--"
                    ? `Checked out at ${todayRecord.check_out}`
                    : "Logged shift duration"}
                </p>
              </div>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/30 shadow-inner">
                <Clock3 size={22} />
              </div>
            </div>
          </div>
        </div>

        {/* TABLE */}
        <div
          id="attendance-records-section"
          className="relative overflow-hidden bg-linear-to-br from-white/8 via-white/5 to-slate-900/60 backdrop-blur-xl rounded-4xl shadow-2xl border border-white/15"
        >
          <div className="p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl text-white font-bold mt-1.5">
                Attendance Records
              </h2>
              <p className="text-sm text-slate-400 mt-0.5">
                Your daily attendance history
              </p>
            </div>
            <div className="inline-flex items-center gap-2 self-start md:self-auto bg-slate-900/80 border border-white/10 px-4 py-2.5 rounded-2xl text-slate-300 text-xs font-semibold uppercase tracking-wider shadow-inner">
              <span>Total Records</span>
              <span className="rounded-lg bg-cyan-500/20 px-2.5 py-0.5 text-sm font-bold text-cyan-300">
                {records.length}
              </span>
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center border-t border-white/10">
              <div className="animate-spin rounded-full h-12 w-12 border-2 border-cyan-400/20 border-t-cyan-400 mx-auto" />
              <p className="text-slate-400 mt-4 text-sm font-medium">Loading records...</p>
            </div>
          ) : records.length === 0 ? (
            <div className="p-12 text-center border-t border-white/10">
              <div className="text-5xl mb-3">📭</div>
              <p className="text-slate-200 text-lg font-semibold">
                No attendance records
              </p>
              <p className="text-slate-500 mt-1 text-sm">
                No attendance found for selected date
              </p>
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <Table
                headers={[
                  "Profile",
                  "Employee",
                  "ID",
                  "Check In",
                  "Check Out",
                  "Duration",
                  "Status",
                  "Reason",
                  "Date",
                  "CV",
                ]}
              >
                {records.map((record, idx) => (
                  <tr
                    key={idx}
                    className="hover:bg-white/[0.04] transition-colors duration-150 text-center"
                  >
                    <td className="px-4 py-3.5">
                      <div className="mx-auto h-10 w-10 overflow-hidden rounded-full ring-2 ring-white/10 bg-slate-800 shadow">
                        {record.profile_img ? (
                          <button onClick={() => navigate("/profile")} className="h-full w-full cursor-pointer">
                            <img
                              src={getMediaUrl(record.profile_img)}
                              alt={record.employee_name}
                              className="h-full w-full object-cover"
                            />
                          </button>
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-blue-500 to-cyan-400 text-white font-bold text-sm">
                            {record.employee_name?.charAt(0)}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-center whitespace-nowrap">
                      <p className="text-white font-semibold text-sm">
                        {record.employee_name}
                      </p>
                      <p className="text-[11px] text-slate-400">Employee</p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="inline-block rounded-lg border border-white/10 bg-slate-900/75 px-2.5 py-1 text-xs font-mono font-medium text-slate-300">
                        {record.employee_id}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="inline-block rounded-xl border border-emerald-400/25 bg-emerald-500/15 px-3 py-1 font-mono text-xs font-semibold text-emerald-300">
                        {record.check_in}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="inline-block rounded-xl border border-rose-400/25 bg-rose-500/15 px-3 py-1 font-mono text-xs font-semibold text-rose-300">
                        {record.check_out}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap font-mono text-xs font-semibold text-cyan-200">
                      {record.duration}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-block rounded-full border border-white/10 px-3 py-1 text-xs font-semibold capitalize ${getStatusBadgeClass(record.status)}`}
                      >
                        {record.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      {record.reason && record.reason !== "--" ? (
                        <button
                          onClick={() => {
                            setViewReason(record.reason ?? null);
                            setShowReasonModal(true);
                          }}
                          className="mx-auto max-w-32 truncate block rounded-xl border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300 hover:border-cyan-400/40 hover:text-cyan-300 transition cursor-pointer"
                        >
                          {record.reason}
                        </button>
                      ) : (
                        <span className="text-slate-600 text-xs">--</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap font-mono text-xs text-slate-400">
                      {record.date}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {record.cv_file ? (
                        <a
                          href={getMediaUrl(record.cv_file)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-block rounded-xl border border-blue-400/25 bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-300 hover:bg-blue-500/25 transition"
                        >
                          View CV
                        </a>
                      ) : (
                        <span className="text-slate-600 text-xs">--</span>
                      )}
                    </td>
                  </tr>
                ))}
              </Table>
            </div>
          )}
        </div>{monthlySummary && (
          <div className="mt-4 mb-16 relative overflow-hidden bg-linear-to-br from-white/8 via-white/5 to-slate-900/60 backdrop-blur-xl rounded-4xl shadow-2xl border border-white/15 p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="inline-block rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-widest text-cyan-300">
                  Monthly Overview
                </span>
                <h3 className="text-2xl font-bold text-white mt-1.5">
                  Monthly Summary
                </h3>
                <p className="text-sm text-slate-400 mt-0.5">
                  Attendance breakdown for {monthLabel}
                </p>
              </div>
              <span className="rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                {monthLabel}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {[
                {
                  label: "Present Days",
                  value: monthlySummary.present_count,
                  color: "text-emerald-300",
                  bg: "from-emerald-500/15 via-green-500/10 to-slate-900/60 border-emerald-400/25",
                  iconBg: "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30",
                  icon: <CheckCircle2 size={18} />,
                },
                {
                  label: "Late Arrivals",
                  value: monthlySummary.late_count,
                  color: "text-amber-300",
                  bg: "from-amber-500/15 via-yellow-500/10 to-slate-900/60 border-amber-400/25",
                  iconBg: "bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/30",
                  icon: <TriangleAlert size={18} />,
                },
                {
                  label: "Absent Days",
                  value: monthlySummary.absent_count,
                  color: "text-rose-300",
                  bg: "from-rose-500/15 via-red-500/10 to-slate-900/60 border-rose-400/25",
                  iconBg: "bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/30",
                  icon: <XCircle size={18} />,
                },
                {
                  label: "Half Days",
                  value: monthlySummary.half_day_count,
                  color: "text-orange-300",
                  bg: "from-orange-500/15 via-amber-500/10 to-slate-900/60 border-orange-400/25",
                  iconBg: "bg-orange-500/20 text-orange-300 ring-1 ring-orange-400/30",
                  icon: <Clock3 size={18} />,
                },
                {
                  label: "Leave Days",
                  value: monthlySummary.leave_count,
                  color: "text-violet-300",
                  bg: "from-violet-500/15 via-purple-500/10 to-slate-900/60 border-violet-400/25",
                  iconBg: "bg-violet-500/20 text-violet-300 ring-1 ring-violet-400/30",
                  icon: <CalendarDays size={18} />,
                },
                {
                  label: "Total Hours",
                  value: monthlySummary.total_working_hours,
                  color: "text-cyan-300",
                  bg: "from-cyan-500/15 via-blue-500/10 to-slate-900/60 border-cyan-400/25",
                  iconBg: "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/30",
                  icon: <Timer size={18} />,
                },
              ].map(({ label, value, color, bg, iconBg, icon }) => (
                <div
                  key={label}
                  className={`rounded-3xl border bg-linear-to-br p-4 shadow-lg transition-all duration-200 hover:-translate-y-0.5 ${bg}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {label}
                    </p>
                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
                      {icon}
                    </div>
                  </div>
                  <p className={`mt-3 text-2xl sm:text-3xl font-bold font-mono ${color}`}>
                    {value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── PRESENT VERIFICATION MODAL ── */}
      {showPresentModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-5">
          <div className="bg-[#111827] border border-white/10 rounded-4xl p-8 w-full max-w-md shadow-2xl">
            <div className="w-16 h-16 rounded-3xl bg-green-500/20 border border-green-500/30 flex items-center justify-center text-green-300 mx-auto mb-5">
              <ScanFace size={32} />
            </div>
            <h2 className="text-2xl text-white font-bold text-center mb-2">
              Verify to Mark Present
            </h2>
            <p className="text-slate-400 text-center text-sm mb-6">
              Use Face Verification or enter your Attendance PIN
            </p>

            <button
              type="button"
              onClick={() => {
                setShowPresentModal(false);
                navigate("/verify-face");
              }}
              className="w-full flex items-center justify-center gap-2 bg-linear-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white py-3.5 rounded-2xl font-semibold cursor-pointer mb-4"
            >
              <ScanFace size={20} />
              Verify with Face
            </button>

            <div className="relative my-4 flex items-center">
              <div className="grow border-t border-white/10" />
              <span className="mx-3 text-xs uppercase tracking-wider text-slate-500">
                or use PIN
              </span>
              <div className="grow border-t border-white/10" />
            </div>

            <div className="relative mb-4">
              <KeyRound
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={attendancePin}
                onChange={(e) => setAttendancePin(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void submitPinMarkPresent();
                  }
                }}
                placeholder="Enter 4-6 digit attendance PIN"
                className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-slate-900/70 text-white border border-slate-700 focus:border-green-500 outline-none"
              />
            </div>

            <div className="flex gap-3">
              <Button
                text="Cancel"
                onClick={() => {
                  setShowPresentModal(false);
                  setAttendancePin("");
                }}
                className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-3.5 rounded-2xl cursor-pointer"
              />
              <Button
                text={verifyingPin ? "Verifying..." : "Submit PIN"}
                onClick={submitPinMarkPresent}
                disabled={verifyingPin}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3.5 rounded-2xl font-semibold cursor-pointer disabled:opacity-60"
              />
            </div>
          </div>
        </div>
      )}

      {/* ── ABSENT MODAL ── */}
      {showAbsentModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-50 p-4 sm:p-5">
          <div className="relative overflow-hidden bg-linear-to-br from-slate-900/95 via-slate-900/90 to-rose-950/70 border border-white/15 rounded-4xl p-6 sm:p-8 w-full max-w-md shadow-2xl backdrop-blur-2xl">
            <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-rose-500/20 blur-2xl" />

            <div className="relative flex items-start justify-between gap-3 mb-5">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/35">
                  <XCircle size={24} />
                </div>
                <div>
                  <span className="inline-block rounded-full border border-rose-400/25 bg-rose-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-rose-300">
                    Absence Notice
                  </span>
                  <h2 className="text-xl sm:text-2xl text-white font-bold mt-1">
                    Reason for Absence
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAbsentModal(false);
                  setAbsentReason("");
                }}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 block">
              Reason
            </label>
            <textarea
              value={absentReason}
              onChange={(e) => setAbsentReason(e.target.value)}
              placeholder="Briefly explain your reason for absence..."
              className="w-full h-32 p-3.5 rounded-2xl bg-slate-950/75 text-white border border-white/15 focus:border-rose-400 outline-none resize-none text-sm placeholder:text-slate-500"
            />
            <div className="flex gap-3 mt-5">
              <Button
                text="Cancel"
                onClick={() => {
                  setShowAbsentModal(false);
                  setAbsentReason("");
                }}
                className="flex-1 border border-white/10 bg-white/5 hover:bg-white/10 text-slate-200 py-3 rounded-2xl font-semibold transition cursor-pointer"
              />
              <Button
                text="Submit Absence"
                onClick={markAbsent}
                className="flex-1 bg-linear-to-r from-rose-600 to-red-500 hover:from-rose-500 hover:to-red-400 text-white py-3 rounded-2xl font-semibold shadow-lg shadow-rose-500/25 transition cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* ── HALF DAY MODAL ── */}
      {showHalfDayModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-50 p-4 sm:p-5">
          <div className="relative overflow-hidden bg-linear-to-br from-slate-900/95 via-slate-900/90 to-amber-950/65 border border-white/15 rounded-4xl p-6 sm:p-8 w-full max-w-md shadow-2xl backdrop-blur-2xl">
            <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-amber-500/20 blur-2xl" />

            <div className="relative flex items-start justify-between gap-3 mb-5">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/35">
                  <Clock3 size={24} />
                </div>
                <div>
                  <span className="inline-block rounded-full border border-amber-400/25 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-amber-300">
                    Partial Shift
                  </span>
                  <h2 className="text-xl sm:text-2xl text-white font-bold mt-1">
                    Half Day Details
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowHalfDayModal(false);
                  setHalfDayReason("");
                  setHalfDayUntil("");
                }}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 block">
              Half Day Until
            </label>
            <Input
              type="time"
              value={halfDayUntil}
              onChange={(e) => setHalfDayUntil(e.target.value)}
              className="w-full p-3.5 rounded-2xl bg-slate-950/75 text-white border border-white/15 focus:border-amber-400 outline-none mb-4 text-sm"
            />
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 block">
              Reason
            </label>
            <textarea
              value={halfDayReason}
              onChange={(e) => setHalfDayReason(e.target.value)}
              placeholder="Briefly explain your half-day request..."
              className="w-full h-28 p-3.5 rounded-2xl bg-slate-950/75 text-white border border-white/15 focus:border-amber-400 outline-none resize-none text-sm placeholder:text-slate-500"
            />
            <div className="flex gap-3 mt-5">
              <Button
                text="Cancel"
                onClick={() => {
                  setShowHalfDayModal(false);
                  setHalfDayReason("");
                  setHalfDayUntil("");
                }}
                className="flex-1 border border-white/10 bg-white/5 hover:bg-white/10 text-slate-200 py-3 rounded-2xl font-semibold transition cursor-pointer"
              />
              <Button
                text="Submit Half Day"
                onClick={markHalfDay}
                className="flex-1 bg-linear-to-r from-amber-600 to-orange-500 hover:from-amber-500 hover:to-orange-400 text-white py-3 rounded-2xl font-semibold shadow-lg shadow-amber-500/25 transition cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* ── LEAVE REQUEST MODAL ── */}
      {showLeaveModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-50 p-4 sm:p-5">
          <div className="relative overflow-hidden bg-linear-to-br from-slate-900/95 via-slate-900/90 to-violet-950/75 border border-white/15 rounded-4xl p-6 sm:p-8 w-full max-w-lg shadow-2xl backdrop-blur-2xl">
            <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-violet-500/20 blur-2xl" />

            <div className="relative flex items-start justify-between gap-3 mb-6">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-300 ring-1 ring-violet-400/35">
                  <CalendarPlus size={24} />
                </div>
                <div>
                  <span className="inline-block rounded-full border border-violet-400/25 bg-violet-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-violet-300">
                    Leave Application
                  </span>
                  <h2 className="text-xl sm:text-2xl text-white font-bold mt-1">
                    Request Leave
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowLeaveModal(false);
                  setLeaveReason("");
                  setLeaveType("casual");
                }}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 block">
                  Start Date
                </label>
                <Input
                  type="date"
                  value={leaveDate}
                  min={today}
                  onChange={(e) => {
                    setLeaveDate(e.target.value);
                    if (leaveEndDate < e.target.value) setLeaveEndDate(e.target.value);
                  }}
                  className="w-full px-3.5 py-3 rounded-2xl bg-slate-950/75 text-white border border-white/15 focus:border-violet-400 outline-none text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 block">
                  End Date
                </label>
                <Input
                  type="date"
                  value={leaveEndDate}
                  min={leaveDate}
                  onChange={(e) => setLeaveEndDate(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-2xl bg-slate-950/75 text-white border border-white/15 focus:border-violet-400 outline-none text-sm"
                />
              </div>
            </div>

            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2 block">
              Leave Type
            </label>
            <div className="grid grid-cols-3 gap-2.5 mb-4">
              {[
                { v: "casual", l: "Casual", sub: "Personal" },
                { v: "sick", l: "Sick", sub: "Medical" },
                { v: "emergency", l: "Emergency", sub: "Urgent" },
              ].map(({ v, l, sub }) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setLeaveType(v)}
                  className={`py-3 px-2 rounded-2xl text-center border transition cursor-pointer ${leaveType === v
                    ? "bg-linear-to-br from-violet-600/35 to-indigo-600/25 border-violet-400 text-white shadow-lg shadow-violet-500/20"
                    : "bg-slate-950/60 border-white/10 text-slate-400 hover:border-violet-400/40 hover:text-white"
                    }`}
                >
                  <p className="text-sm font-bold">{l}</p>
                  <p className="text-[10px] opacity-70 mt-0.5">{sub}</p>
                </button>
              ))}
            </div>

            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 block">
              Reason
            </label>
            <textarea
              value={leaveReason}
              onChange={(e) => setLeaveReason(e.target.value)}
              placeholder="Briefly explain the reason for your leave..."
              className="w-full h-24 p-3.5 rounded-2xl bg-slate-950/75 text-white border border-white/15 focus:border-violet-400 outline-none resize-none text-sm placeholder:text-slate-500"
            />

            <div className="flex gap-3 mt-5">
              <Button
                text="Cancel"
                onClick={() => {
                  setShowLeaveModal(false);
                  setLeaveReason("");
                  setLeaveType("casual");
                }}
                className="flex-1 border border-white/10 bg-white/5 hover:bg-white/10 text-slate-200 py-3 rounded-2xl font-semibold transition cursor-pointer"
              />
              <Button
                text="Submit Request"
                onClick={requestLeave}
                className="flex-1 bg-linear-to-r from-violet-600 to-indigo-500 hover:from-violet-500 hover:to-indigo-400 text-white py-3 rounded-2xl font-semibold shadow-lg shadow-violet-500/25 transition cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* ── MY LEAVE REQUESTS MODAL ── */}
      {showLeavesModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-50 p-4 sm:p-5">
          <div className="relative overflow-hidden bg-linear-to-br from-slate-900/95 via-slate-900/90 to-purple-950/70 border border-white/15 rounded-4xl p-6 sm:p-8 w-full max-w-xl shadow-2xl backdrop-blur-2xl">
            <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-purple-500/20 blur-2xl" />

            <div className="relative flex items-start justify-between gap-3 mb-6">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-purple-500/20 text-purple-300 ring-1 ring-purple-400/35">
                  <CalendarDays size={24} />
                </div>
                <div>
                  <span className="inline-block rounded-full border border-purple-400/25 bg-purple-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-purple-300">
                    Leave History
                  </span>
                  <h2 className="text-xl sm:text-2xl text-white font-bold mt-1">
                    My Leave Requests
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-xl border border-white/10 bg-slate-950/70 px-3 py-1.5 text-xs font-semibold text-purple-300">
                  {myLeaveRequests.length} total
                </span>
                <button
                  type="button"
                  onClick={() => setShowLeavesModal(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {myLeaveRequests.length === 0 ? (
              <div className="rounded-3xl border border-white/10 bg-slate-950/50 py-10 text-center">
                <CalendarDays size={36} className="mx-auto text-slate-600 mb-3" />
                <p className="text-slate-300 font-semibold">No leave requests yet</p>
                <p className="text-xs text-slate-500 mt-1">
                  Your submitted leave applications will appear here.
                </p>
              </div>
            ) : (
              <div className="pro-chat-scroll space-y-3 max-h-80 pr-1">
                {myLeaveRequests.map((r, i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-white/10 bg-slate-950/65 p-4 transition hover:border-purple-400/35"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-xs font-semibold text-white bg-white/5 border border-white/10 px-2.5 py-1 rounded-lg">
                        {r.date}
                        {r.leave_end_date && r.leave_end_date !== r.date
                          ? ` → ${r.leave_end_date}`
                          : ""}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border border-purple-400/25 bg-purple-500/15 text-purple-300 capitalize">
                          {r.leave_type}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border border-white/10 capitalize ${leaveStatusBadge(r.status)}`}
                        >
                          {leaveStatusLabel(r.status)}
                        </span>
                      </div>
                    </div>
                    <p className="text-slate-300 text-sm leading-relaxed wrap-break-words">
                      {r.reason}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-3 mt-6">
              <Button
                text="Request New Leave"
                onClick={() => {
                  setShowLeavesModal(false);
                  setShowLeaveModal(true);
                }}
                className="flex-1 bg-linear-to-r from-violet-600 to-purple-500 hover:from-violet-500 hover:to-purple-400 text-white py-3 rounded-2xl font-semibold shadow-lg shadow-purple-500/20 transition cursor-pointer"
              />
              <Button
                text="Close"
                onClick={() => setShowLeavesModal(false)}
                className="border border-white/10 bg-white/5 hover:bg-white/10 text-slate-200 px-6 py-3 rounded-2xl font-semibold transition cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* ── REASON MODAL ── */}
      {showReasonModal && viewReason && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-50 p-4 sm:p-5">
          <div className="relative overflow-hidden bg-linear-to-br from-slate-900/95 via-slate-900/90 to-blue-950/65 border border-white/15 rounded-4xl p-6 sm:p-8 w-full max-w-md shadow-2xl backdrop-blur-2xl">
            <div className="flex items-start justify-between gap-3 mb-5">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-500/20 text-blue-300 ring-1 ring-blue-400/35">
                  <CalendarDays size={20} />
                </div>
                <div>
                  <span className="inline-block rounded-full border border-blue-400/25 bg-blue-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-blue-300">
                    Attendance Note
                  </span>
                  <h2 className="text-xl text-white font-bold mt-1">
                    Full Reason
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowReasonModal(false);
                  setViewReason(null);
                }}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="bg-slate-950/75 border border-white/10 rounded-2xl p-4">
              <p className="text-slate-200 text-sm leading-relaxed whitespace-pre-wrap wrap-break-words">
                {viewReason}
              </p>
            </div>
            <Button
              text="Close"
              onClick={() => {
                setShowReasonModal(false);
                setViewReason(null);
              }}
              className="w-full mt-5 border border-white/10 bg-white/5 hover:bg-white/10 text-slate-200 py-3 rounded-2xl font-semibold transition cursor-pointer"
            />
          </div>
        </div>
      )}
    </div>
  );
}
