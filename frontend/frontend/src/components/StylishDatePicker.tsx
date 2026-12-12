import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

interface StylishDatePickerProps {
  value: string; // YYYY-MM-DD
  max?: string; // YYYY-MM-DD
  onChange: (date: string) => void;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function parseYMD(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function formatYMD(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Custom glassmorphic calendar date picker rendered in a portal with viewport
 * clamping so it never overflows left, right, or bottom edges.
 */
export default function StylishDatePicker({
  value,
  max,
  onChange,
}: StylishDatePickerProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{
    left: number;
    width: number;
    top?: number;
    bottom?: number;
  }>({ left: 12, width: 304, top: 0 });

  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selectedDateObj = useMemo(() => parseYMD(value), [value]);
  const [viewYear, setViewYear] = useState(() => selectedDateObj.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => selectedDateObj.getMonth());

  useEffect(() => {
    setViewYear(selectedDateObj.getFullYear());
    setViewMonth(selectedDateObj.getMonth());
  }, [selectedDateObj]);

  const updatePosition = () => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const popoverWidth = Math.min(304, window.innerWidth - 24);
    const left = Math.max(
      12,
      Math.min(rect.left, window.innerWidth - popoverWidth - 12),
    );
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUpward = spaceBelow < 340 && spaceAbove > spaceBelow;

    if (openUpward) {
      setCoords({
        left,
        width: popoverWidth,
        bottom: window.innerHeight - rect.top + 8,
      });
    } else {
      setCoords({
        left,
        width: popoverWidth,
        top: rect.bottom + 8,
      });
    }
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const onOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!menuRef.current || !menuRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    const onScrollOrResize = () => updatePosition();

    document.addEventListener("mousedown", onOutsideClick);
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", onOutsideClick);
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [open]);

  const todayStr = useMemo(() => formatYMD(new Date()), []);
  const maxStr = max || todayStr;
  const maxDateObj = useMemo(() => parseYMD(maxStr), [maxStr]);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const displayLabel = selectedDateObj.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const canGoNext =
    viewYear < maxDateObj.getFullYear() ||
    (viewYear === maxDateObj.getFullYear() && viewMonth < maxDateObj.getMonth());

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (!canGoNext) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-950/75 text-white border border-white/15 hover:border-cyan-400/50 focus:border-cyan-400 outline-none cursor-pointer transition"
      >
        <span className="flex items-center gap-2.5">
          <CalendarDays size={17} className="text-cyan-300" />
          <span className="font-mono text-sm font-semibold">{displayLabel}</span>
        </span>
        <ChevronDown
          size={16}
          className={`text-slate-400 transition-transform duration-200 ${open ? "rotate-180 text-cyan-300" : ""}`}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: "fixed",
              left: coords.left,
              width: coords.width,
              top: coords.top,
              bottom: coords.bottom,
              zIndex: 9999,
            }}
            className="rounded-3xl border border-white/15 bg-slate-900/98 p-4 shadow-2xl shadow-black/75 backdrop-blur-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
              <button
                type="button"
                onClick={prevMonth}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:border-cyan-400/40 hover:text-white cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-sm font-bold text-white">{monthLabel}</span>
              <button
                type="button"
                onClick={nextMonth}
                disabled={!canGoNext}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:border-cyan-400/40 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            {/* Weekdays */}
            <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
              {WEEKDAYS.map((day) => (
                <span
                  key={day}
                  className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 py-1"
                >
                  {day}
                </span>
              ))}
            </div>

            {/* Days grid */}
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
                <div key={`empty-${idx}`} />
              ))}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const dayNum = idx + 1;
                const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
                const isSelected = dateStr === value;
                const isToday = dateStr === todayStr;
                const isFuture = dateStr > maxStr;

                return (
                  <button
                    key={dateStr}
                    type="button"
                    disabled={isFuture}
                    onClick={() => {
                      onChange(dateStr);
                      setOpen(false);
                    }}
                    className={`h-8 w-full rounded-xl text-xs font-semibold transition ${
                      isSelected
                        ? "bg-linear-to-r from-blue-600 to-cyan-500 text-white shadow-md shadow-cyan-500/25"
                        : isFuture
                          ? "text-slate-600 opacity-35 cursor-not-allowed"
                          : isToday
                            ? "bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/50 hover:bg-cyan-500/25 cursor-pointer"
                            : "text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
                    }`}
                  >
                    {dayNum}
                  </button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between">
              <span className="text-[11px] text-slate-500 font-mono">{value}</span>
              <button
                type="button"
                onClick={() => {
                  const target = todayStr > maxStr ? maxStr : todayStr;
                  onChange(target);
                  setOpen(false);
                }}
                className="rounded-lg bg-cyan-500/15 px-2.5 py-1 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25 cursor-pointer"
              >
                Today
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
