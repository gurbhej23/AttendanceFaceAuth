import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import Input from "../components/Input";
import StylishSelect, {
  DEPARTMENT_ROLES,
  DEPARTMENTS,
} from "../components/StylishSelect";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Eye,
  FileText,
  LogOut,
  Mail,
  Pencil,
  Phone,
  Search,
  ShieldUser,
  UserPlus,
  Users,
  X,
} from "lucide-react";

interface Employee {
  employee_id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  department: string;
  designation: string;
  is_active: boolean;
  profile_img: string;
  cv_file: string;
}

const getMediaUrl = (path?: string | null) => {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return `http://localhost:8000${path.startsWith("/") ? path : `/${path}`}`;
};

const getError = (err: unknown, fallback: string) => {
  const e = err as { response?: { data?: { error?: string } } };
  return e.response?.data?.error || fallback;
};

export default function AdminEmployees() {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"active" | "inactive" | "all">("active");
  const [role, setRole] = useState("all");
  const [viewMode, setViewMode] = useState<"employees" | "staff">("employees");
  const [editing, setEditing] = useState<Employee | null>(null);
  const [viewing, setViewing] = useState<Employee | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const loadEmployees = useCallback(async () => {
    try {
      setLoading(true);
      const res = await API.get("/employees/admin-employees/", {
        params: { search, status, role },
      });
      setEmployees(res.data.employees || []);
    } catch (err) {
      showToast(getError(err, "Could not load employees"), false);
    } finally {
      setLoading(false);
    }
  }, [search, status, role]);

  useEffect(() => {
    if (!["admin", "hr"].includes(localStorage.getItem("role") || "")) {
      navigate("/", { replace: true });
      return;
    }
    const timer = setTimeout(loadEmployees, 250);
    return () => clearTimeout(timer);
  }, [loadEmployees, navigate]);

  const stats = useMemo(() => {
    const active = employees.filter((e) => e.is_active).length;
    const staff = employees.filter((e) => e.role !== "employee").length;
    const departments = new Set(employees.map((e) => e.department).filter(Boolean));
    return { active, staff, departments: departments.size };
  }, [employees]);

  const visibleEmployees = useMemo(() => {
    if (viewMode === "staff") {
      return employees.filter((employee) => employee.role !== "employee");
    }
    return employees.filter((employee) => employee.role === "employee");
  }, [employees, viewMode]);

  const updateEmployee = async () => {
    if (!editing) return;
    try {
      const res = await API.post("/employees/admin-update-employee/", editing);
      showToast(res.data.message || "Employee updated");
      setEditing(null);
      loadEmployees();
    } catch (err) {
      showToast(getError(err, "Update failed"), false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent px-4 py-6 text-white">
      {toast && (
        <div
          className={`fixed top-5 left-1/2 z-50 -translate-x-1/2 rounded-2xl border px-5 py-3 text-sm font-semibold shadow-xl ${toast.ok
              ? "border-green-500/30 bg-green-500/15 text-green-300"
              : "border-red-500/30 bg-red-500/15 text-red-300"
            }`}
        >
          {toast.msg}
        </div>
      )}

      <div className="mx-auto max-w-7xl pb-16">
        <header className="mb-6 flex flex-col gap-4 rounded-4xl border border-white/15 bg-linear-to-r from-white/8 via-white/5 to-indigo-500/10 px-6 py-5 shadow-2xl backdrop-blur-2xl md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => navigate("/attendance-sheet")}
              className="flex h-11 items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-slate-200 backdrop-blur-xl transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <span className="inline-block rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-indigo-300">
                Admin Workspace
              </span>
              <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-white">
                Employee Management
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/admin-create-employee")}
              className="inline-flex items-center gap-2 rounded-2xl bg-linear-to-r from-blue-600 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:from-blue-500 hover:to-cyan-400 cursor-pointer"
            >
              <UserPlus size={16} />
              <span>Add Employee</span>
            </button>
            <button
              type="button"
              onClick={() => {
                localStorage.clear();
                navigate("/", { replace: true });
              }}
              className="inline-flex items-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/15 px-4 py-2.5 text-sm font-semibold text-rose-200 transition hover:border-rose-400/50 hover:bg-rose-500/25 cursor-pointer"
            >
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            {
              label: "Visible Employees",
              value: employees.length,
              color: "text-cyan-300",
              bg: "from-cyan-500/15 via-blue-500/10 to-slate-900/60 border-cyan-400/25",
              iconBg: "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/30",
              icon: <Users size={20} />,
            },
            {
              label: "Active Accounts",
              value: stats.active,
              color: "text-emerald-300",
              bg: "from-emerald-500/15 via-green-500/10 to-slate-900/60 border-emerald-400/25",
              iconBg: "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30",
              icon: <CheckCircle2 size={20} />,
            },
            {
              label: "HR / Admin",
              value: stats.staff,
              color: "text-indigo-300",
              bg: "from-indigo-500/15 via-violet-500/10 to-slate-900/60 border-indigo-400/25",
              iconBg: "bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-400/30",
              icon: <ShieldUser size={20} />,
            },
          ].map(({ label, value, color, bg, iconBg, icon }) => (
            <div
              key={label}
              className={`rounded-3xl border bg-linear-to-br p-5 shadow-xl backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 ${bg}`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {label}
                </p>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${iconBg}`}>
                  {icon}
                </div>
              </div>
              <p className={`mt-3 text-3xl font-bold font-mono ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        <section className="rounded-4xl border border-white/15 bg-linear-to-br from-white/8 via-white/5 to-slate-900/60 shadow-2xl backdrop-blur-2xl overflow-hidden">
          <div className="grid gap-3 border-b border-white/10 p-5 lg:grid-cols-[1fr_160px_160px]">
            <div className="relative">
              <Search
                size={17}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, ID, email, department, job role..."
                className="w-full rounded-2xl border border-white/15 bg-slate-950/75 py-3 pl-11 pr-4 text-sm text-white outline-none focus:border-cyan-400"
              />
            </div>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as "active" | "inactive" | "all")}
              className="rounded-2xl border border-white/15 bg-slate-950/75 p-3 text-sm text-white outline-none focus:border-cyan-400"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="all">All status</option>
            </select>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="rounded-2xl border border-white/15 bg-slate-950/75 p-3 text-sm text-white outline-none focus:border-cyan-400"
            >
              <option value="all">All access</option>
              <option value="employee">Employee</option>
              <option value="hr">HR</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-2 border-b border-white/10 px-5 py-4">
            <button
              onClick={() => setViewMode("employees")}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${viewMode === "employees"
                  ? "bg-linear-to-r from-blue-600 to-cyan-500 text-white shadow-md shadow-cyan-500/20"
                  : "border border-white/10 bg-slate-950/60 text-slate-400 hover:text-white"
                }`}
            >
              Employees
            </button>
            <button
              onClick={() => setViewMode("staff")}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${viewMode === "staff"
                  ? "bg-linear-to-r from-indigo-600 to-cyan-500 text-white shadow-md shadow-indigo-500/20"
                  : "border border-white/10 bg-slate-950/60 text-slate-400 hover:text-white"
                }`}
            >
              HR / Admin
            </button>
          </div>

          {loading ? (
            <div className="p-12 text-center">
              <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-cyan-400/20 border-t-cyan-400" />
              <p className="mt-3 text-sm text-slate-400">Loading employees...</p>
            </div>
          ) : visibleEmployees.length === 0 ? (
            <div className="p-14 text-center">
              <Users size={38} className="mx-auto text-slate-600 mb-3" />
              <p className="text-base font-semibold text-slate-300">No employees found</p>
              <p className="mt-1 text-xs text-slate-500">
                Try adjusting your search or status/access filters.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleEmployees.map((employee) => (
                <div
                  key={employee.employee_id}
                  className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/15 bg-slate-950/60 p-5 shadow-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-400/40"
                >
                  <div>
                    {/* Top: Avatar + Name + Badges */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => setViewing(employee)}
                          className="h-13 w-13 shrink-0 overflow-hidden rounded-2xl border border-cyan-400/30 bg-slate-800 shadow-lg cursor-pointer"
                          title="View profile"
                        >
                          {employee.profile_img ? (
                            <img
                              src={getMediaUrl(employee.profile_img)}
                              alt={employee.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-blue-500 to-cyan-400 text-lg font-bold text-white">
                              {employee.name.charAt(0)}
                            </div>
                          )}
                        </button>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => setViewing(employee)}
                            className="truncate block text-left text-base font-bold text-white hover:text-cyan-300 transition cursor-pointer"
                          >
                            {employee.name}
                          </button>
                          <p className="mt-0.5 font-mono text-xs text-cyan-300/80">
                            {employee.employee_id}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${employee.is_active
                              ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
                              : "border-rose-400/30 bg-rose-500/15 text-rose-300"
                            }`}
                        >
                          {employee.is_active ? "Active" : "Inactive"}
                        </span>
                        <span className="rounded-full border border-blue-400/25 bg-blue-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-blue-300">
                          {employee.role}
                        </span>
                      </div>
                    </div>

                    {/* Details */}
                    <div className="mt-4 space-y-2 border-t border-white/10 pt-4 text-xs">
                      <div className="flex items-center gap-2.5 text-slate-300">
                        <Mail size={14} className="shrink-0 text-blue-300" />
                        <span className="truncate">{employee.email}</span>
                      </div>
                      <div className="flex items-center gap-2.5 text-slate-300">
                        <Building2 size={14} className="shrink-0 text-cyan-300" />
                        <span className="truncate">
                          {employee.department || "--"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5 text-slate-300">
                        <BriefcaseBusiness size={14} className="shrink-0 text-violet-300" />
                        <span className="truncate">
                          {employee.designation || "--"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5 text-slate-400">
                        <Phone size={14} className="shrink-0 text-emerald-300" />
                        <span className="truncate">{employee.phone || "--"}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-white/10 pt-4">
                    <button
                      type="button"
                      onClick={() => setEditing(employee)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-white/30 hover:bg-white/10 hover:text-white cursor-pointer"
                    >
                      <Pencil size={13} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewing(employee)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-linear-to-r from-blue-600 to-cyan-500 px-3 py-2.5 text-xs font-semibold text-white shadow-md shadow-cyan-500/20 transition hover:from-blue-500 hover:to-cyan-400 cursor-pointer"
                    >
                      <Eye size={13} />
                      <span>User Profile</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
          <div className="pro-chat-scroll relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-4xl border border-white/15 bg-linear-to-br from-slate-900/95 via-slate-900/90 to-indigo-950/70 p-6 sm:p-7 shadow-2xl backdrop-blur-2xl">
            <div className="mb-6 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-400/35">
                  <Pencil size={20} />
                </div>
                <div>
                  <span className="inline-block rounded-full border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-indigo-300">
                    Employee Management
                  </span>
                  <h2 className="mt-1 text-xl sm:text-2xl font-bold text-white">
                    Edit Employee
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {[
                ["name", "Name"],
                ["phone", "Phone"],
              ].map(([field, label]) => (
                <label
                  key={field}
                  className="text-[11px] font-semibold uppercase tracking-wider text-slate-400"
                >
                  {label}
                  <Input
                    value={String(editing[field as keyof Employee] || "")}
                    onChange={(e) =>
                      setEditing({ ...editing, [field]: e.target.value })
                    }
                    className="mt-2 w-full rounded-2xl border border-white/15 bg-slate-950/75 p-3.5 text-sm font-normal normal-case text-white outline-none focus:border-cyan-400"
                  />
                </label>
              ))}

              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <span>Department</span>
                <StylishSelect
                  value={editing.department || "IT"}
                  options={DEPARTMENTS}
                  onChange={(nextDept) => {
                    const roles = DEPARTMENT_ROLES[nextDept] || [];
                    const nextRole = roles.includes(editing.designation)
                      ? editing.designation
                      : roles[0] || "";
                    setEditing({
                      ...editing,
                      department: nextDept,
                      designation: nextRole,
                    });
                  }}
                />
              </div>

              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <span>Job Role</span>
                <StylishSelect
                  value={editing.designation || "Software Engineer"}
                  options={
                    DEPARTMENT_ROLES[editing.department || "IT"] ||
                    DEPARTMENT_ROLES.IT
                  }
                  onChange={(nextRole) =>
                    setEditing({ ...editing, designation: nextRole })
                  }
                />
              </div>

              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <span>Access</span>
                <StylishSelect
                  value={
                    editing.role === "hr"
                      ? "HR"
                      : editing.role === "admin"
                        ? "Admin"
                        : "Employee"
                  }
                  options={["Employee", "HR", "Admin"]}
                  onChange={(val) =>
                    setEditing({ ...editing, role: val.toLowerCase() })
                  }
                />
              </div>

              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <span>Status</span>
                <StylishSelect
                  value={editing.is_active ? "Active" : "Inactive"}
                  options={["Active", "Inactive"]}
                  onChange={(val) =>
                    setEditing({ ...editing, is_active: val === "Active" })
                  }
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-white/10 pt-5">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-2xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={updateEmployee}
                className="rounded-2xl bg-linear-to-r from-blue-600 to-cyan-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-cyan-500/20 hover:from-blue-500 hover:to-cyan-400 cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
          <div className="pro-chat-scroll relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-4xl border border-white/15 bg-linear-to-br from-slate-900/95 via-slate-900/90 to-cyan-950/65 p-6 sm:p-7 shadow-2xl backdrop-blur-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
              <div className="flex items-center gap-4 min-w-0">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-cyan-400/40 bg-slate-800 shadow-xl shadow-cyan-500/15">
                  {viewing.profile_img ? (
                    <img
                      src={getMediaUrl(viewing.profile_img)}
                      alt={viewing.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-blue-500 to-cyan-400 text-2xl font-bold text-white">
                      {viewing.name.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <span className="inline-block rounded-full border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-cyan-300">
                    User Profile
                  </span>
                  <h2 className="mt-1 truncate text-2xl font-bold text-white">
                    {viewing.name}
                  </h2>
                  <p className="mt-0.5 truncate font-mono text-xs text-slate-400">
                    {viewing.employee_id} · {viewing.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewing(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {[
                { label: "Phone", value: viewing.phone || "--", icon: <Phone size={15} className="text-emerald-300" /> },
                { label: "Department", value: viewing.department || "--", icon: <Building2 size={15} className="text-cyan-300" /> },
                { label: "Job Role", value: viewing.designation || "--", icon: <BriefcaseBusiness size={15} className="text-violet-300" /> },
                { label: "Access", value: viewing.role || "--", icon: <ShieldUser size={15} className="text-blue-300" /> },
                { label: "Status", value: viewing.is_active ? "Active" : "Inactive", icon: <CheckCircle2 size={15} className={viewing.is_active ? "text-emerald-300" : "text-rose-300"} /> },
              ].map(({ label, value, icon }) => (
                <div key={label} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/65 p-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/5">
                    {icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      {label}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-semibold capitalize text-white">
                      {value}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-white/10 pt-5">
              {viewing.cv_file && (
                <a
                  href={getMediaUrl(viewing.cv_file)}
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
                onClick={() => {
                  const emp = viewing;
                  setViewing(null);
                  setEditing(emp);
                }}
                className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <Pencil size={15} />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setViewing(null)}
                className="rounded-2xl bg-linear-to-r from-blue-600 to-cyan-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-cyan-500/20 hover:from-blue-500 hover:to-cyan-400 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
