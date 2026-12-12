import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

export const DEPARTMENT_ROLES: Record<string, string[]> = {
  IT: [
    "Software Engineer",
    "Frontend Developer",
    "Backend Developer",
    "Full Stack Developer",
    "QA Engineer",
    "DevOps Engineer",
    "UI/UX Designer",
  ],
  HR: [
    "HR Executive",
    "HR Manager",
    "Talent Acquisition Specialist",
    "Payroll Coordinator",
  ],
  Finance: [
    "Accountant",
    "Financial Analyst",
    "Finance Manager",
    "Auditor",
  ],
  Operations: [
    "Operations Executive",
    "Operations Manager",
    "Project Coordinator",
    "Logistics Lead",
  ],
  Sales: [
    "Sales Executive",
    "Business Development Manager",
    "Account Executive",
    "Sales Lead",
  ],
  Marketing: [
    "Marketing Executive",
    "Digital Marketing Specialist",
    "Content Strategist",
    "SEO Analyst",
  ],
};

export const DEPARTMENTS = Object.keys(DEPARTMENT_ROLES);

interface StylishSelectProps {
  value: string;
  options: string[];
  onChange: (value: string) => void;
  placeholder?: string;
}

/**
 * Custom glassmorphic dropdown select rendered in a portal with smart
 * above/below positioning so it is never clipped by cards or viewport edges.
 */
export default function StylishSelect({
  value,
  options,
  onChange,
  placeholder = "Select option",
}: StylishSelectProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{
    left: number;
    width: number;
    top?: number;
    bottom?: number;
    maxHeight: number;
  }>({ left: 0, width: 200, top: 0, maxHeight: 240 });

  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const updatePosition = () => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUpward = spaceBelow < 210 && spaceAbove > spaceBelow;

    if (openUpward) {
      setCoords({
        left: rect.left,
        width: rect.width,
        bottom: window.innerHeight - rect.top + 8,
        maxHeight: Math.min(240, Math.max(120, spaceAbove)),
      });
    } else {
      setCoords({
        left: rect.left,
        width: rect.width,
        top: rect.bottom + 8,
        maxHeight: Math.min(240, Math.max(120, spaceBelow)),
      });
    }
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const onOutside = (e: MouseEvent) => {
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

    document.addEventListener("mousedown", onOutside);
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative mt-2">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 rounded-2xl border bg-slate-950/75 px-4 py-3.5 text-sm font-medium text-white outline-none transition cursor-pointer ${
          open
            ? "border-cyan-400 ring-2 ring-cyan-400/20"
            : "border-white/15 hover:border-cyan-400/50"
        }`}
      >
        <span className="truncate">{value || placeholder}</span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-slate-400 transition-transform duration-200 ${
            open ? "rotate-180 text-cyan-300" : ""
          }`}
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
              maxHeight: coords.maxHeight,
              zIndex: 9999,
            }}
            className="pro-chat-scroll overflow-y-auto rounded-2xl border border-white/15 bg-slate-900/98 p-1.5 shadow-2xl shadow-black/80 backdrop-blur-2xl"
          >
            {options.map((option) => {
              const active = option === value;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => {
                    onChange(option);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-sm transition cursor-pointer ${
                    active
                      ? "bg-linear-to-r from-blue-600/35 to-cyan-500/25 font-semibold text-cyan-200"
                      : "text-slate-300 hover:bg-white/8 hover:text-white"
                  }`}
                >
                  <span className="truncate">{option}</span>
                  {active && (
                    <Check size={15} className="shrink-0 text-cyan-300" />
                  )}
                </button>
              );
            })}
          </div>,
          document.body,
        )}
    </div>
  );
}
