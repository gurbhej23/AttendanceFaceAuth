// src/pages/Register.tsx
import { useState, useRef, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import Webcam from "react-webcam";
import API, { FACE_REQUEST_TIMEOUT_MS } from "../services/api";
import Input from "../components/Input";
import Button from "../components/Button";
import MessageOverlay from "../components/MessageOverlay";
import StylishSelect, {
  DEPARTMENT_ROLES,
  DEPARTMENTS,
} from "../components/StylishSelect";
import {
  BadgeCheck,
  FileText,
  KeyRound,
  Mail,
  Phone,
  ScanFace,
  ShieldCheck,
  UserRound,
} from "lucide-react";

type Step = "form" | "otp" | "method" | "face" | "pin";
type VerifyMethod = "email" | "phone";
type BorderStatus = "idle" | "scanning" | "success" | "error";

export default function Register() {
  const navigate = useNavigate();
  const webcamRef = useRef<Webcam>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);

  const [step, setStep] = useState<Step>("form");
  const [verifyMethod, setVerifyMethod] = useState<VerifyMethod>("email");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [borderStatus, setBorderStatus] = useState<BorderStatus>("idle");
  const [cameraReady, setCameraReady] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [message, setMessage] = useState("Position your face in the oval");

  // OTP & PIN state
  const [otp, setOtp] = useState("");
  const [otpVerified, setOtpVerified] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [attendancePin, setAttendancePin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [cvFileName, setCvFileName] = useState("");
  const [cvFile, setCvFile] = useState("");
  const [overlay, setOverlay] = useState<{
    title: string;
    message?: string;
    tone?: "info" | "success" | "error";
    loading?: boolean;
  } | null>(null);

  // Form — only name + email + optional phone
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    department: "IT",
    designation: "Software Engineer",
  });

  // ── Resend cooldown ───────────────────────────────────────────────────────
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  // ── Validators ────────────────────────────────────────────────────────────
  const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const isValidPhone = (v: string) =>
    /^\+?[0-9]{10,15}$/.test(v.replace(/\s/g, ""));

  const fileToDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsDataURL(file);
    });

  const isPdfFile = (file: File) =>
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

  // ── Send OTP ──────────────────────────────────────────────────────────────
  const sendOtp = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await API.post("/employees/send-registration-otp/", {
        email: formData.email,
      });

      if (response.data.success) {
        setResendCooldown(60);
        setStep("otp");
      } else {
        setError(response.data.error || "Failed to send OTP");
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setError(e.response?.data?.error || "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  // ── Verify OTP ────────────────────────────────────────────────────────────
  const verifyOtp = async () => {
    if (!otp.trim() || otp.length < 6) {
      setError("Please enter the 6-digit OTP");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await API.post("/employees/verify-registration-otp/", {
        email: formData.email,
        otp: otp.trim(),
      });

      if (response.data.success) {
        setOtpVerified(true);
        setError("");
        setTimeout(() => setStep("method"), 700);
      } else {
        setError(response.data.error || "Invalid OTP");
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setError(e.response?.data?.error || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  // ── Image quality check ───────────────────────────────────────────────────
  const checkImageQuality = (
    imageSrc: string,
  ): Promise<{ passed: boolean; reason: string }> => {
    return new Promise((resolve) => {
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
      img.src = imageSrc;
    });
  };

  // ── Canvas overlay ────────────────────────────────────────────────────────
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

    const borderColor =
      status === "success"
        ? "#22c55e"
        : status === "error"
          ? "#ef4444"
          : status === "scanning"
            ? "#facc15"
            : "#ffffff";

    ctx.save();
    ctx.shadowBlur = 18;
    ctx.strokeStyle = borderColor;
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
  }, [borderStatus]);

  // ── Capture face ──────────────────────────────────────────────────────────
  const captureFace = async () => {
    for (let attempt = 1; attempt <= 3; attempt++) {
      const imageSrc = webcamRef.current?.getScreenshot({
        width: 1280,
        height: 720,
      });
      if (!imageSrc) {
        setMessage("Failed to capture image");
        setBorderStatus("error");
        return;
      }
      const { passed, reason } = await checkImageQuality(imageSrc);
      if (!passed) {
        setBorderStatus("error");
        setMessage(reason);
        if (attempt < 3) {
          await new Promise((r) => setTimeout(r, 800));
          setBorderStatus("scanning");
          setMessage("Position your face in the oval");
          continue;
        }
        return;
      }
      setCapturedImage(imageSrc);
      setBorderStatus("success");
      setMessage("✅ Face captured successfully!");
      return;
    }
  };

  // ── Register submit ───────────────────────────────────────────────────────
  const handleRegisterSubmit = async (method: "face" | "pin" = "face") => {
    if (method === "face" && !capturedImage) {
      setError("Please capture your face");
      return;
    }
    if (method === "pin") {
      const trimmedPin = attendancePin.trim();
      if (!/^\d{4,6}$/.test(trimmedPin)) {
        setError("Attendance PIN must be 4 to 6 digits");
        return;
      }
      if (trimmedPin !== confirmPin.trim()) {
        setError("PIN and Confirm PIN do not match");
        return;
      }
    }
    if (!cvFile) {
      setError("Please upload your CV");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const payload =
        method === "face"
          ? {
            name: formData.name,
            email: formData.email,
            phone: formData.phone,
            department: formData.department,
            designation: formData.designation,
            registration_method: "face",
            image: capturedImage,
            cv_file: cvFile,
            cv_file_name: cvFileName,
          }
          : {
            name: formData.name,
            email: formData.email,
            phone: formData.phone,
            department: formData.department,
            designation: formData.designation,
            registration_method: "pin",
            attendance_pin: attendancePin.trim(),
            cv_file: cvFile,
            cv_file_name: cvFileName,
          };

      const response = await API.post(
        "/employees/register/",
        payload,
        { timeout: FACE_REQUEST_TIMEOUT_MS },
      );
      if (response.data.success) {
        const credentials = response.data.credentials;
        const successMessage = credentials
          ? `${response.data.message}\n\nEmployee ID: ${credentials.employee_id}\nTemporary password: ${credentials.password}`
          : response.data.message ||
          `Your Employee ID and password have been sent to ${formData.email}.`;
        setOverlay({
          title: "Registration successful",
          message: successMessage,
          tone: "success",
          loading: !credentials,
        });
        if (!credentials) {
          setTimeout(() => navigate("/"), 2000);
        }
      } else {
        setError(response.data.error || "Registration failed");
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setError(e.response?.data?.error || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  // ════════════════════════════════════════════════════════════════════════════
  const handleRegistrationContinue = () => {
    if (!formData.name.trim()) {
      setError("Please enter your name");
      return;
    }
    if (!formData.email.trim()) {
      setError("Please enter your email");
      return;
    }
    if (!isValidEmail(formData.email)) {
      setError("Please enter a valid email");
      return;
    }
    if (!cvFile) {
      setError("Please upload your CV");
      return;
    }
    if (verifyMethod === "phone") {
      if (!formData.phone.trim()) {
        setError("Please enter your phone number");
        return;
      }
      if (!isValidPhone(formData.phone)) {
        setError("Please enter a valid phone number (10-15 digits)");
        return;
      }
    }
    setError("");
    sendOtp();
  };

  const renderFormStep = () => (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-transparent p-6">
      {overlay && (
        <MessageOverlay
          title={overlay.title}
          message={overlay.message}
          tone={overlay.tone}
          loading={overlay.loading}
        />
      )}
      <div className="pointer-events-none absolute -left-25 -top-30 h-87.5 w-87.5 rounded-full bg-blue-500/20 blur-3xl animate-pulse" />
      <div className="pointer-events-none absolute -bottom-30 -right-25 h-87.5 w-87.5 rounded-full bg-cyan-500/20 blur-3xl animate-pulse" />

      <div className="relative grid w-full max-w-6xl gap-5 rounded-[34px] border border-white/15 bg-linear-to-br from-white/10 via-white/5 to-slate-900/75 p-5 shadow-2xl shadow-black/60 backdrop-blur-2xl lg:grid-cols-[260px_1fr_270px]">
        <section className="relative z-10 flex flex-col justify-between rounded-[26px] border border-white/12 bg-slate-950/55 p-6 shadow-inner">
          <div>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/35 bg-cyan-500/15 text-cyan-300 shadow-lg shadow-cyan-500/20">
              <BadgeCheck size={28} />
            </div>
            <h1 className="mt-4 text-center bg-linear-to-r from-white via-blue-100 to-cyan-300 bg-clip-text text-3xl font-bold text-transparent">
              Attendance
            </h1>
            <p className="mt-1 text-center text-xs text-slate-400">
              Smart Face Recognition System
            </p>

            <div className="mt-7 space-y-2.5">
              {[
                ["1", "Employee details", true],
                ["2", "Email verification", false],
                ["3", "Face or PIN setup", false],
              ].map(([number, label, active]) => (
                <div
                  key={String(label)}
                  className={`flex items-center gap-3 rounded-2xl border p-3 text-xs sm:text-sm ${
                    active
                      ? "border-cyan-400/40 bg-linear-to-r from-blue-600/25 to-cyan-500/15 text-cyan-200 shadow-md shadow-cyan-500/10"
                      : "border-white/10 bg-slate-950/60 text-slate-400"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                      active
                        ? "bg-linear-to-r from-blue-600 to-cyan-500 text-white"
                        : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {number}
                  </span>
                  <span className="font-semibold">{label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-cyan-400/20 bg-cyan-500/10 p-4 text-xs leading-5 text-cyan-100/90">
            Account credentials are generated after verification and sent to your
            registered email.
          </div>
        </section>

        <section className="rounded-[26px] border border-white/12 bg-slate-950/45 p-6 shadow-inner">
          <div className="mb-5">
            <span className="inline-block rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-cyan-300">
              Onboarding · Step 1
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-white">
              Create Employee Account
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Fill in your personal, role, and CV details below
            </p>
          </div>

          <div className="grid gap-3.5">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Full Name *
              <div className="relative mt-1.5">
                <UserRound
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <Input
                  type="text"
                  placeholder="Enter full name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full rounded-2xl border border-white/15 bg-slate-950/80 py-3.5 pl-11 pr-4 text-sm font-normal normal-case text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400"
                />
              </div>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Email Address *
                <div className="relative mt-1.5">
                  <Mail
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <Input
                    type="email"
                    placeholder="employee@company.com"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="w-full rounded-2xl border border-white/15 bg-slate-950/80 py-3.5 pl-11 pr-4 text-sm font-normal normal-case text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400"
                  />
                </div>
              </label>

              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Phone Number
                <div className="relative mt-1.5">
                  <Phone
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <Input
                    type="tel"
                    placeholder="+91 9876543210"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    className="w-full rounded-2xl border border-white/15 bg-slate-950/80 py-3.5 pl-11 pr-4 text-sm font-normal normal-case text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400"
                  />
                </div>
              </label>
            </div>

            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              CV / Resume (PDF) *
              <div className="relative mt-1.5">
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
                      setError("CV file must be 5MB or smaller");
                      e.target.value = "";
                      return;
                    }
                    try {
                      setCvFile(await fileToDataUrl(file));
                      setCvFileName(file.name);
                      setError("");
                    } catch {
                      setError("Could not read selected CV");
                    }
                  }}
                  className="w-full rounded-2xl border border-white/15 bg-slate-950/80 py-3 pl-11 pr-4 text-xs font-normal normal-case text-slate-300 file:mr-3 file:rounded-xl file:border-0 file:bg-linear-to-r file:from-blue-600 file:to-cyan-500 file:px-3.5 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:opacity-90 cursor-pointer"
                />
              </div>
              <span className="mt-1.5 block truncate text-[11px] font-normal normal-case text-slate-500">
                {cvFileName || "PDF only, max 5MB"}
              </span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <span>Department *</span>
                <StylishSelect
                  value={formData.department}
                  options={DEPARTMENTS}
                  onChange={(nextDept) => {
                    const roles = DEPARTMENT_ROLES[nextDept] || [];
                    const nextRole = roles.includes(formData.designation)
                      ? formData.designation
                      : roles[0] || "";
                    setFormData({
                      ...formData,
                      department: nextDept,
                      designation: nextRole,
                    });
                  }}
                />
              </div>

              <div className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <span>Job Role *</span>
                <StylishSelect
                  value={formData.designation}
                  options={DEPARTMENT_ROLES[formData.department] || DEPARTMENT_ROLES.IT}
                  onChange={(nextRole) =>
                    setFormData({ ...formData, designation: nextRole })
                  }
                />
              </div>
            </div>
          </div>
          {error && (
            <div className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 p-3.5 text-center text-xs text-red-300">
              {error}
            </div>
          )}
        </section>

        <section className="flex flex-col justify-between rounded-[26px] border border-white/12 bg-slate-950/55 p-6 shadow-inner">
          <div>
            <p className="text-base font-bold text-white">Verification</p>
            <p className="mt-1 text-xs text-slate-400">
              Choose how to verify your identity
            </p>

            <div className="mt-4 grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => setVerifyMethod("email")}
                className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left text-xs font-semibold transition cursor-pointer ${
                  verifyMethod === "email"
                    ? "border-cyan-400/50 bg-linear-to-r from-blue-600/25 to-cyan-500/15 text-cyan-200 shadow-md shadow-cyan-500/10"
                    : "border-white/10 bg-slate-950/60 text-slate-400 hover:border-white/25"
                }`}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300">
                  <Mail size={16} />
                </span>
                <span>Email OTP</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!formData.phone) {
                    setError(
                      "Enter a phone number first to use SMS verification",
                    );
                    return;
                  }
                  setError(
                    "SMS verification is not available yet. Please use Email OTP.",
                  );
                }}
                className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left text-xs font-semibold transition cursor-pointer ${
                  verifyMethod === "phone"
                    ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                    : "border-white/10 bg-slate-950/60 text-slate-400 hover:border-white/25"
                }`}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-800 text-slate-400">
                  <Phone size={16} />
                </span>
                <span>SMS OTP</span>
              </button>
            </div>

            <div className="mt-5 space-y-2.5">
              <div className="flex items-start gap-2.5 rounded-2xl border border-white/10 bg-slate-950/60 p-3.5">
                <ShieldCheck className="mt-0.5 shrink-0 text-blue-300" size={17} />
                <p className="text-xs leading-5 text-slate-300">
                  Email verification is required before Step 3 opens.
                </p>
              </div>
              <div className="flex items-start gap-2.5 rounded-2xl border border-white/10 bg-slate-950/60 p-3.5">
                <ScanFace className="mt-0.5 shrink-0 text-cyan-300" size={17} />
                <p className="text-xs leading-5 text-slate-300">
                  Choose Face Scan or Attendance PIN in Step 3.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <Button
              text={loading ? "Sending OTP..." : "Verify & Continue →"}
              onClick={handleRegistrationContinue}
              disabled={loading}
              className="w-full bg-linear-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 py-3.5 text-sm text-white font-bold shadow-lg shadow-cyan-500/25 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            />

            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 text-center border-t border-white/10 pt-4">
              <p className="text-xs text-slate-400">Already registered?</p>
              <Link
                to="/"
                className="text-xs font-semibold text-cyan-300 transition hover:text-cyan-200"
              >
                Login
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );

  // STEP 1 — FORM
  // ════════════════════════════════════════════════════════════════════════════
  if (step === "form") {
    return renderFormStep();
  }

  if (false) {
    return (
      <div className="min-h-screen bg-linear-to-br from-[#020617] via-[#0f172a] to-[#111827] flex items-center justify-center p-6 relative overflow-hidden">
        {overlay && (
          <MessageOverlay
            title={overlay?.title || ""}
            message={overlay?.message}
            tone={overlay?.tone}
            loading={overlay?.loading}
          />
        )}
        <div className="absolute -top-30 -left-25 w-87.5 h-87.5 bg-blue-500/20 blur-3xl rounded-full" />
        <div className="absolute -bottom-30 -right-25 w-87.5 h-87.5 bg-cyan-500/20 blur-3xl rounded-full" />

        <div className="relative w-full max-w-md bg-white/5 backdrop-blur-2xl border border-white/10 shadow-2xl rounded-[36px] p-8">
          <div className="text-center mb-6">
            <h1 className="text-4xl font-bold text-white">Register</h1>
            <p className="text-slate-400 mt-2 text-sm">
              Create your employee account
            </p>
          </div>

          <div className="space-y-5">
            {/* NAME */}
            <div>
              <label className="text-slate-300 text-sm mb-2 block">
                <span>Full Name *</span>
              </label>
              <Input
                type="text"
                placeholder="Enter full name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="w-full p-4 rounded-2xl bg-slate-900/70 border border-slate-700 text-white placeholder-slate-500 outline-none focus:border-blue-500 transition"
              />
            </div>

            {/* EMAIL */}
            <div>
              <label className="text-slate-300 text-sm mb-2 block">
                <span>Email Address *</span>
              </label>
              <Input
                type="email"
                placeholder="Enter email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                className="w-full p-4 rounded-2xl bg-slate-900/70 border border-slate-700 text-white placeholder-slate-500 outline-none focus:border-blue-500 transition"
              />
            </div>

            <div>
              <label className="text-slate-300 text-sm mb-2 block">
                <span>CV / Resume *</span>
                <span className="text-slate-500 text-xs">
                  {" "}
                  (only PDF is required)
                </span>
              </label>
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
                    setError("CV file must be 5MB or smaller");
                    e.target.value = "";
                    return;
                  }
                  try {
                    setCvFile(await fileToDataUrl(file));
                    setCvFileName(file.name);
                    setError("");
                  } catch {
                    setError("Could not read selected CV");
                  }
                }}
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 p-4 text-sm text-slate-300 file:mr-4 file:rounded-xl file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:font-semibold file:text-white hover:file:bg-blue-700"
              />
              {cvFileName && (
                <p className="mt-2 truncate text-xs text-blue-300">
                  {cvFileName}
                </p>
              )}
            </div>

            {/* PHONE (optional) */}
            <div>
              <label className="text-slate-300 text-sm mb-2 block">
                <span>Phone Number </span>
                <span className="text-slate-500 text-xs">(optional)</span>
              </label>
              <Input
                type="tel"
                placeholder="+91"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
                className="w-full p-4 rounded-2xl bg-slate-900/70 border border-slate-700 text-white placeholder-slate-500 outline-none focus:border-blue-500 transition"
              />
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-300 p-4 rounded-2xl mb-5 text-center text-sm">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-slate-300 text-sm block">
                  <span>Department *</span>
                </label>
                <StylishSelect
                  value={formData.department}
                  options={DEPARTMENTS}
                  onChange={(nextDept) => {
                    const roles = DEPARTMENT_ROLES[nextDept] || [];
                    const nextRole = roles.includes(formData.designation)
                      ? formData.designation
                      : roles[0] || "";
                    setFormData({
                      ...formData,
                      department: nextDept,
                      designation: nextRole,
                    });
                  }}
                />
              </div>
              <div>
                <label className="text-slate-300 text-sm block">
                  <span>Job Role *</span>
                </label>
                <StylishSelect
                  value={formData.designation}
                  options={DEPARTMENT_ROLES[formData.department] || DEPARTMENT_ROLES.IT}
                  onChange={(nextRole) =>
                    setFormData({ ...formData, designation: nextRole })
                  }
                />
              </div>
            </div>

            {/* VERIFICATION METHOD */}
            <div>
              <label className="text-slate-300 text-sm mb-3 block">
                Verify via
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setVerifyMethod("email")}
                  className={`p-3 rounded-2xl border text-sm font-medium transition-all ${verifyMethod === "email"
                      ? "border-blue-500 bg-blue-500/20 text-blue-300"
                      : "border-slate-700 bg-slate-900/50 text-slate-400 hover:border-slate-500"
                    }`}
                >
                  📧 Email OTP
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!formData.phone) {
                      setError(
                        "Enter a phone number first to use SMS verification",
                      );
                      return;
                    }
                    setError(
                      "SMS verification is not available yet. Please use Email OTP.",
                    );
                  }}
                  className={`p-3 rounded-2xl border text-sm font-medium transition-all ${verifyMethod === "phone"
                      ? "border-cyan-500 bg-cyan-500/20 text-cyan-300"
                      : "border-slate-700 bg-slate-900/50 text-slate-400 hover:border-slate-500"
                    }`}
                >
                  📱 SMS OTP
                </button>
              </div>
            </div>

            {/* Info banner */}
            <div className="bg-blue-500/10 border border-blue-500/30 text-blue-300 p-4 rounded-2xl text-sm text-center leading-relaxed">
              🔐 Your <span className="font-semibold">Employee ID</span> and{" "}
              <span className="font-semibold">Password</span> will be
              auto-generated and sent to your{" "}
              {verifyMethod === "email" ? "email" : "phone"} after registration.
            </div>

            {/* CONTINUE */}
            <Button
              text={loading ? "Sending OTP..." : "Verify & Continue →"}
              onClick={() => {
                if (!formData.name.trim()) {
                  setError("Please enter your name");
                  return;
                }
                if (!formData.email.trim()) {
                  setError("Please enter your email");
                  return;
                }
                if (!isValidEmail(formData.email)) {
                  setError("Please enter a valid email");
                  return;
                }
                if (!cvFile) {
                  setError("Please upload your CV");
                  return;
                }
                if (verifyMethod === "phone") {
                  if (!formData.phone.trim()) {
                    setError("Please enter your phone number");
                    return;
                  }
                  if (!isValidPhone(formData.phone)) {
                    setError(
                      "Please enter a valid phone number (10–15 digits)",
                    );
                    return;
                  }
                }
                setError("");
                sendOtp();
              }}
              disabled={loading}
              className="btn-3d w-full bg-linear-to-r from-blue-600 to-cyan-500 hover:shadow-xl hover:shadow-blue-500/30 transition-all duration-300 p-4 rounded-2xl text-white font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            />

            <div className="text-center pt-2 flex gap-2 items-center justify-center">
              <p className="text-slate-400 text-sm">Already have an account?</p>
              <Link
                to="/"
                className="text-blue-400 hover:text-blue-300 font-semibold transition"
              >
                Login
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════════
  // STEP 2 — OTP
  // ════════════════════════════════════════════════════════════════════════════
  if (step === "otp") {
    const contactDisplay =
      verifyMethod === "email" ? formData.email : formData.phone;
    const methodLabel = verifyMethod === "email" ? "📧 Email" : "📱 SMS";

    return (
      <div className="min-h-screen bg-linear-to-br from-[#020617] via-[#0f172a] to-[#111827] flex items-center justify-center p-6 relative overflow-hidden">
        {overlay && (
          <MessageOverlay
            title={overlay.title}
            message={overlay.message}
            tone={overlay.tone}
            loading={overlay.loading}
          />
        )}
        <div className="pointer-events-none absolute -left-25 -top-30 h-87.5 w-87.5 rounded-full bg-blue-500/20 blur-3xl animate-pulse" />
        <div className="pointer-events-none absolute -bottom-30 -right-25 h-87.5 w-87.5 rounded-full bg-cyan-500/20 blur-3xl animate-pulse" />

        <div className="relative grid w-full max-w-6xl gap-5 rounded-[36px] border border-white/15 bg-white/8 p-5 shadow-2xl backdrop-blur-2xl lg:grid-cols-3">
          <section className="relative z-10 rounded-[28px] border border-white/12 bg-white/8 p-6 shadow-inner">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-slate-950/70 text-blue-200">
              <BadgeCheck size={30} />
            </div>
            <h1 className="mt-5 text-center text-3xl font-bold text-white">
              Attendance
            </h1>
            <p className="mt-1 text-center text-xs text-slate-400">
              Smart Face Recognition System
            </p>

            <div className="mt-8 space-y-3">
              {[
                ["1", "Employee details", false],
                ["2", "Email verification", true],
                ["3", "Face or PIN setup", false],
              ].map(([number, label, active]) => (
                <div
                  key={String(label)}
                  className={`flex items-center gap-3 rounded-2xl border p-3 text-sm ${active
                      ? "border-blue-400/40 bg-blue-500/15 text-blue-200"
                      : "border-slate-700 bg-slate-950/50 text-slate-400"
                    }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${active
                        ? "bg-linear-to-r from-blue-600 to-cyan-500 text-white"
                        : "bg-slate-800 text-slate-400"
                      }`}
                  >
                    {number}
                  </span>
                  <span className="font-semibold">{label}</span>
                </div>
              ))}
            </div>

            <div className="mt-8 rounded-2xl border border-cyan-400/20 bg-cyan-500/10 p-4 text-sm leading-6 text-cyan-100">
              Account credentials are generated after verification and sent to
              the selected contact method.
            </div>
          </section>

          <div className="flex flex-col justify-center">
            <div className="text-center mb-6">
              <div className="w-20 h-20 rounded-3xl bg-blue-500/20 flex items-center justify-center text-4xl mx-auto mb-4">
                {verifyMethod === "email" ? "📧" : "📱"}
              </div>
              <h1 className="text-3xl font-bold text-white">
                Verify {methodLabel}
              </h1>
              <p className="text-slate-400 mt-2 text-sm">
                We sent a 6-digit OTP to
              </p>
              <p className="text-blue-400 font-semibold mt-1">
                {contactDisplay}
              </p>
            </div>

            {otpVerified && (
              <div className="bg-green-500/10 border border-green-500/30 text-green-300 p-4 rounded-2xl mb-5 text-center text-sm">
                ✅ Verified! Choose your attendance method...
              </div>
            )}

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-300 p-4 rounded-2xl mb-5 text-center text-sm">
                {error}
              </div>
            )}

            <div className="space-y-5">
              <div>
                <label className="text-slate-300 text-sm mb-2 block">
                  Enter OTP
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="_ _ _ _ _ _"
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value.replace(/\D/g, ""));
                    setError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") verifyOtp();
                  }}
                  className="w-full p-4 rounded-2xl bg-slate-900/70 border border-slate-700 text-white placeholder-slate-500 outline-none focus:border-blue-500 transition text-center text-2xl tracking-[0.5em] font-mono"
                />
              </div>

              <Button
                text={loading ? "Verifying..." : "Verify OTP"}
                onClick={verifyOtp}
                disabled={loading || otpVerified}
                className="w-full bg-linear-to-r from-blue-600 to-cyan-500 hover:scale-[1.02] transition-all duration-300 p-4 rounded-2xl text-white font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              />

              <div className="text-center">
                {resendCooldown > 0 ? (
                  <p className="text-slate-500 text-sm">
                    Resend in{" "}
                    <span className="text-blue-400 font-semibold">
                      {resendCooldown}s
                    </span>
                  </p>
                ) : (
                  <button
                    onClick={() => {
                      setOtp("");
                      setError("");
                      sendOtp();
                    }}
                    disabled={loading}
                    className="text-blue-400 hover:text-blue-300 text-sm font-semibold transition cursor-pointer disabled:opacity-50"
                  >
                    Resend OTP
                  </button>
                )}
              </div>

              {/* Switch method */}
              {formData.phone && (
                <div className="text-center">
                  <button
                    onClick={() => {
                      setVerifyMethod(
                        verifyMethod === "email" ? "phone" : "email",
                      );
                      setOtp("");
                      setError("");
                      setStep("form");
                    }}
                    className="text-slate-500 hover:text-slate-300 text-xs transition"
                  >
                    Switch to {verifyMethod === "email" ? "SMS" : "Email"}{" "}
                    verification
                  </button>
                </div>
              )}

              <button
                onClick={() => {
                  setStep("form");
                  setOtp("");
                  setError("");
                  setOtpVerified(false);
                }}
                className="w-full text-slate-400 hover:text-white text-sm transition cursor-pointer"
              >
                ← Back to form
              </button>
            </div>
          </div>
          <section className="rounded-[28px] border border-white/12 bg-white/8 p-6 shadow-inner">
            <p className="text-lg font-semibold text-white">Verification</p>

            <div className="mt-6 space-y-3">
              <div className="flex items-start gap-3 rounded-2xl border border-slate-700 bg-slate-950/50 p-4">
                <ShieldCheck className="mt-0.5 text-blue-300" size={20} />
                <p className="text-sm leading-6 text-slate-300">
                  Email verification is required before face enrollment opens.
                </p>
              </div>
              <div className="flex items-start gap-3 rounded-2xl border border-slate-700 bg-slate-950/50 p-4">
                <ScanFace className="mt-0.5 text-cyan-300" size={20} />
                <p className="text-sm leading-6 text-slate-300">
                  A clear face capture is used for attendance verification.
                </p>
              </div>
              <div className="flex items-start gap-3 rounded-2xl border border-slate-700 bg-slate-950/50 p-4">
                <KeyRound className="mt-0.5 text-blue-300" size={20} />
                <p className="text-sm leading-6 text-slate-300">
                  Employee ID and password are issued after registration.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════════
  // STEP 3A — CHOOSE VERIFICATION METHOD (FACE SCAN OR CREATE PIN)
  // ════════════════════════════════════════════════════════════════════════════
  if (step === "method") {
    return (
      <div className="min-h-screen bg-transparent flex items-center justify-center p-6 relative overflow-hidden">
        <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl animate-pulse" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-cyan-500/20 blur-3xl animate-pulse" />

        <div className="relative w-full max-w-4xl rounded-[36px] border border-white/15 bg-white/8 p-6 sm:p-8 shadow-2xl backdrop-blur-2xl">
          <div className="text-center mb-8">
            <span className="inline-block rounded-full border border-cyan-400/30 bg-cyan-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-cyan-300">
              Step 3 of 3
            </span>
            <h1 className="mt-3 text-3xl sm:text-4xl font-bold text-white">
              Choose Attendance Method
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Select how you want to verify your daily attendance
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setError("");
                setStep("face");
              }}
              className="group flex flex-col items-center text-center rounded-[28px] border border-cyan-400/30 bg-linear-to-br from-cyan-500/15 to-blue-600/10 p-7 hover:border-cyan-300 cursor-pointer"
            >
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-linear-to-br from-cyan-500 to-blue-600 text-white shadow-xl shadow-cyan-500/25">
                <ScanFace size={38} />
              </div>
              <h2 className="mt-5 text-xl font-bold text-white">
                Face Scan Enrollment
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Use your camera to register your face for contactless biometric check-in.
              </p>
              <span className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cyan-500/20 px-4 py-2 text-xs font-semibold text-cyan-200">
                Choose Face Scan →
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setError("");
                setStep("pin");
              }}
              className="group flex flex-col items-center text-center rounded-[28px] border border-violet-400/30 bg-linear-to-br from-violet-500/15 to-indigo-600/10 p-7 hover:border-violet-300 cursor-pointer"
            >
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-linear-to-br from-violet-500 to-indigo-600 text-white shadow-xl shadow-violet-500/25">
                <KeyRound size={36} />
              </div>
              <h2 className="mt-5 text-xl font-bold text-white">
                Create Attendance PIN
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Set a personal 4–6 digit PIN to verify your attendance without a camera.
              </p>
              <span className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-500/20 px-4 py-2 text-xs font-semibold text-violet-200">
                Create PIN →
              </span>
            </button>
          </div>

          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => {
                setError("");
                setStep("otp");
              }}
              className="text-sm text-slate-400 hover:text-white transition cursor-pointer"
            >
              ← Back to OTP verification
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════════
  // STEP 3B — CREATE ATTENDANCE PIN
  // ════════════════════════════════════════════════════════════════════════════
  if (step === "pin") {
    return (
      <div className="min-h-screen bg-transparent flex items-center justify-center p-6 relative overflow-hidden">
        {overlay && (
          <MessageOverlay
            title={overlay.title}
            message={overlay.message}
            tone={overlay.tone}
            loading={overlay.loading}
          />
        )}
        <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl animate-pulse" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl animate-pulse" />

        <div className="relative w-full max-w-lg rounded-[36px] border border-white/15 bg-white/8 p-8 shadow-2xl backdrop-blur-2xl">
          <div className="text-center mb-6">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-violet-500 to-indigo-600 text-white shadow-xl shadow-violet-500/25">
              <KeyRound size={30} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">
              Create Attendance PIN
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Choose a 4 to 6 digit numeric PIN for{" "}
              <span className="text-violet-300 font-semibold">{formData.email}</span>
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-center text-sm text-red-300">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Attendance PIN (4–6 digits)
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder="Enter 4–6 digit PIN"
                value={attendancePin}
                onChange={(e) => {
                  setAttendancePin(e.target.value.replace(/\D/g, ""));
                  setError("");
                }}
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 p-4 text-center text-xl tracking-[0.4em] font-mono text-white outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Confirm PIN
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder="Re-enter PIN"
                value={confirmPin}
                onChange={(e) => {
                  setConfirmPin(e.target.value.replace(/\D/g, ""));
                  setError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleRegisterSubmit("pin");
                  }
                }}
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 p-4 text-center text-xl tracking-[0.4em] font-mono text-white outline-none focus:border-violet-500"
              />
            </div>

            <Button
              text={loading ? "Registering..." : "Complete Registration →"}
              onClick={() => void handleRegisterSubmit("pin")}
              disabled={loading}
              className="w-full bg-linear-to-r from-violet-600 to-indigo-500 p-4 rounded-2xl text-white font-bold cursor-pointer disabled:opacity-50"
            />

            <button
              type="button"
              onClick={() => {
                setError("");
                setStep("method");
              }}
              className="w-full text-center text-sm text-slate-400 hover:text-white transition cursor-pointer"
            >
              ← Choose another method
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════════
  // STEP 3 — FACE CAPTURE
  // ════════════════════════════════════════════════════════════════════════════
  return (
    <div className="min-h-screen bg-slate-950/40 flex flex-col items-center justify-center p-5">
      {overlay && (
        <MessageOverlay
          title={overlay.title}
          message={overlay.message}
          tone={overlay.tone}
          loading={overlay.loading}
        />
      )}
      <h1 className="text-3xl text-white mb-1 font-semibold">
        Capture Your Face
      </h1>
      <p className="text-gray-400 mb-2 text-sm">
        Position your face inside the oval
      </p>

      <div className="mb-5 bg-blue-500/10 border border-blue-500/30 text-blue-300 px-5 py-3 rounded-2xl text-sm text-center max-w-sm">
        After capture, your <span className="font-semibold">Employee ID</span>{" "}
        &amp; <span className="font-semibold">Password</span> will be sent to{" "}
        <span className="font-semibold">
          {verifyMethod === "email" ? formData.email : formData.phone}
        </span>
      </div>

      <div
        className={`relative w-full max-w-xl aspect-video rounded-4xl overflow-hidden ring-4 shadow-lg transition-all ${borderStatus === "success"
            ? "ring-green-500 shadow-green-500/40"
            : borderStatus === "error"
              ? "ring-red-500 shadow-red-500/40"
              : borderStatus === "scanning"
                ? "ring-yellow-400 shadow-yellow-400/30"
                : "ring-white/30"
          }`}
      >
        {!capturedImage ? (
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
              width: "100%",
              height: "100%",
              top: "0",
              left: "0",
              objectFit: "cover",
            }}
          />
        ) : (
          <img
            src={capturedImage}
            alt="Captured face"
            style={{
              position: "absolute",
              width: "100%",
              height: "100%",
              top: "0",
              left: "0",
              objectFit: "cover",
            }}
          />
        )}
        <canvas
          ref={canvasRef}
          width={600}
          height={400}
          className="absolute inset-0 w-full h-full"
        />
      </div>

      <p
        className={`mt-4 text-lg font-medium ${borderStatus === "success"
            ? "text-green-400"
            : borderStatus === "error"
              ? "text-red-400"
              : borderStatus === "scanning"
                ? "text-yellow-300"
                : "text-white"
          }`}
      >
        {message}
      </p>

      {borderStatus === "success" ? (
        <button
          onClick={() => void handleRegisterSubmit("face")}
          disabled={loading}
          className="mt-6 px-8 py-3 bg-green-600 hover:bg-green-700 text-white rounded-2xl font-bold disabled:opacity-50 transition cursor-pointer"
        >
          {loading ? "Registering..." : "Complete Registration →"}
        </button>
      ) : (
        <button
          onClick={() => {
            setBorderStatus("scanning");
            setMessage("Position your face in the oval");
            captureFace();
          }}
          disabled={!cameraReady || borderStatus === "scanning"}
          className="mt-6 px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold disabled:opacity-50 transition"
        >
          {borderStatus === "scanning" ? "Checking..." : "Capture Face"}
        </button>
      )}

      {capturedImage && borderStatus !== "success" && (
        <button
          onClick={() => {
            setCapturedImage(null);
            setBorderStatus("idle");
            setMessage("Position your face in the oval");
          }}
          className="mt-3 text-gray-400 hover:text-white text-sm transition"
        >
          🔄 Retake photo
        </button>
      )}

      <button
        onClick={() => {
          setCapturedImage(null);
          setBorderStatus("idle");
          setMessage("Position your face in the oval");
          setStep("method");
        }}
        className="mt-4 text-gray-400 hover:text-white text-sm transition cursor-pointer"
      >
        ← Back to method selection
      </button>

      {error && (
        <div className="bg-red-500/20 border border-red-500 text-red-300 p-4 rounded-xl mt-4 text-sm max-w-md text-center">
          {error}
        </div>
      )}
    </div>
  );
}
