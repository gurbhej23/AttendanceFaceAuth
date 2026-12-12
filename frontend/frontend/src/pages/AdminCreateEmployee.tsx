// src/pages/AdminCreateEmployee.tsx
import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Webcam from "react-webcam";
import API from "../services/api";
import Button from "../components/Button";
import StylishSelect, {
  DEPARTMENT_ROLES,
  DEPARTMENTS,
} from "../components/StylishSelect";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Camera,
  CheckCircle2,
  Copy,
  FileText,
  LockKeyhole,
  Mail,
  Phone,
  ShieldUser,
  UserPlus,
  UserRound,
} from "lucide-react";

type BorderStatus = "idle" | "scanning" | "success" | "error";

interface CreatedEmployee {
  employee_id: string;
  password: string;
  name: string;
  email: string;
  department: string;
  designation: string;
  role: string;
}

export default function AdminCreateEmployee() {
  const navigate = useNavigate();
  const webcamRef = useRef<Webcam>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<CreatedEmployee | null>(null);
  const [copied, setCopied] = useState(false);

  // Face capture
  const [showCamera, setShowCamera] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [borderStatus, setBorderStatus] = useState<BorderStatus>("idle");
  const [faceMsg, setFaceMsg] = useState("Position your face in the oval");

  // CV
  const [cvFile, setCvFile] = useState("");
  const [cvFileName, setCvFileName] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    department: "IT",
    designation: "Software Engineer",
    role: "employee",
  });

  // ── Route guard ────────────────────────────────────────────────────────
