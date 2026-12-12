// src/pages/AdminAttendanceSheet.tsx
import { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import Button from "../components/Button";
import AdminSidebar from "../components/AdminSidebar";
import StylishDatePicker from "../components/StylishDatePicker";
import axios from "axios";
import {
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Download,
  Eye,
  FileText,
  IdCardLanyard,
  Mail,
  MapPin,
  Menu,
  Search,
  User,
  Users,
  X,
  XCircle,
} from "lucide-react";

interface SheetRecord {
  employee_id: string;
  employee_name: string;
  email: string;
  department: string;
  designation: string;
  date: string;
  status: string;
  check_in: string;
  check_out: string;
  duration: string;
  reason: string;
  half_day_until: string;
  minutes_late: number;
  location_status?: string;
  location_distance_meters?: number;
  location_maps_url?: string;
  profile_img?: string;
  cv_file?: string;
}

interface SheetResponse {
  sheet_name: string;
  date: string;
  total_employees: number;
  present_count: number;
  absent_count: number;
  half_day_count: number;
  not_marked_count: number;
  leave_count: number;
  late_count: number;
  records: SheetRecord[];
}

interface LeaveRequest {
  id: string;
  employee_id: string;
  employee_name: string;
  department: string;
  designation: string;
  profile_img?: string;
  date: string;
  status: string;
  reason: string;
  leave_type: string;
}

type StatusFilter = "all" | "present" | "absent" | "half_day";
type ActiveTab = "attendance" | "leaves";

const getLocalDate = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

const statusClass = (status: string) => {
  switch (status) {
    case "present":
      return "bg-green-500/20 text-green-300";
    case "late":
      return "bg-yellow-500/20 text-yellow-300";
    case "half day":
    case "half_day":
      return "bg-orange-500/20 text-orange-300";
    case "absent":
      return "bg-red-500/20 text-red-300";
    case "leave":
    case "leave_approved":
      return "bg-purple-500/20 text-purple-300";
    case "leave_pending":
      return "bg-slate-500/20 text-slate-300";
    case "leave_rejected":
      return "bg-red-500/20 text-red-300";
    case "not_marked":
      return "bg-slate-600/20 text-slate-400";
    default:
      return "bg-slate-500/20 text-slate-300";
  }
};

const statusLabel = (status: string) =>
  status
    .split("_")
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");

const leaveTypeBadge = (t: string) => {
  switch (t) {
    case "sick":
      return "bg-red-500/20 text-red-300";
    case "emergency":
      return "bg-orange-500/20 text-orange-300";
    default:
      return "bg-blue-500/20 text-blue-300";
  }
};

const leaveTypeIcon = (t: string) => {
  switch (t) {
    case "sick":
      return "🤒";
    case "emergency":
      return "🚨";
    default:
      return "😊";
  }
};

const getMediaUrl = (path?: string | null) => {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return `http://localhost:8000${path.startsWith("/") ? path : `/${path}`}`;
};

export default function AdminAttendanceSheet() {
  const navigate = useNavigate();

  // ── Tab state ──────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState<ActiveTab>("attendance");

  // ── Attendance sheet state ─────────────────────────────────────────────
  const [selectedDate, setSelectedDate] = useState(getLocalDate());
  const [sheet, setSheet] = useState<SheetResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [viewReason, setViewReason] = useState<string | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<SheetRecord | null>(null);

  // ── Leave requests state ───────────────────────────────────────────────
  const [leaveRecords, setLeaveRecords] = useState<LeaveRequest[]>([]);
  const [leaveLoading, setLeaveLoading] = useState(false);
  const [leaveFilter, setLeaveFilter] = useState<
    "leave_pending" | "leave_approved" | "leave_rejected" | "all"
  >("leave_pending");
  const [leaveSearch, setLeaveSearch] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [pendingCount, setPendingCount] = useState(0);

  const [showMenu, setShowMenu] = useState(false);

  const today = getLocalDate();
  const adminName = localStorage.getItem("employee_name") || "Admin";
  const adminRole = (localStorage.getItem("role") || "admin").toUpperCase();
  const adminProfileImg = getMediaUrl(localStorage.getItem("profile_img"));

  // ── Toast helper ───────────────────────────────────────────────────────
  const showToast = (msg: string, ok: boolean) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  // ── Fetch attendance sheet ─────────────────────────────────────────────
  useEffect(() => {
    const fetchSheet = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await API.get("/attendance/admin-sheet/", {
          params: { date: selectedDate },
        });
        setSheet(response.data);
      } catch (err: unknown) {
        if (axios.isAxiosError(err)) {
          setError(
            err.response?.data?.error || "Failed to load attendance sheet",
          );
        } else {
          setError("Failed to load attendance sheet");
        }
      } finally {
        setLoading(false);
      }
    };
    fetchSheet();
  }, [selectedDate]);

  // ── Fetch leave requests ───────────────────────────────────────────────
  const fetchLeaveRequests = useCallback(async () => {
    setLeaveLoading(true);
    try {
      const res = await API.get("/attendance/admin-leave-requests/", {
        params: { status: leaveFilter },
      });
      if (res.data.success) {
        setLeaveRecords(res.data.records || []);
      }
    } catch {
      /* silent */
    } finally {
      setLeaveLoading(false);
    }
  }, [leaveFilter]);

  // Fetch pending count for badge
  const fetchPendingCount = useCallback(async () => {
    try {
      const res = await API.get("/attendance/admin-leave-requests/", {
        params: { status: "leave_pending" },
      });
      if (res.data.success) setPendingCount(res.data.total || 0);
    } catch {
      /* silent */
    }
  }, []);

  useEffect(() => {
    fetchLeaveRequests();
  }, [fetchLeaveRequests]);

  useEffect(() => {
    fetchPendingCount();
    const interval = setInterval(fetchPendingCount, 30000);
    return () => clearInterval(interval);
  }, [fetchPendingCount]);

  useEffect(() => {
    const role = localStorage.getItem("role");
    if (!["admin", "hr"].includes(role || "")) navigate("/", { replace: true });
  }, [navigate]);

  // ── Approve / Reject leave ─────────────────────────────────────────────
  const handleLeaveAction = async (
    recordId: string,
    action: "approve" | "reject",
  ) => {
    setActionLoading(recordId + action);
    try {
      const res = await API.post("/attendance/approve-leave/", {
        record_id: recordId,
        action,
      });
      if (res.data.success) {
        showToast(res.data.message, true);
        fetchLeaveRequests();
        fetchPendingCount();
      } else {
        showToast(res.data.error || "Action failed", false);
      }
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        showToast(err.response?.data?.error || "Action failed", false);
      } else {
        showToast("Action failed", false);
      }
    } finally {
      setActionLoading(null);
    }
  };

  // ── Filtered attendance records ────────────────────────────────────────
  const filteredRecords = useMemo(() => {
    const records = sheet?.records || [];
    const search = searchTerm.trim().toLowerCase();
    return records.filter((record) => {
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "present" &&
          ["present", "late"].includes(record.status)) ||
        (statusFilter === "half_day" &&
          ["half_day", "half day"].includes(record.status)) ||
        (statusFilter === "absent" &&
          ["absent", "leave"].includes(record.status)) ||
        record.status === statusFilter;

      const matchesSearch =
        !search ||
        [
          record.employee_name,
          record.employee_id,
          record.email,
          record.department,
          record.designation,
          record.status,
          record.reason,
        ]
          .join(" ")
          .toLowerCase()
          .includes(search);

      return matchesStatus && matchesSearch;
    });
  }, [sheet, searchTerm, statusFilter]);

  // ── Filtered leave records ─────────────────────────────────────────────
  const filteredLeaves = useMemo(() => {
    const search = leaveSearch.trim().toLowerCase();
    if (!search) return leaveRecords;
    return leaveRecords.filter((r) =>
      [
        r.employee_name,
        r.employee_id,
        r.department,
        r.date,
        r.leave_type,
        r.reason,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search),
    );
  }, [leaveRecords, leaveSearch]);

  const handleLogout = () => {
    localStorage.clear();
    navigate("/", { replace: true });
    window.history.pushState(null, "", "/");
  };

  const exportCsv = useCallback(async () => {
    try {
      const res = await API.get("/attendance/export-csv/", {
        params: { date: selectedDate },
        responseType: "blob",
      });
      const blob = new Blob([res.data], { type: "text/csv;charset=utf-8;" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      const disposition = res.headers?.["content-disposition"] as
        | string
        | undefined;
      const match = disposition?.match(/filename="?([^"]+)"?/i);
      link.href = url;
      link.setAttribute(
        "download",
        match?.[1] || `attendance_${selectedDate}.csv`,
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showToast(`CSV exported for ${selectedDate}`, true);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const parsed = JSON.parse(text);
          showToast(parsed.error || parsed.detail || "Failed to export CSV", false);
          return;
        } catch {
          // ignore blob parse error
        }
      }
      showToast("Failed to export CSV", false);
    }
  }, [selectedDate, showToast]);

  const sidebarItems = useMemo(
    () => [
      {
        icon: <ClipboardList size={18} />,
        label: "Attendance Sheet",
        onClick: () => setActiveTab("attendance"),
        active: activeTab === "attendance",
        tone: "bg-cyan-600/90 hover:bg-cyan-600",
      },
      {
        icon: <CalendarDays size={18} />,
        label: "Leave Requests",
        onClick: () => setActiveTab("leaves"),
        active: activeTab === "leaves",
        badge: pendingCount,
        tone: "bg-purple-600/90 hover:bg-purple-600",
      },
      {
        icon: <User size={18} />,
        label: "Profile",
        onClick: () => navigate("/admin-profile"),
        tone: "bg-slate-700/80 hover:bg-slate-600",
      },
      {
        icon: <Download size={18} />,
        label: "Download CSV",
        onClick: exportCsv,
        tone: "bg-green-600/90 hover:bg-green-600",
      },
      {
        icon: <ChartNoAxesCombined size={18} />,
        label: "Analytics",
        onClick: () => navigate("/admin-analytics"),
        tone: "bg-indigo-600/90 hover:bg-indigo-600",
      },
      {
        icon: <IdCardLanyard size={18} />,
        label: "Employees",
        onClick: () => navigate("/admin-employees"),
        tone: "bg-blue-600/90 hover:bg-blue-600",
      },
    ],
    [navigate, exportCsv, activeTab, pendingCount],
  );

  return (
    <>
      <div className="min-h-screen bg-transparent px-3 py-5 pb-24 sm:px-5 lg:px-8 lg:pb-8">
        {/* TOAST */}
        {toast && (
          <div
            className={`fixed top-5 left-1/2 -translate-x-1/2 z-50 px-6 py-4 rounded-2xl text-sm font-semibold shadow-xl border transition-all ${toast.ok
              ? "bg-green-500/15 border-green-500/30 text-green-300"
              : "bg-red-500/15 border-red-500/30 text-red-300"
              }`}
          >
            {toast.msg}
          </div>
        )}

        <AdminSidebar
          items={sidebarItems}
          onLogout={handleLogout}
          mobileOpen={showMenu}
          onMobileClose={() => setShowMenu(false)}
          adminName={adminName}
          adminRole={adminRole}
          profileImg={adminProfileImg}
        />

        <div className="mx-auto max-w-[1600px] transition-all duration-500 ease-out lg:ml-[88px]">
          <div>
            {/* HEADER */}
            <div className="relative z-20 mb-5 flex flex-col gap-4 rounded-4xl border border-white/15 bg-linear-to-r from-white/8 via-white/5 to-indigo-500/10 px-5 py-5 shadow-2xl backdrop-blur-2xl sm:px-6 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => setShowMenu(true)}
                  className="rounded-xl border border-white/15 bg-white/10 p-2.5 text-white transition hover:bg-white/15 lg:hidden cursor-pointer"
                  aria-label="Open menu"
                >
                  <Menu size={22} />
                </button>
                <div>
                  <span className="inline-block rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-indigo-300">
                    Admin Console
                  </span>
                  <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
                    Admin Dashboard
                  </h1>
                  <p className="mt-0.5 text-xs sm:text-sm text-slate-400">
                    Manage daily attendance and employee leave requests
                  </p>
                </div>
              </div>
              <div className="flex justify-center md:justify-end">
                {activeTab === "attendance" && (
                  <div className="w-full sm:w-56">
                    <StylishDatePicker
                      value={selectedDate}
                      max={today}
                      onChange={(date) =>
                        setSelectedDate(date > today ? today : date)
                      }
                    />
                  </div>
                )}
              </div>
            </div>

            {activeTab === "attendance" && (
              <>
                {error && (
                  <div className="bg-rose-500/15 border border-rose-500/35 text-rose-300 p-4 rounded-2xl mb-5 text-sm">
                    {error}
                  </div>
                )}

                {/* Summary cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  {[
                    {
                      filter: "all",
                      label: "Total Employees",
                      value: sheet?.total_employees ?? 0,
                      cardBg: "from-white/8 via-white/5 to-slate-900/60 border-white/15",
                      activeRing: "ring-2 ring-cyan-400/50 border-cyan-400/50",
                      iconBg: "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/30",
                      text: "text-cyan-300",
                      icon: <Users size={20} />,
                    },
                    {
                      filter: "present",
                      label: "Present",
                      value: sheet?.present_count ?? 0,
                      cardBg: "from-emerald-500/15 via-green-500/10 to-slate-900/60 border-emerald-400/25",
                      activeRing: "ring-2 ring-emerald-400/60 border-emerald-400",
                      iconBg: "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30",
                      text: "text-emerald-300",
                      icon: <CheckCircle2 size={20} />,
                    },
                    {
                      filter: "absent",
                      label: "Absent",
                      value: sheet?.absent_count ?? 0,
                      cardBg: "from-rose-500/15 via-red-500/10 to-slate-900/60 border-rose-400/25",
                      activeRing: "ring-2 ring-rose-400/60 border-rose-400",
                      iconBg: "bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/30",
                      text: "text-rose-300",
                      icon: <XCircle size={20} />,
                    },
                    {
                      filter: "half_day",
                      label: "Half Day",
                      value: sheet?.half_day_count ?? 0,
                      cardBg: "from-amber-500/15 via-orange-500/10 to-slate-900/60 border-amber-400/25",
                      activeRing: "ring-2 ring-amber-400/60 border-amber-400",
                      iconBg: "bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/30",
                      text: "text-amber-300",
                      icon: <Clock3 size={20} />,
                    },
                  ].map(({ filter, label, value, cardBg, activeRing, iconBg, text, icon }) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setStatusFilter(filter as StatusFilter)}
                      className={`text-left bg-linear-to-br border p-5 rounded-3xl shadow-xl backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 cursor-pointer ${cardBg} ${statusFilter === filter ? activeRing : ""
                        }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className={`text-[11px] font-semibold uppercase tracking-wider ${text}`}>
                          {label}
                        </p>
                        <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${iconBg}`}>
                          {icon}
                        </div>
                      </div>
                      <p className="text-3xl text-white font-bold font-mono mt-3">
                        {value}
                      </p>
                    </button>
                  ))}
                </div>

                {/* Table */}
                <div className="bg-linear-to-br from-white/8 via-white/5 to-slate-900/60 border border-white/15 rounded-4xl shadow-2xl backdrop-blur-2xl overflow-hidden">
                  <div className="p-6 border-b border-white/10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div> 
                      <h2 className="text-xl sm:text-2xl text-white font-bold mt-1">
                        {sheet?.sheet_name || "Attendance Sheet"}
                      </h2>
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
                      <div className="relative w-full sm:w-80">
                        <Search
                          size={17}
                          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          type="search"
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          placeholder="Search employee, ID, department..."
                          className="w-full py-3 pl-11 pr-4 rounded-2xl bg-slate-950/75 text-sm text-white border border-white/15 focus:border-cyan-400 outline-none placeholder:text-slate-500"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={exportCsv}
                        className="inline-flex items-center justify-center gap-2 rounded-2xl border border-emerald-400/30 bg-linear-to-r from-emerald-600/80 to-teal-500/80 px-4 py-3 text-xs font-bold text-white shadow-lg shadow-emerald-500/20 transition hover:from-emerald-500 hover:to-teal-400 cursor-pointer shrink-0"
                      >
                        <Download size={16} />
                        <span>Download CSV</span>
                      </button>
                    </div>
                  </div>

                  {loading ? (
                    <div className="p-12 text-center">
                      <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-cyan-400/20 border-t-cyan-400" />
                      <p className="mt-3 text-sm text-slate-400">Loading attendance sheet...</p>
                    </div>
                  ) : filteredRecords.length === 0 ? (
                    <div className="p-14 text-center">
                      <Users size={38} className="mx-auto text-slate-600 mb-3" />
                      <p className="text-base font-semibold text-slate-300">No records found</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Try adjusting your search or status filter.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
                      {filteredRecords.map((record) => (
                        <div
                          key={record.employee_id}
                          className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/15 bg-slate-950/65 p-5 shadow-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-400/40"
                        >
                          <div>
                            {/* Top: Photo + Name + Status */}
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3.5 min-w-0">
                                <div className="h-13 w-13 shrink-0 overflow-hidden rounded-2xl border border-cyan-400/30 bg-slate-800 shadow-lg">
                                  {record.profile_img ? (
                                    <img
                                      src={getMediaUrl(record.profile_img)}
                                      alt={record.employee_name}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-blue-500 to-cyan-400 text-lg font-bold text-white">
                                      {record.employee_name?.charAt(0)}
                                    </div>
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <h3 className="truncate text-base font-bold text-white">
                                    {record.employee_name}
                                  </h3>
                                  <p className="truncate text-xs text-slate-400">
                                    {record.email}
                                  </p>
                                  <span className="mt-1 inline-block rounded-lg border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[11px] text-cyan-300">
                                    {record.employee_id}
                                  </span>
                                </div>
                              </div>

                              <div className="flex flex-col items-end shrink-0">
                                <span
                                  className={`rounded-full border border-white/10 px-3 py-1 text-xs font-semibold ${statusClass(record.status)}`}
                                >
                                  {statusLabel(record.status)}
                                </span>
                                {record.minutes_late > 0 && (
                                  <span className="mt-1 text-[11px] font-semibold text-amber-300">
                                    {record.minutes_late}m late
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Department & Role */}
                            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs text-slate-300">
                              <Building2 size={14} className="shrink-0 text-cyan-300" />
                              <span className="font-semibold text-white">
                                {record.department || "--"}
                              </span>
                              <span className="text-slate-500">·</span>
                              <span className="truncate text-slate-400">
                                {record.designation || "--"}
                              </span>
                            </div>

                            {/* Check In / Check Out / Duration */}
                            <div className="mt-3 grid grid-cols-3 gap-2">
                              <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/10 p-2.5 text-center">
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300/80">
                                  Check In
                                </p>
                                <p className="mt-1 font-mono text-xs font-bold text-emerald-300">
                                  {record.check_in}
                                </p>
                              </div>
                              <div className="rounded-2xl border border-rose-400/20 bg-rose-500/10 p-2.5 text-center">
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-300/80">
                                  Check Out
                                </p>
                                <p className="mt-1 font-mono text-xs font-bold text-rose-300">
                                  {record.check_out}
                                </p>
                              </div>
                              <div className="rounded-2xl border border-cyan-400/20 bg-cyan-500/10 p-2.5 text-center">
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300/80">
                                  Duration
                                </p>
                                <p className="mt-1 font-mono text-xs font-bold text-cyan-200">
                                  {record.duration}
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Footer: Location, Reason, CV */}
                          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs">
                            <div className="flex items-center gap-1.5">
                              <MapPin size={13} className="text-slate-400 shrink-0" />
                              {record.location_maps_url ? (
                                <a
                                  href={record.location_maps_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="font-semibold text-cyan-300 hover:text-cyan-200"
                                >
                                  {statusLabel(record.location_status || "captured")}
                                  {record.location_distance_meters
                                    ? ` · ${Math.round(record.location_distance_meters)}m`
                                    : ""}
                                </a>
                              ) : (
                                <span className="text-slate-500">
                                  {statusLabel(record.location_status || "not captured")}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              {record.reason && record.reason !== "--" && (
                                <button
                                  type="button"
                                  onClick={() => setViewReason(record.reason)}
                                  className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:border-cyan-400/40 hover:text-cyan-300 transition cursor-pointer"
                                >
                                  Reason
                                </button>
                              )}
                              {record.cv_file && (
                                <a
                                  href={getMediaUrl(record.cv_file)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 rounded-xl border border-blue-400/25 bg-blue-500/15 px-2.5 py-1 text-[11px] font-semibold text-blue-300 hover:bg-blue-500/25 transition"
                                >
                                  <FileText size={12} />
                                  <span>View CV</span>
                                </a>
                              )}
                            </div>
                          </div>

                          {/* Centered View Full Details Button */}
                          <div className="mt-3 flex justify-center">
                            <button
                              type="button"
                              onClick={() => setSelectedRecord(record)}
                              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-cyan-400/30 bg-linear-to-r from-blue-600/25 to-cyan-500/20 px-5 py-2 text-xs font-semibold text-cyan-200 transition hover:border-cyan-400/60 hover:from-blue-600/40 hover:to-cyan-500/35 hover:text-white cursor-pointer"
                            >
                              <Eye size={14} />
                              <span>View Full Details</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ═══════════════════════════════════════════════════════════════
            LEAVE REQUESTS TAB
        ════════════════════════════════════════════════════════════════ */}
            {activeTab === "leaves" && (
              <div className="space-y-6">
                {/* Leave Controls Bar */}
                <div className="rounded-4xl border border-white/15 bg-linear-to-r from-white/8 via-white/5 to-purple-500/10 p-5 shadow-2xl backdrop-blur-2xl">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                      {(
                        [
                          {
                            key: "leave_pending",
                            label: "Pending",
                            icon: <Clock3 size={15} />,
                            activeClass:
                              "border-amber-400/50 bg-linear-to-r from-amber-500/25 to-yellow-500/20 text-amber-200 shadow-lg shadow-amber-500/10",
                          },
                          {
                            key: "leave_approved",
                            label: "Approved",
                            icon: <CheckCircle2 size={15} />,
                            activeClass:
                              "border-emerald-400/50 bg-linear-to-r from-emerald-500/25 to-teal-500/20 text-emerald-200 shadow-lg shadow-emerald-500/10",
                          },
                          {
                            key: "leave_rejected",
                            label: "Rejected",
                            icon: <XCircle size={15} />,
                            activeClass:
                              "border-rose-400/50 bg-linear-to-r from-rose-500/25 to-pink-500/20 text-rose-200 shadow-lg shadow-rose-500/10",
                          },
                          {
                            key: "all",
                            label: "All Requests",
                            icon: <ClipboardList size={15} />,
                            activeClass:
                              "border-purple-400/50 bg-linear-to-r from-violet-500/25 to-purple-500/20 text-purple-200 shadow-lg shadow-purple-500/10",
                          },
                        ] as const
                      ).map(({ key, label, icon, activeClass }) => {
                        const active = leaveFilter === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setLeaveFilter(key)}
                            className={`flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                              active
                                ? activeClass
                                : "border-white/10 bg-slate-950/60 text-slate-400 hover:border-white/25 hover:text-white"
                            }`}
                          >
                            {icon}
                            <span>{label}</span>
                            {key === "leave_pending" && pendingCount > 0 && (
                              <span className="ml-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white shadow">
                                {pendingCount > 9 ? "9+" : pendingCount}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="relative w-full sm:w-80">
                        <Search
                          size={16}
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          type="search"
                          value={leaveSearch}
                          onChange={(e) => setLeaveSearch(e.target.value)}
                          placeholder="Search name, ID, department, date..."
                          className="w-full rounded-2xl border border-white/15 bg-slate-950/75 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-400/20"
                        />
                      </div>
                      <span className="rounded-2xl border border-white/10 bg-slate-950/70 px-3.5 py-2.5 font-mono text-xs font-semibold text-slate-300">
                        {filteredLeaves.length}{" "}
                        {filteredLeaves.length === 1 ? "request" : "requests"}
                      </span>
                    </div>
                  </div>
                </div>

                {leaveLoading ? (
                  <div className="rounded-4xl border border-white/15 bg-white/5 p-16 text-center backdrop-blur-xl">
                    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-purple-400/20 border-t-purple-400" />
                    <p className="mt-3 text-sm text-slate-400">
                      Loading leave requests...
                    </p>
                  </div>
                ) : filteredLeaves.length === 0 ? (
                  <div className="rounded-4xl border border-dashed border-white/15 bg-linear-to-br from-white/8 via-white/5 to-slate-900/60 p-14 text-center backdrop-blur-xl">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-purple-400/25 bg-purple-500/15 text-purple-300">
                      <CalendarDays size={26} />
                    </div>
                    <p className="text-lg font-semibold text-white">
                      No leave requests found
                    </p>
                    <p className="mt-1 text-sm text-slate-400">
                      {leaveFilter === "leave_pending"
                        ? "All pending leave requests have been reviewed"
                        : "No records matching your current filter"}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {filteredLeaves.map((record) => {
                      const isPending = record.status === "leave_pending";
                      const isApproved = record.status === "leave_approved";
                      const accentBar = isPending
                        ? "from-amber-400 to-yellow-500"
                        : isApproved
                          ? "from-emerald-400 to-teal-500"
                          : "from-rose-400 to-pink-500";
                      const borderHover = isPending
                        ? "hover:border-amber-400/40"
                        : isApproved
                          ? "hover:border-emerald-400/40"
                          : "hover:border-rose-400/40";

                      return (
                        <div
                          key={record.id}
                          className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/15 bg-linear-to-br from-white/10 via-white/5 to-slate-900/75 p-5 shadow-xl backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl ${borderHover}`}
                        >
                          <div
                            className={`absolute inset-x-0 top-0 h-0.5 bg-linear-to-r opacity-80 ${accentBar}`}
                          />

                          <div>
                            {/* Employee header */}
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-slate-800 shadow-lg">
                                  {record.profile_img ? (
                                    <img
                                      src={getMediaUrl(record.profile_img)}
                                      alt={record.employee_name}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-violet-600 to-indigo-600 text-base font-bold text-white">
                                      {record.employee_name?.charAt(0)}
                                    </div>
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <h3 className="truncate font-bold text-white">
                                    {record.employee_name}
                                  </h3>
                                  <p className="font-mono text-xs text-cyan-300/90">
                                    {record.employee_id}
                                  </p>
                                </div>
                              </div>

                              <span
                                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClass(record.status)}`}
                              >
                                {statusLabel(record.status)}
                              </span>
                            </div>

                            {/* Meta Grid */}
                            <div className="mt-4 grid grid-cols-2 gap-2.5">
                              <div className="rounded-2xl border border-white/10 bg-slate-950/60 px-3 py-2.5">
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                                  Leave Date
                                </p>
                                <p className="mt-0.5 flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-200">
                                  <CalendarDays size={13} className="text-purple-300" />
                                  {record.date}
                                </p>
                              </div>

                              <div className="rounded-2xl border border-white/10 bg-slate-950/60 px-3 py-2.5">
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                                  Leave Type
                                </p>
                                <p className="mt-0.5">
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${leaveTypeBadge(record.leave_type)}`}
                                  >
                                    {leaveTypeIcon(record.leave_type)}{" "}
                                    {record.leave_type || "casual"}
                                  </span>
                                </p>
                              </div>
                            </div>

                            {/* Department */}
                            <div className="mt-2.5 flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-950/45 px-3 py-2 text-xs text-slate-300">
                              <Building2 size={14} className="shrink-0 text-slate-400" />
                              <span className="truncate">
                                {record.department || "--"}
                                {record.designation ? ` · ${record.designation}` : ""}
                              </span>
                            </div>

                            {/* Reason */}
                            <div className="mt-2.5 rounded-2xl border border-white/10 bg-slate-950/45 px-3 py-2.5">
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                                Reason
                              </p>
                              {record.reason && record.reason !== "--" ? (
                                <button
                                  type="button"
                                  onClick={() => setViewReason(record.reason)}
                                  className="mt-1 flex w-full items-center justify-between gap-2 text-left text-xs text-slate-300 transition hover:text-cyan-300 cursor-pointer"
                                  title={record.reason}
                                >
                                  <span className="line-clamp-2">{record.reason}</span>
                                  <Eye size={14} className="shrink-0 text-slate-400" />
                                </button>
                              ) : (
                                <p className="mt-1 text-xs text-slate-500">
                                  No reason provided
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Approve / Reject Actions */}
                          {leaveFilter === "leave_pending" && (
                            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-white/10 pt-4">
                              <button
                                type="button"
                                onClick={() => handleLeaveAction(record.id, "approve")}
                                disabled={!!actionLoading}
                                className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/30 bg-linear-to-r from-emerald-600/90 to-teal-600/90 px-3 py-2 text-xs font-semibold text-white shadow-lg shadow-emerald-500/15 transition hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 cursor-pointer"
                              >
                                <Check size={14} />
                                <span>
                                  {actionLoading === record.id + "approve"
                                    ? "Approving..."
                                    : "Approve"}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleLeaveAction(record.id, "reject")}
                                disabled={!!actionLoading}
                                className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-400/30 bg-linear-to-r from-rose-600/90 to-pink-600/90 px-3 py-2 text-xs font-semibold text-white shadow-lg shadow-rose-500/15 transition hover:from-rose-500 hover:to-pink-500 disabled:opacity-50 cursor-pointer"
                              >
                                <X size={14} />
                                <span>
                                  {actionLoading === record.id + "reject"
                                    ? "Rejecting..."
                                    : "Reject"}
                                </span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* EMPLOYEE FULL DETAILS MODAL */}
        {selectedRecord && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
            <div className="pro-chat-scroll relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-4xl border border-white/15 bg-linear-to-br from-slate-900/95 via-slate-900/90 to-cyan-950/65 p-6 sm:p-7 shadow-2xl backdrop-blur-2xl">
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="h-18 w-18 shrink-0 overflow-hidden rounded-2xl border-2 border-cyan-400/40 bg-slate-800 shadow-xl shadow-cyan-500/15">
                    {selectedRecord.profile_img ? (
                      <img
                        src={getMediaUrl(selectedRecord.profile_img)}
                        alt={selectedRecord.employee_name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-blue-500 to-cyan-400 text-2xl font-bold text-white">
                        {selectedRecord.employee_name?.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="inline-block rounded-full border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-cyan-300">
                      Employee Attendance Details
                    </span>
                    <h2 className="mt-1 truncate text-2xl font-bold text-white">
                      {selectedRecord.employee_name}
                    </h2>
                    <p className="mt-0.5 truncate font-mono text-xs text-slate-400">
                      {selectedRecord.employee_id} · {selectedRecord.date}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRecord(null)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Time Metrics */}
              <div className="mt-5 grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/10 p-3 text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300/80">
                    Check In
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold text-emerald-300">
                    {selectedRecord.check_in}
                  </p>
                </div>
                <div className="rounded-2xl border border-rose-400/20 bg-rose-500/10 p-3 text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-300/80">
                    Check Out
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold text-rose-300">
                    {selectedRecord.check_out}
                  </p>
                </div>
                <div className="rounded-2xl border border-cyan-400/20 bg-cyan-500/10 p-3 text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300/80">
                    Duration
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold text-cyan-200">
                    {selectedRecord.duration}
                  </p>
                </div>
              </div>

              {/* Detail Grid */}
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/65 p-3.5">
                  <Mail size={16} className="shrink-0 text-blue-300" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Email
                    </p>
                    <p className="truncate text-xs font-semibold text-white">
                      {selectedRecord.email}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/65 p-3.5">
                  <Building2 size={16} className="shrink-0 text-cyan-300" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Department
                    </p>
                    <p className="truncate text-xs font-semibold text-white">
                      {selectedRecord.department || "--"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/65 p-3.5">
                  <BriefcaseBusiness size={16} className="shrink-0 text-violet-300" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Job Role
                    </p>
                    <p className="truncate text-xs font-semibold text-white">
                      {selectedRecord.designation || "--"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/65 p-3.5">
                  <Clock3 size={16} className="shrink-0 text-amber-300" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Status
                    </p>
                    <p className="truncate text-xs font-semibold text-white">
                      {statusLabel(selectedRecord.status)}
                      {selectedRecord.minutes_late > 0
                        ? ` (${selectedRecord.minutes_late}m late)`
                        : ""}
                    </p>
                  </div>
                </div>
              </div>

              {/* Location & Reason */}
              <div className="mt-3 space-y-3">
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/65 p-3.5 text-xs">
                  <span className="flex items-center gap-2 text-slate-400">
                    <MapPin size={15} className="text-cyan-300" />
                    <span>Location</span>
                  </span>
                  {selectedRecord.location_maps_url ? (
                    <a
                      href={selectedRecord.location_maps_url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-cyan-300 hover:text-cyan-200"
                    >
                      {statusLabel(selectedRecord.location_status || "captured")}
                      {selectedRecord.location_distance_meters
                        ? ` · ${Math.round(selectedRecord.location_distance_meters)}m`
                        : ""}
                    </a>
                  ) : (
                    <span className="text-slate-400">
                      {statusLabel(selectedRecord.location_status || "not captured")}
                    </span>
                  )}
                </div>

                {selectedRecord.reason && selectedRecord.reason !== "--" && (
                  <div className="rounded-2xl border border-white/10 bg-slate-950/65 p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      Reason
                    </p>
                    <p className="text-xs leading-relaxed text-slate-200 whitespace-pre-wrap wrap-break-words">
                      {selectedRecord.reason}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-white/10 pt-5">
                {selectedRecord.cv_file && (
                  <a
                    href={getMediaUrl(selectedRecord.cv_file)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-2xl border border-blue-400/30 bg-blue-500/15 px-4 py-2.5 text-sm font-semibold text-blue-300 transition hover:bg-blue-500/25"
                  >
                    <FileText size={16} />
                    <span>View CV</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedRecord(null)}
                  className="rounded-2xl bg-linear-to-r from-blue-600 to-cyan-500 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-cyan-500/20 hover:from-blue-500 hover:to-cyan-400 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* REASON MODAL */}
        {viewReason && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-5">
            <div className="bg-[#111827] border border-white/10 rounded-4xl p-8 w-full max-w-md shadow-2xl">
              <div className="w-16 h-16 rounded-3xl bg-blue-500/20 flex items-center justify-center text-3xl mx-auto mb-5">
                📝
              </div>
              <h2 className="text-2xl text-white font-bold text-center mb-4">
                Full Reason
              </h2>
              <div className="bg-slate-900/70 border border-slate-700 rounded-2xl p-4">
                <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-wrap wrap-break-words">
                  {viewReason}
                </p>
              </div>
              <Button
                text="Close"
                onClick={() => setViewReason(null)}
                className="w-full mt-6 bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-2xl font-semibold transition cursor-pointer"
              />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
