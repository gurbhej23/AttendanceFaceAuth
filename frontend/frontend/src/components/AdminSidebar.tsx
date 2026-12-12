import { LogOut, X } from "lucide-react";

export interface AdminNavItem {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  tone?: string;
  badge?: number;
  active?: boolean;
}

interface Props {
  items: AdminNavItem[];
  onLogout: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
  adminName?: string;
  adminRole?: string;
  profileImg?: string;
}

export default function AdminSidebar({
  items,
  onLogout,
  mobileOpen,
  onMobileClose,
  adminName = "Admin",
  adminRole = "HR",
  profileImg,
}: Props) {
  const navButton = (item: AdminNavItem, showLabel: boolean) => (
    <button
      key={item.label}
      type="button"
      onClick={() => {
        item.onClick();
        onMobileClose();
      }}
      className={`group/item relative flex h-12 w-full items-center rounded-2xl border p-1.5 text-xs font-semibold transition-all duration-200 cursor-pointer ${
        item.active
          ? "border-cyan-400/50 bg-linear-to-r from-cyan-500/20 to-indigo-500/20 text-white shadow-lg shadow-cyan-500/10"
          : "border-white/10 bg-white/[0.04] text-slate-200 hover:border-indigo-400/40 hover:bg-indigo-500/15 hover:text-white"
      } ${
        showLabel
          ? "justify-start gap-3"
          : "justify-center lg:group-hover:justify-start gap-0 lg:group-hover:gap-3"
      }`}
      title={item.label}
    >
      <span
        className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-xl transition-transform duration-200 group-hover/item:scale-105 ${
          item.active
            ? "bg-cyan-500/25 text-cyan-200"
            : "bg-white/10 text-cyan-300"
        }`}
      >
        {item.icon}
        {item.badge && item.badge > 0 ? (
          <span
            className={`absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white shadow ring-2 ring-slate-950 ${
              showLabel ? "hidden" : "lg:group-hover:hidden"
            }`}
          >
            {item.badge > 9 ? "9+" : item.badge}
          </span>
        ) : null}
      </span>
      <span
        className={`flex flex-1 items-center justify-between whitespace-nowrap transition-all duration-200 ${
          showLabel
            ? "opacity-100"
            : "w-0 overflow-hidden opacity-0 lg:group-hover:w-auto lg:group-hover:opacity-100"
        }`}
      >
        <span>{item.label}</span>
        {item.badge && item.badge > 0 ? (
          <span className="ml-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white shadow">
            {item.badge > 9 ? "9+" : item.badge}
          </span>
        ) : null}
      </span>
    </button>
  );

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${
          mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={onMobileClose}
        aria-hidden={!mobileOpen}
      />

      {/* Mobile slide-in panel */}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-full w-[min(88vw,320px)] flex-col border-r border-white/15 bg-linear-to-b from-slate-900/95 to-slate-950/98 p-5 shadow-2xl backdrop-blur-2xl transition-transform duration-300 ease-out lg:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-6 flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="relative h-11 w-11 shrink-0">
              <div className="h-11 w-11 overflow-hidden rounded-2xl border border-indigo-400/35 bg-slate-800">
                {profileImg ? (
                  <img src={profileImg} alt={adminName} className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full w-full place-items-center bg-linear-to-br from-indigo-600 to-cyan-500 font-bold text-white">
                    {adminName.charAt(0)}
                  </div>
                )}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-slate-900 bg-emerald-400" />
            </div>
            <div>
              <p className="font-bold text-sm text-white">{adminName}</p>
              <p className="text-[11px] font-mono text-indigo-300">{adminRole}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onMobileClose}
            className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-400 transition hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-2.5 overflow-y-auto">{items.map((item) => navButton(item, true))}</nav>

        <div className="mt-4 border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={() => {
              onLogout();
              onMobileClose();
            }}
            className="flex h-12 w-full items-center gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/15 p-1.5 text-sm font-semibold text-rose-200 transition hover:border-rose-400/50 hover:bg-rose-500/25 cursor-pointer"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-rose-500/20 text-rose-300">
              <LogOut size={18} />
            </span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Desktop hover-expand sidebar */}
      <aside className="group fixed bottom-4 left-3 top-4 z-30 hidden w-20 flex-col overflow-hidden rounded-4xl border border-white/15 bg-linear-to-b from-slate-900/95 via-slate-900/90 to-slate-950/95 p-3 shadow-2xl shadow-black/60 backdrop-blur-2xl transition-all duration-300 ease-out hover:w-68 lg:flex">
        <div className="mb-4 flex w-full items-center gap-3 border-b border-white/10 pb-4 px-1">
          <div className="relative h-11 w-11 shrink-0">
            <div className="h-11 w-11 overflow-hidden rounded-2xl border border-indigo-400/35 bg-slate-800 shadow-lg shadow-indigo-500/15">
              {profileImg ? (
                <img src={profileImg} alt={adminName} className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full w-full place-items-center bg-linear-to-br from-indigo-600 to-cyan-500 font-bold text-white">
                  {adminName.charAt(0)}
                </div>
              )}
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-slate-900 bg-emerald-400" />
          </div>
          <div className="min-w-0 w-0 overflow-hidden opacity-0 transition-all duration-300 group-hover:w-auto group-hover:opacity-100">
            <p className="truncate font-bold text-sm text-white">{adminName}</p>
            <p className="truncate text-[11px] font-mono text-indigo-300">{adminRole}</p>
          </div>
        </div>

        <nav className="pro-chat-scroll flex flex-1 flex-col gap-2.5 w-full">
          {items.map((item) => navButton(item, false))}
        </nav>

        <div className="mt-3 w-full border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={onLogout}
            className="flex h-12 w-full cursor-pointer items-center justify-center group-hover:justify-start gap-0 group-hover:gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/15 p-1.5 text-sm font-semibold text-rose-200 transition hover:border-rose-400/50 hover:bg-rose-500/25"
            title="Logout"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-rose-500/20 text-rose-300">
              <LogOut size={18} />
            </span>
            <span className="w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-300 group-hover:w-auto group-hover:opacity-100">
              Logout
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}
