import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ScanFace } from "lucide-react";

interface SplashScreenProps {
  onComplete: () => void;
  durationMs?: number;
}

/**
 * Initial launch splash screen with AttendanceFaceAuth logo and timed loading bar.
 */
export default function SplashScreen({
  onComplete,
  durationMs = 2200,
}: SplashScreenProps) {
  const [progress, setProgress] = useState(12);

  useEffect(() => {
    const step1 = window.setTimeout(() => setProgress(55), 350);
    const step2 = window.setTimeout(() => setProgress(88), 1100);
    const step3 = window.setTimeout(() => setProgress(100), durationMs - 300);
    const doneTimer = window.setTimeout(() => {
      onComplete();
    }, durationMs);

    return () => {
      window.clearTimeout(step1);
      window.clearTimeout(step2);
      window.clearTimeout(step3);
      window.clearTimeout(doneTimer);
    };
  }, [durationMs, onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-linear-to-br from-[#020617] via-[#0f172a] to-[#111827] px-6"
    >
      {/* Ambient 3D glow orbs */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl animate-pulse" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-cyan-500/20 blur-3xl animate-pulse" />

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex flex-col items-center text-center"
      >
        {/* Project Logo: Biometric Face Scanner Emblem */}
        <div className="relative flex h-32 w-32 items-center justify-center rounded-full border border-cyan-300/35 bg-slate-950/80 shadow-2xl shadow-cyan-500/20">
          <div className="absolute left-5 top-5 h-5 w-5 border-l-2 border-t-2 border-cyan-300" />
          <div className="absolute right-5 top-5 h-5 w-5 border-r-2 border-t-2 border-cyan-300" />
          <div className="absolute bottom-5 left-5 h-5 w-5 border-b-2 border-l-2 border-cyan-300" />
          <div className="absolute bottom-5 right-5 h-5 w-5 border-b-2 border-r-2 border-cyan-300" />

          <motion.div
            animate={{ y: [-24, 24, -24] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            className="absolute h-0.5 w-24 bg-cyan-300/85 shadow-lg shadow-cyan-300"
          />

          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-linear-to-br from-blue-600/30 to-cyan-500/20 text-cyan-200">
            <ScanFace size={46} strokeWidth={1.6} />
          </div>
        </div>

        <h1 className="mt-6 bg-linear-to-r from-white via-blue-100 to-cyan-300 bg-clip-text text-3xl sm:text-4xl font-bold tracking-tight text-transparent">
          AttendanceFaceAuth
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Smart Face Recognition &amp; Attendance System
        </p>

        {/* Loading Line */}
        <div className="mt-8 w-64 sm:w-72">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90 border border-white/10">
            <motion.div
              className="h-full rounded-full bg-linear-to-r from-blue-500 via-cyan-400 to-emerald-400 shadow-lg shadow-cyan-500/40"
              initial={{ width: "0%" }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.45, ease: "easeOut" }}
            />
          </div>
          <p className="mt-3 text-xs tracking-wider uppercase text-slate-500">
            Loading workspace...
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}
