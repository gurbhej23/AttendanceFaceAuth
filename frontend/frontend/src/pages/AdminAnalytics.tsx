import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import StylishSelect from "../components/StylishSelect";
import {
  ArrowLeft,
  Building2,
  Calendar,
  ClipboardCheck,
  Clock3,
  PieChart,
  TrendingUp,
  TriangleAlert,
  Users,
} from "lucide-react";

interface AnalyticsData {
  total_employees: number;
  total_records: number;
  total_working_hours: string;
  average_late_minutes: number;
  status_counts: Record<string, number>;
  location_counts: Record<string, number>;
  daily: Array<Record<string, string | number>>;
  departments: Array<{
    department: string;
    employees: number;
    present: number;
    late: number;
    absent: number;
  }>;
  top_late_employees: Array<{
    employee_id: string;
    employee_name: string;
    late_count: number;
    minutes_late: number;
  }>;
}

const STATUS_STYLE: Record<
  string,
  { label: string; dot: string; bar: string; badge: string }
> = {
  present: {
    label: "Present",
    dot: "bg-emerald-400",
    bar: "from-emerald-500 to-teal-400",
    badge: "border-emerald-400/30 bg-emerald-500/15 text-emerald-300",
  },
  absent: {
    label: "Absent",
    dot: "bg-rose-400",
    bar: "from-rose-500 to-pink-500",
    badge: "border-rose-400/30 bg-rose-500/15 text-rose-300",
  },
  half_day: {
    label: "Half Day",
    dot: "bg-amber-400",
    bar: "from-amber-500 to-orange-400",
    badge: "border-amber-400/30 bg-amber-500/15 text-amber-300",
  },
  leave: {
    label: "Leave",
    dot: "bg-violet-400",
    bar: "from-violet-500 to-indigo-400",
    badge: "border-violet-400/30 bg-violet-500/15 text-violet-300",
  },
  leave_approved: {
    label: "Leave Approved",
    dot: "bg-violet-400",
    bar: "from-violet-500 to-purple-400",
    badge: "border-violet-400/30 bg-violet-500/15 text-violet-300",
  },
  leave_pending: {
    label: "Leave Pending",
    dot: "bg-sky-400",
    bar: "from-sky-500 to-cyan-400",
    badge: "border-sky-400/30 bg-sky-500/15 text-sky-300",
  },
  leave_rejected: {
    label: "Leave Rejected",
    dot: "bg-slate-400",
    bar: "from-slate-500 to-slate-400",
    badge: "border-white/15 bg-white/10 text-slate-300",
  },
};

