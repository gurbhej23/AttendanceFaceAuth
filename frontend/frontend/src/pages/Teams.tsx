import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Building2,
  Mail,
  Phone,
  Search,
  Users,
} from "lucide-react";
import API from "../services/api";

interface TeamMember {
  employee_id: string;
  name: string;
  email: string;
  phone?: string;
  department?: string;
  designation?: string;
  role?: string;
  profile_img?: string;
  is_online?: boolean;
}

const getMediaUrl = (path?: string | null) => {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return `http://localhost:8000${path.startsWith("/") ? path : `/${path}`}`;
};

export default function Teams() {
  const navigate = useNavigate();
  const employeeId = localStorage.getItem("employee_id") || "";

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [error, setError] = useState("");

  const fetchTeam = useCallback(async () => {
    if (!employeeId || employeeId === "undefined") {
      navigate("/", { replace: true });
      return;
    }
    try {
      setLoading(true);
      setError("");
      const res = await API.get("/employees/team-directory/", {
        params: { employee_id: employeeId },
      });
      const list = (
        res.data?.directory ||
        res.data?.employees ||
        res.data?.members ||
        res.data?.rows ||
        []
      ) as TeamMember[];
      setMembers(list.filter((m) => m.employee_id !== employeeId));
    } catch {
      setError("Could not load company directory.");
    } finally {
      setLoading(false);
    }
  }, [employeeId, navigate]);

  useEffect(() => {
    void fetchTeam();
  }, [fetchTeam]);

  const departments = useMemo(() => {
    const set = new Set<string>(["All"]);
    members.forEach((m) => {
      if (m.department) set.add(m.department);
    });
    return Array.from(set);
  }, [members]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      const dept = m.department || "General";
      if (departmentFilter !== "All" && dept !== departmentFilter) return false;
      if (!q) return true;
      return [m.name, m.employee_id, m.department, m.designation, m.email, m.role]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [members, departmentFilter, search]);

  return (
    <div className="min-h-screen bg-transparent px-4 py-6 pb-20 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="flex h-11 items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-slate-200 backdrop-blur-xl transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <ArrowLeft size={18} />
              <span>Dashboard</span>
            </button>
            <div>
              <span className="inline-block rounded-full border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-cyan-300">
                Company Directory
              </span>
              <h1 className="text-xl sm:text-2xl font-bold text-white mt-0.5">
                Teams &amp; Employees
              </h1>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-900/80 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-300 backdrop-blur-xl">
            <Users size={16} className="text-cyan-300" />
            <span>Active Members</span>
            <span className="rounded-lg bg-cyan-500/20 px-2.5 py-0.5 text-sm font-bold text-cyan-300">
              {filtered.length}
            </span>
          </div>
        </div>

        {/* Search & Department Filters */}
        <div className="mb-6 rounded-4xl border border-white/15 bg-linear-to-br from-white/8 via-white/5 to-slate-900/60 p-5 shadow-2xl backdrop-blur-2xl">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-sm">
              <Search
                size={18}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, ID, role, or email..."
                className="w-full rounded-2xl border border-white/15 bg-slate-950/75 py-3 pl-11 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {departments.map((dept) => {
                const active = dept === departmentFilter;
                return (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => setDepartmentFilter(dept)}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? "border-cyan-400/50 bg-linear-to-r from-blue-600 to-cyan-500 text-white shadow-lg shadow-cyan-500/20"
                        : "border-white/10 bg-slate-950/60 text-slate-400 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {dept}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="rounded-4xl border border-white/15 bg-white/5 p-14 text-center backdrop-blur-xl">
            <div className="mx-auto h-12 w-12 animate-spin rounded-full border-2 border-cyan-400/20 border-t-cyan-400" />
            <p className="mt-4 text-sm text-slate-400">Loading company directory...</p>
          </div>
        ) : error ? (
          <div className="rounded-4xl border border-rose-500/30 bg-rose-500/10 p-10 text-center text-sm text-rose-300 backdrop-blur-xl">
            {error}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-4xl border border-white/15 bg-white/5 p-14 text-center backdrop-blur-xl">
            <Users size={40} className="mx-auto text-slate-600 mb-3" />
            <p className="text-lg font-semibold text-slate-200">No team members found</p>
            <p className="mt-1 text-xs text-slate-500">
              Try adjusting your search or department filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((member) => {
              const isSelf = member.employee_id === employeeId;
              return (
                <div
                  key={member.employee_id}
                  className="relative overflow-hidden rounded-3xl border border-white/15 bg-linear-to-br from-white/8 via-white/5 to-slate-900/65 p-5 shadow-xl backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-400/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="relative h-14 w-14 shrink-0">
                        <div className="h-14 w-14 overflow-hidden rounded-2xl border border-cyan-400/30 bg-slate-800 shadow-lg">
                          {member.profile_img ? (
                            <img
                              src={getMediaUrl(member.profile_img)}
                              alt={member.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-blue-500 to-cyan-400 text-lg font-bold text-white">
                              {member.name?.charAt(0) || "E"}
                            </div>
                          )}
                        </div>
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-slate-900 ${
                            member.is_online ? "bg-emerald-400" : "bg-slate-500"
                          }`}
                        />
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h2 className="truncate text-base font-bold text-white">
                            {member.name}
                          </h2>
                          {isSelf && (
                            <span className="shrink-0 rounded-full border border-cyan-400/30 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">
                              You
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 font-mono text-xs text-cyan-300/80">
                          {member.employee_id}
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-xl border border-white/10 bg-slate-950/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                      {member.role || "employee"}
                    </span>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-white/10 pt-4 text-xs">
                    <div className="flex items-center gap-2.5 text-slate-300">
                      <Building2 size={14} className="shrink-0 text-cyan-300" />
                      <span className="truncate">
                        {member.department || "General"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 text-slate-300">
                      <BriefcaseBusiness size={14} className="shrink-0 text-violet-300" />
                      <span className="truncate">
                        {member.designation || "Employee"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 text-slate-400">
                      <Mail size={14} className="shrink-0 text-blue-300" />
                      <span className="truncate">{member.email}</span>
                    </div>
                    {member.phone && (
                      <div className="flex items-center gap-2.5 text-slate-400">
                        <Phone size={14} className="shrink-0 text-emerald-300" />
                        <span className="truncate">{member.phone}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
