import { useEffect, useState } from "react";

/**
 * Stylish 3D-styled live analog + digital clock for the Dashboard Welcome card.
 */
export default function Clock3D() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const timeStr = now.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  const dateStr = now.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="flex items-center gap-4 rounded-3xl border border-cyan-400/20 bg-linear-to-br from-slate-900/90 via-slate-900/70 to-blue-950/60 px-4 py-3 shadow-[0_14px_30px_-10px_rgba(6,182,212,0.28),inset_0_1px_1px_rgba(255,255,255,0.14)] backdrop-blur-xl">

      {/* Digital Readout */}
      <div className="min-w-0 text-left">
        <p className="font-mono text-base sm:text-lg font-bold tracking-wide text-white">
          {timeStr}
        </p>
        <p className="text-xs font-medium text-cyan-300/80">{dateStr}</p>
      </div>
    </div>
  );
}