//   useEffect(() => {
//     const role = localStorage.getItem("role");
//     if (role !== "admin" && role !== "hr") navigate("/");
//   }, [navigate]);

  // ── Canvas animation ───────────────────────────────────────────────────
  const drawOverlay = (status: BorderStatus, scanOffset: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width,
      H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    const ovalX = W / 2,
      ovalY = H * 0.45,
      ovalRX = W * 0.38,
      ovalRY = H * 0.42;

    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.ellipse(ovalX, ovalY, ovalRX, ovalRY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const color =
      status === "success"
        ? "#22c55e"
        : status === "error"
          ? "#ef4444"
          : status === "scanning"
            ? "#facc15"
            : "#ffffff";
    ctx.save();
    ctx.shadowBlur = 18;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(ovalX, ovalY, ovalRX, ovalRY, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    if (status === "scanning") {
      const lineY = ovalY - ovalRY + scanOffset * ovalRY * 2;
      const halfW = Math.sqrt(
        Math.max(0, 1 - Math.pow((lineY - ovalY) / ovalRY, 2)) *
          ovalRX *
          ovalRX,
      );
      ctx.save();
      const grad = ctx.createLinearGradient(
        ovalX - halfW,
        lineY,
        ovalX + halfW,
        lineY,
      );
      grad.addColorStop(0, "rgba(250,204,21,0)");
      grad.addColorStop(0.5, "rgba(250,204,21,0.9)");
      grad.addColorStop(1, "rgba(250,204,21,0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ovalX - halfW, lineY);
      ctx.lineTo(ovalX + halfW, lineY);
      ctx.stroke();
      ctx.restore();
    }
  };

  useEffect(() => {
    if (!showCamera) return;
    let scanOffset = 0,
      direction = 1;
    const loop = () => {
      if (borderStatus === "scanning") {
        scanOffset += 0.008 * direction;
        if (scanOffset >= 1) direction = -1;
        if (scanOffset <= 0) direction = 1;
      }
      drawOverlay(borderStatus, scanOffset);
      animationRef.current = requestAnimationFrame(loop);
    };
    animationRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationRef.current);
  }, [borderStatus, showCamera]);

  // ── Image quality check ────────────────────────────────────────────────
  const checkQuality = (
    src: string,
  ): Promise<{ passed: boolean; reason: string }> =>
    new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const W = 160,
          H = 120;
        const canvas = document.createElement("canvas");
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0, W, H);
        const { data } = ctx.getImageData(0, 0, W, H);
        let lum = 0;
        for (let i = 0; i < data.length; i += 4)
          lum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        const avg = lum / (data.length / 4);
        if (avg < 28)
          return resolve({
            passed: false,
            reason: "Too dark — improve lighting",
          });
        if (avg > 220)
          return resolve({
            passed: false,
            reason: "Too bright — reduce glare",
          });
        let blur = 0;
        for (let y = 1; y < H - 1; y++)
          for (let x = 1; x < W - 1; x++) {
            const idx = (y * W + x) * 4;
            blur += Math.abs(
              -4 * data[idx] +
                data[((y - 1) * W + x) * 4] +
                data[((y + 1) * W + x) * 4] +
                data[(y * W + (x - 1)) * 4] +
                data[(y * W + (x + 1)) * 4],
            );
          }
        if (blur / (W * H) < 4.5)
          return resolve({ passed: false, reason: "Too blurry — hold still" });
        resolve({ passed: true, reason: "" });
      };
      img.src = src;
    });

  const captureFace = async () => {
    for (let attempt = 1; attempt <= 3; attempt++) {
      const src = webcamRef.current?.getScreenshot({
        width: 1280,
        height: 720,
      });
      if (!src) {
        setFaceMsg("Failed to capture");
        setBorderStatus("error");
        return;
      }
      const { passed, reason } = await checkQuality(src);
      if (!passed) {
        setBorderStatus("error");
        setFaceMsg(reason);
        if (attempt < 3) {
          await new Promise((r) => setTimeout(r, 800));
          setBorderStatus("scanning");
          setFaceMsg("Position your face in the oval");
          continue;
        }
        return;
      }
      setCapturedImage(src);
      setBorderStatus("success");
      setFaceMsg("✅ Face captured!");
      return;
    }
  };

  const fileToDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsDataURL(file);
    });

  const isPdfFile = (file: File) =>
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

  // ── Submit ─────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!form.name.trim()) {
      setError("Name is required");
      return;
    }
    if (!form.email.trim()) {
      setError("Email is required");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError("Invalid email");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await API.post("/employees/create-employee/", {
        name: form.name,
        email: form.email,
        phone: form.phone,
        department: form.department,
        designation: form.designation,
        role: form.role,
        image: capturedImage || "",
        cv_file: cvFile,
        cv_file_name: cvFileName,
      });

      if (res.data.success) {
        setCreated({
          employee_id: res.data.employee_id,
          password: res.data.password,
          name: res.data.name,
          email: res.data.email,
          department: res.data.department,
          designation: res.data.designation,
          role: res.data.role,
        });
        // Reset form
        setForm({
          name: "",
          email: "",
          phone: "",
          department: "IT",
          designation: "Software Engineer",
          role: "employee",
        });
        setCapturedImage(null);
        setBorderStatus("idle");
        setShowCamera(false);
        setCvFile("");
        setCvFileName("");
      } else {
        setError(res.data.error || "Failed to create employee");
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setError(e.response?.data?.error || "Failed to create employee");
    } finally {
      setLoading(false);
    }
  };

  const copyCredentials = () => {
    if (!created) return;
    navigator.clipboard.writeText(
      `Employee ID: ${created.employee_id}\nPassword: ${created.password}`,
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // ── Render: credentials screen ─────────────────────────────────────────
  if (created) {
    return (
      <div className="min-h-screen bg-transparent flex items-center justify-center p-6">
        <div className="relative overflow-hidden bg-linear-to-br from-slate-900/95 via-slate-900/90 to-emerald-950/65 border border-white/15 rounded-4xl p-8 w-full max-w-md shadow-2xl backdrop-blur-2xl text-center">
          <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-emerald-500/20 blur-2xl" />

          <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/35 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 size={32} />
          </div>
          <span className="inline-block rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-emerald-300">
            Account Ready
          </span>
          <h2 className="text-2xl text-white font-bold mt-2 mb-1">
            Employee Created!
          </h2>
          <p className="text-slate-400 text-sm mb-6">
            Share these credentials with{" "}
            <span className="text-white font-semibold">{created.name}</span>
          </p>

          {/* Credentials box */}
          <div className="bg-slate-950/75 border border-white/15 rounded-3xl p-5 mb-5 text-left space-y-3.5">
            <div>
              <p className="text-slate-500 text-[10px] font-semibold uppercase tracking-widest mb-0.5">
                Name
              </p>
              <p className="text-white font-semibold text-sm">{created.name}</p>
            </div>
            <div>
              <p className="text-slate-500 text-[10px] font-semibold uppercase tracking-widest mb-0.5">
                Email
              </p>
              <p className="text-cyan-300 text-sm">{created.email}</p>
            </div>
            <div>
              <p className="text-slate-500 text-[10px] font-semibold uppercase tracking-widest mb-0.5">
                Department &amp; Role
              </p>
              <p className="text-slate-200 text-sm">
                {created.department} — {created.designation}
              </p>
            </div>
            <hr className="border-white/10" />
            <div>
              <p className="text-slate-500 text-[10px] font-semibold uppercase tracking-widest mb-0.5">
                Employee ID
              </p>
              <p className="text-2xl font-bold text-cyan-300 font-mono tracking-wider">
                {created.employee_id}
              </p>
            </div>
            <div>
              <p className="text-slate-500 text-[10px] font-semibold uppercase tracking-widest mb-0.5">
                Temporary Password
              </p>
              <p className="text-2xl font-bold text-amber-300 font-mono tracking-wider">
                {created.password}
              </p>
            </div>
          </div>

          <p className="text-amber-300/90 text-xs mb-5">
            Save these credentials now — the temporary password is shown only once.
          </p>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={copyCredentials}
              className="flex-1 inline-flex items-center justify-center gap-2 bg-linear-to-r from-indigo-600 to-violet-500 hover:from-indigo-500 hover:to-violet-400 text-white py-3 rounded-2xl text-sm font-semibold shadow-lg shadow-indigo-500/20 transition cursor-pointer"
            >
              <Copy size={15} />
              <span>{copied ? "Copied!" : "Copy"}</span>
            </button>
            <button
              type="button"
              onClick={() => setCreated(null)}
              className="flex-1 inline-flex items-center justify-center gap-2 bg-linear-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white py-3 rounded-2xl text-sm font-semibold shadow-lg shadow-emerald-500/20 transition cursor-pointer"
            >
              <UserPlus size={15} />
              <span>Add Another</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate("/attendance-sheet")}
            className="w-full mt-3 inline-flex items-center justify-center gap-2 border border-white/15 bg-white/5 hover:bg-white/10 text-slate-200 py-3 rounded-2xl text-sm font-semibold transition cursor-pointer"
          >
            <ArrowLeft size={16} />
            <span>Back to Dashboard</span>
          </button>
        </div>
      </div>
    );
  }

  // ── Render: form ───────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-transparent px-4 py-6 pb-20 sm:px-6">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-4xl border border-white/15 bg-linear-to-r from-white/8 via-white/5 to-indigo-500/10 px-6 py-5 shadow-2xl backdrop-blur-2xl">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => navigate("/attendance-sheet")}
              className="flex h-11 items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-slate-200 backdrop-blur-xl transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <ArrowLeft size={18} />
              <span>Dashboard</span>
            </button>
            <div>
              <span className="inline-block rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-indigo-300">
                Admin Onboarding
              </span>
              <h1 className="mt-1 text-2xl sm:text-3xl text-white font-bold">
                Create Employee
              </h1>
            </div>
          </div>
          <p className="text-xs text-slate-400">
            ID &amp; password are auto-generated
          </p>
        </div>

        <div className="relative overflow-hidden bg-linear-to-br from-white/8 via-white/5 to-slate-900/60 border border-white/15 rounded-4xl p-6 sm:p-8 shadow-2xl backdrop-blur-2xl space-y-5">
          {error && (
            <div className="bg-rose-500/15 border border-rose-500/30 text-rose-300 p-4 rounded-2xl text-sm text-center">
              {error}
            </div>
          )}

          {/* Name */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 block">
              Full Name <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <UserRound
                size={18}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                placeholder="e.g. Gurbhej Singh"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full py-3.5 pl-11 pr-4 rounded-2xl bg-slate-950/75 border border-white/15 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400 transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Email */}
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 block">
                Email Address <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <Mail
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="email"
                  placeholder="employee@company.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full py-3.5 pl-11 pr-4 rounded-2xl bg-slate-950/75 border border-white/15 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400 transition"
                />
              </div>
            </div>

            {/* Phone */}
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 block">
                Phone <span className="text-slate-500 normal-case">(optional)</span>
              </label>
              <div className="relative">
                <Phone
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="tel"
                  placeholder="+91 9876543210"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full py-3.5 pl-11 pr-4 rounded-2xl bg-slate-950/75 border border-white/15 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400 transition"
                />
              </div>
            </div>
          </div>

          {/* Department + Designation */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                Department <span className="text-rose-400">*</span>
              </label>
              <StylishSelect
                value={form.department}
                options={DEPARTMENTS}
                onChange={(nextDept) => {
                  const roles = DEPARTMENT_ROLES[nextDept] || [];
                  const nextRole = roles.includes(form.designation)
                    ? form.designation
                    : roles[0] || "";
                  setForm({
                    ...form,
                    department: nextDept,
                    designation: nextRole,
                  });
                }}
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                Job Role <span className="text-rose-400">*</span>
              </label>
              <StylishSelect
                value={form.designation}
                options={DEPARTMENT_ROLES[form.department] || DEPARTMENT_ROLES.IT}
                onChange={(nextRole) =>
                  setForm({ ...form, designation: nextRole })
                }
              />
            </div>
          </div>

          {/* Role */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2 block">
              Access Role
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { v: "employee", l: "Employee", icon: <UserRound size={18} /> },
                { v: "hr", l: "HR", icon: <BriefcaseBusiness size={18} /> },
                { v: "admin", l: "Admin", icon: <ShieldUser size={18} /> },
              ].map(({ v, l, icon }) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setForm({ ...form, role: v })}
                  className={`py-3 rounded-2xl text-xs font-semibold border transition cursor-pointer flex flex-col items-center gap-1.5 ${
                    form.role === v
                      ? "bg-linear-to-br from-blue-600/35 to-cyan-500/25 border-cyan-400 text-white shadow-lg shadow-cyan-500/15"
                      : "bg-slate-950/60 border-white/10 text-slate-400 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {icon}
                  <span>{l}</span>
                </button>
              ))}
            </div>
          </div>

          {/* CV Upload */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 block">
              CV / Resume{" "}
              <span className="text-slate-500 normal-case">
                (optional, PDF max 5MB)
              </span>
            </label>
            <div className="relative">
              <FileText
                size={18}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) {
                    setCvFile("");
                    setCvFileName("");
                    return;
                  }
                  if (!isPdfFile(file)) {
                    setError("CV / Resume must be a PDF file");
                    setCvFile("");
                    setCvFileName("");
                    e.target.value = "";
                    return;
                  }
                  if (file.size > 5 * 1024 * 1024) {
                    setError("CV must be 5MB or smaller");
                    e.target.value = "";
                    return;
                  }
                  try {
                    setCvFile(await fileToDataUrl(file));
                    setCvFileName(file.name);
                    setError("");
                  } catch {
                    setError("Could not read CV file");
                  }
                }}
                className="w-full rounded-2xl border border-white/15 bg-slate-950/75 py-3 pl-11 pr-4 text-xs text-slate-300 file:mr-3 file:rounded-xl file:border-0 file:bg-linear-to-r file:from-blue-600 file:to-cyan-500 file:px-3.5 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:opacity-90 cursor-pointer"
              />
            </div>
            {cvFileName && (
              <p className="mt-1.5 text-xs text-cyan-300 truncate">
                {cvFileName}
              </p>
            )}
          </div>

          {/* Face Capture (optional) */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 block">
              Face Photo{" "}
              <span className="text-slate-500 normal-case">
                (optional — can be added later via profile)
              </span>
            </label>

            {!showCamera && !capturedImage && (
              <button
                type="button"
                onClick={() => {
                  setShowCamera(true);
                  setBorderStatus("idle");
                  setFaceMsg("Position your face in the oval");
                }}
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl border border-dashed border-white/20 bg-slate-950/40 text-slate-300 hover:border-cyan-400/60 hover:text-cyan-300 transition text-sm font-medium cursor-pointer"
              >
                <Camera size={18} />
                <span>Open Camera to Capture Face</span>
              </button>
            )}

            {capturedImage && (
              <div className="flex items-center gap-4 bg-slate-950/70 border border-emerald-400/30 rounded-2xl p-4">
                <img
                  src={capturedImage}
                  alt="captured"
                  className="w-16 h-16 rounded-xl object-cover border border-white/15"
                />
                <div className="flex-1">
                  <p className="text-emerald-300 text-sm font-semibold">
                    Face captured
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCapturedImage(null);
                      setBorderStatus("idle");
                      setShowCamera(true);
                    }}
                    className="text-xs text-slate-400 hover:text-white mt-1 cursor-pointer"
                  >
                    Retake
                  </button>
                </div>
              </div>
            )}

            {showCamera && !capturedImage && (
              <div className="flex flex-col items-center gap-4">
                <div
                  className={`relative w-72 h-72 rounded-full overflow-hidden ring-4 transition-all ${borderStatus === "success" ? "ring-green-500" : borderStatus === "error" ? "ring-red-500" : borderStatus === "scanning" ? "ring-yellow-400" : "ring-white/30"}`}
                >
                  <Webcam
                    ref={webcamRef}
                    audio={false}
                    mirrored
                    screenshotFormat="image/jpeg"
                    screenshotQuality={0.95}
                    onUserMedia={() => setCameraReady(true)}
                    videoConstraints={{
                      facingMode: "user",
                      width: { ideal: 1280 },
                      height: { ideal: 720 },
                    }}
                    style={{
                      position: "absolute",
                      width: "150%",
                      height: "130%",
                      top: "-30%",
                      left: "0%",
                      objectFit: "cover",
                    }}
                  />
                  <canvas
                    ref={canvasRef}
                    width={600}
                    height={400}
                    className="absolute inset-0 w-full h-full"
                  />
                </div>

                <p
                  className={`text-sm font-medium ${borderStatus === "success" ? "text-green-400" : borderStatus === "error" ? "text-red-400" : borderStatus === "scanning" ? "text-yellow-300" : "text-white"}`}
                >
                  {faceMsg}
                </p>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setBorderStatus("scanning");
                      setFaceMsg("Scanning...");
                      captureFace();
                    }}
                    disabled={!cameraReady || borderStatus === "scanning"}
                    className="bg-linear-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                  >
                    {borderStatus === "scanning" ? "Checking..." : "Capture"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCamera(false);
                      setBorderStatus("idle");
                    }}
                    className="border border-white/15 bg-white/5 hover:bg-white/10 text-slate-200 px-6 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Info box */}
          <div className="flex items-start gap-3 bg-cyan-500/10 border border-cyan-400/25 rounded-2xl p-4 text-xs leading-relaxed text-cyan-100/90">
            <LockKeyhole size={17} className="mt-0.5 shrink-0 text-cyan-300" />
            <p>
              <span className="font-semibold text-white">Employee ID</span> and{" "}
              <span className="font-semibold text-white">Password</span> will be
              auto-generated and shown on the next screen so you can share them
              with the employee directly.
            </p>
          </div>

          {/* Submit */}
          <Button
            text={loading ? "Creating..." : "Create Employee →"}
            onClick={handleSubmit}
            disabled={loading}
            className="w-full bg-linear-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed text-white py-4 rounded-2xl font-bold shadow-lg shadow-cyan-500/20 transition cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}