export default function AdminAnalytics() {
  const navigate = useNavigate();
  const now = new Date();
  const currentYear = now.getFullYear();
  const [year, setYear] = useState(String(currentYear));
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const role = localStorage.getItem("role");
    if (!["admin", "hr"].includes(role || "")) navigate("/", { replace: true });
  }, [navigate]);

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await API.get("/attendance/admin-analytics/", {
          params: { year, month },
        });
        setData(res.data);
      } catch {
        setError("Failed to load analytics");
      } finally {
        setLoading(false);
      }
    };
    loadAnalytics();
  }, [year, month]);

  const maxDaily = useMemo(() => {
    if (!data?.daily.length) return 1;
    return Math.max(
      ...data.daily.map(
        (day) =>
          Number(day.present || 0) +
          Number(day.absent || 0) +
          Number(day.half_day || 0) +
          Number(day.leave || 0),
      ),
      1,
    );
  }, [data]);

  const totalStatusCount = useMemo(() => {
    const entries = Object.values(data?.status_counts || {});
    return Math.max(
      entries.reduce((sum, val) => sum + Number(val || 0), 0),
      1,
    );
  }, [data]);

  const monthNames = useMemo(
    () =>
      Array.from({ length: 12 }, (_, index) =>
        new Date(2026, index).toLocaleString("en-IN", { month: "long" }),
      ),
    [],
  );
  const yearOptions = useMemo(
    () =>
      [currentYear - 2, currentYear - 1, currentYear, currentYear + 1].map(
        String,
      ),
    [currentYear],
  );
  const selectedMonthName =
    monthNames[Math.max(0, Number(month) - 1)] || monthNames[0];

  const cards = [
    {
      label: "Total Employees",
      subtitle: "Active roster size",
      value: data?.total_employees ?? 0,
      color: "text-cyan-300",
      bg: "from-cyan-500/15 via-blue-500/10 to-slate-900/70 border-cyan-400/25 hover:border-cyan-400/50",
      accent: "from-cyan-400 to-blue-500",
      iconBg: "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/30",
      icon: <Users size={20} />,
    },
    {
      label: "Total Records",
      subtitle: `${selectedMonthName} entries`,
      value: data?.total_records ?? 0,
      color: "text-emerald-300",
      bg: "from-emerald-500/15 via-green-500/10 to-slate-900/70 border-emerald-400/25 hover:border-emerald-400/50",
      accent: "from-emerald-400 to-teal-500",
      iconBg: "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30",
      icon: <ClipboardCheck size={20} />,
    },
    {
      label: "Work Hours",
      subtitle: "Logged duration",
      value: data?.total_working_hours ?? "0h 0m",
      color: "text-blue-300",
      bg: "from-blue-500/15 via-indigo-500/10 to-slate-900/70 border-blue-400/25 hover:border-blue-400/50",
      accent: "from-blue-400 to-indigo-500",
      iconBg: "bg-blue-500/20 text-blue-300 ring-1 ring-blue-400/30",
      icon: <Clock3 size={20} />,
    },
    {
      label: "Avg Late",
      subtitle: "Per late check-in",
      value: `${data?.average_late_minutes ?? 0}m`,
      color: "text-amber-300",
      bg: "from-amber-500/15 via-yellow-500/10 to-slate-900/70 border-amber-400/25 hover:border-amber-400/50",
      accent: "from-amber-400 to-orange-500",
      iconBg: "bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/30",
      icon: <TriangleAlert size={20} />,
    },
  ];

  return (
    <div className="min-h-screen bg-transparent px-4 py-6 pb-20 sm:px-6">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Top Header */}
        <div className="flex flex-col gap-4 rounded-4xl border border-white/15 bg-linear-to-r from-white/10 via-white/5 to-indigo-500/10 px-6 py-5 shadow-2xl backdrop-blur-2xl md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate("/attendance-sheet")}
              className="flex h-11 shrink-0 items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-slate-200 backdrop-blur-xl transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <ArrowLeft size={18} />
              <span>Dashboard</span>
            </button>
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-indigo-300">
                <Calendar size={11} />
                Admin Insights
              </span>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Attendance Analytics
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="w-44 [&>div]:mt-0">
              <StylishSelect
                value={selectedMonthName}
                options={monthNames}
                onChange={(name) => {
                  const idx = monthNames.indexOf(name);
                  if (idx >= 0) setMonth(String(idx + 1));
                }}
              />
            </div>
            <div className="w-28 [&>div]:mt-0">
              <StylishSelect
                value={year}
                options={yearOptions}
                onChange={(val) => setYear(val)}
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/15 p-4 text-sm text-rose-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-4xl border border-white/15 bg-white/5 p-16 text-center backdrop-blur-xl">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-cyan-400/20 border-t-cyan-400" />
            <p className="mt-3 text-sm text-slate-400">Loading analytics...</p>
          </div>
        ) : (
          <>
            {/* KPI Summary Row */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {cards.map(({ label, subtitle, value, color, bg, accent, iconBg, icon }) => (
                <div
                  key={label}
                  className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border bg-linear-to-br p-5 shadow-xl backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl ${bg}`}
                >
                  <div
                    className={`absolute inset-x-0 top-0 h-0.5 bg-linear-to-r opacity-75 ${accent}`}
                  />
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {label}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
                    </div>
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105 ${iconBg}`}
                    >
                      {icon}
                    </div>
                  </div>
                  <p
                    className={`mt-4 text-3xl font-bold font-mono tracking-tight tabular-nums ${color}`}
                  >
                    {value}
                  </p>
                </div>
              ))}
            </div>

            {/* Middle Row: Daily Trend + Status Mix */}
            <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[1.45fr_1fr]">
              {/* Daily Trend */}
              <div className="flex h-full flex-col rounded-4xl border border-white/15 bg-linear-to-br from-white/10 via-white/5 to-slate-900/70 p-6 shadow-2xl backdrop-blur-2xl">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/30">
                      <TrendingUp size={18} />
                    </span>
                    <div>
                      <h2 className="text-lg font-bold text-white">Daily Trend</h2>
                      <p className="text-xs text-slate-400">
                        Attendance breakdown for {selectedMonthName} {year}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      Present
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-amber-400" />
                      Half Day
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-violet-400" />
                      Leave
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-rose-400" />
                      Absent
                    </span>
                  </div>
                </div>

                <div className="flex-1 space-y-3 max-h-[340px] overflow-y-auto pr-1">
                  {(data?.daily || []).map((day) => {
                    const present = Number(day.present || 0);
                    const halfDay = Number(day.half_day || 0);
                    const leave = Number(day.leave || 0);
                    const absent = Number(day.absent || 0);
                    const total = present + halfDay + leave + absent;
                    const barWidth = Math.max((total / maxDaily) * 100, total > 0 ? 6 : 0);

                    return (
                      <div
                        key={String(day.date)}
                        className="grid grid-cols-[64px_1fr_40px] items-center gap-3 rounded-xl px-2 py-1.5 transition hover:bg-white/5"
                      >
                        <span className="font-mono text-xs font-medium text-slate-300">
                          {String(day.date).slice(5)}
                        </span>
                        <div className="h-3 overflow-hidden rounded-full border border-white/10 bg-slate-950/80">
                          <div
                            className="flex h-full overflow-hidden rounded-full transition-all duration-500"
                            style={{ width: `${barWidth}%` }}
                          >
                            {present > 0 && (
                              <div
                                className="h-full bg-emerald-400"
                                style={{ width: `${(present / total) * 100}%` }}
                                title={`Present: ${present}`}
                              />
                            )}
                            {halfDay > 0 && (
                              <div
                                className="h-full bg-amber-400"
                                style={{ width: `${(halfDay / total) * 100}%` }}
                                title={`Half Day: ${halfDay}`}
                              />
                            )}
                            {leave > 0 && (
                              <div
                                className="h-full bg-violet-400"
                                style={{ width: `${(leave / total) * 100}%` }}
                                title={`Leave: ${leave}`}
                              />
                            )}
                            {absent > 0 && (
                              <div
                                className="h-full bg-rose-400"
                                style={{ width: `${(absent / total) * 100}%` }}
                                title={`Absent: ${absent}`}
                              />
                            )}
                          </div>
                        </div>
                        <span className="text-right font-mono text-xs font-semibold tabular-nums text-slate-300">
                          {total}
                        </span>
                      </div>
                    );
                  })}
                  {(!data?.daily || data.daily.length === 0) && (
                    <div className="flex h-44 items-center justify-center rounded-2xl border border-dashed border-white/10 bg-slate-950/30">
                      <p className="text-sm text-slate-500">
                        No attendance records for {selectedMonthName} {year}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Status Mix */}
              <div className="flex h-full flex-col rounded-4xl border border-white/15 bg-linear-to-br from-white/10 via-white/5 to-slate-900/70 p-6 shadow-2xl backdrop-blur-2xl">
                <div className="mb-5 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-400/30">
                      <PieChart size={18} />
                    </span>
                    <div>
                      <h2 className="text-lg font-bold text-white">Status Mix</h2>
                      <p className="text-xs text-slate-400">
                        Distribution across all logs
                      </p>
                    </div>
                  </div>
                  <span className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-xs font-semibold text-slate-300">
                    {data?.total_records ?? 0} total
                  </span>
                </div>

                <div className="flex-1 space-y-3">
                  {Object.entries(data?.status_counts || {}).map(([status, count]) => {
                    const style = STATUS_STYLE[status] || {
                      label: status.replace(/_/g, " "),
                      dot: "bg-cyan-400",
                      bar: "from-cyan-500 to-blue-500",
                      badge: "border-white/15 bg-white/10 text-slate-200",
                    };
                    const pct = Math.round((Number(count || 0) / totalStatusCount) * 100);

                    return (
                      <div
                        key={status}
                        className="rounded-2xl border border-white/10 bg-slate-950/60 p-3.5 transition hover:border-white/20"
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className={`h-2.5 w-2.5 rounded-full ${style.dot}`} />
                            <span className="text-sm font-medium capitalize text-slate-200">
                              {style.label}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-slate-400">
                              {pct}%
                            </span>
                            <span
                              className={`rounded-lg border px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums ${style.badge}`}
                            >
                              {count}
                            </span>
                          </div>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
                          <div
                            className={`h-full rounded-full bg-linear-to-r transition-all duration-500 ${style.bar}`}
                            style={{ width: `${Math.max(pct, count > 0 ? 4 : 0)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                  {Object.keys(data?.status_counts || {}).length === 0 && (
                    <div className="flex h-44 items-center justify-center rounded-2xl border border-dashed border-white/10 bg-slate-950/30">
                      <p className="text-sm text-slate-500">No status data available</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Row: Departments + Top Late Employees */}
            <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
              {/* Departments */}
              <div className="flex h-full flex-col rounded-4xl border border-white/15 bg-linear-to-br from-white/10 via-white/5 to-slate-900/70 p-6 shadow-2xl backdrop-blur-2xl">
                <div className="mb-5 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-300 ring-1 ring-violet-400/30">
                      <Building2 size={18} />
                    </span>
                    <div>
                      <h2 className="text-lg font-bold text-white">Departments</h2>
                      <p className="text-xs text-slate-400">
                        Attendance summary by team
                      </p>
                    </div>
                  </div>
                  <span className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-xs font-semibold text-slate-300">
                    {data?.departments?.length ?? 0} teams
                  </span>
                </div>

                <div className="flex-1 space-y-3">
                  {(data?.departments || []).map((department) => {
                    const totalDeptLogs =
                      department.present + department.absent;
                    const rate =
                      totalDeptLogs > 0
                        ? Math.round((department.present / totalDeptLogs) * 100)
                        : 0;

                    return (
                      <div
                        key={department.department}
                        className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 transition hover:border-violet-400/30"
                      >
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <p className="font-semibold text-white">
                            {department.department}
                          </p>
                          <span className="rounded-xl border border-cyan-400/25 bg-cyan-500/15 px-2.5 py-0.5 text-xs font-semibold text-cyan-300">
                            {department.employees}{" "}
                            {department.employees === 1 ? "employee" : "employees"}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div className="rounded-xl border border-emerald-400/15 bg-emerald-500/10 px-2.5 py-2">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300/80">
                              Present
                            </p>
                            <p className="mt-0.5 font-mono text-sm font-bold text-emerald-300 tabular-nums">
                              {department.present}
                            </p>
                          </div>
                          <div className="rounded-xl border border-amber-400/15 bg-amber-500/10 px-2.5 py-2">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-300/80">
                              Late
                            </p>
                            <p className="mt-0.5 font-mono text-sm font-bold text-amber-300 tabular-nums">
                              {department.late}
                            </p>
                          </div>
                          <div className="rounded-xl border border-rose-400/15 bg-rose-500/10 px-2.5 py-2">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-300/80">
                              Absent
                            </p>
                            <p className="mt-0.5 font-mono text-sm font-bold text-rose-300 tabular-nums">
                              {department.absent}
                            </p>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/5">
                            <div
                              className="h-full rounded-full bg-linear-to-r from-violet-500 to-cyan-400 transition-all duration-500"
                              style={{ width: `${rate}%` }}
                            />
                          </div>
                          <span className="font-mono text-[11px] font-semibold text-slate-400">
                            {rate}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                  {(!data?.departments || data.departments.length === 0) && (
                    <div className="flex h-40 items-center justify-center rounded-2xl border border-dashed border-white/10 bg-slate-950/30">
                      <p className="text-sm text-slate-500">No department data available</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Top Late Employees */}
              <div className="flex h-full flex-col rounded-4xl border border-white/15 bg-linear-to-br from-white/10 via-white/5 to-slate-900/70 p-6 shadow-2xl backdrop-blur-2xl">
                <div className="mb-5 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/30">
                      <TriangleAlert size={18} />
                    </span>
                    <div>
                      <h2 className="text-lg font-bold text-white">
                        Top Late Employees
                      </h2>
                      <p className="text-xs text-slate-400">
                        Ranked by late arrivals this month
                      </p>
                    </div>
                  </div>
                  <span className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-xs font-semibold text-slate-300">
                    {data?.top_late_employees?.length ?? 0} flagged
                  </span>
                </div>

                <div className="flex-1 space-y-3">
                  {(data?.top_late_employees || []).map((employee, index) => (
                    <div
                      key={employee.employee_id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/60 p-4 transition hover:border-amber-400/30"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/25 bg-amber-500/15 font-mono text-xs font-bold text-amber-300">
                          #{index + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-white">
                            {employee.employee_name}
                          </p>
                          <p className="font-mono text-xs text-slate-400">
                            {employee.employee_id}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-xs font-semibold text-slate-300 tabular-nums">
                          {employee.late_count}x
                        </span>
                        <span className="rounded-xl border border-amber-400/25 bg-amber-500/15 px-3 py-1 font-mono text-xs font-bold text-amber-300 tabular-nums">
                          {employee.minutes_late}m
                        </span>
                      </div>
                    </div>
                  ))}
                  {(!data?.top_late_employees ||
                    data.top_late_employees.length === 0) && (
                    <div className="flex h-40 items-center justify-center rounded-2xl border border-dashed border-white/10 bg-slate-950/30">
                      <p className="text-sm text-slate-500">
                        No late records for {selectedMonthName} {year}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
