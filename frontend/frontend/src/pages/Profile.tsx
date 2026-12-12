import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type SyntheticEvent,
} from "react";
import { useNavigate } from "react-router-dom";
import Webcam from "react-webcam";
import API, { FACE_REQUEST_TIMEOUT_MS } from "../services/api";
import Button from "../components/Button";
import Input from "../components/Input";
import StylishSelect, {
  DEPARTMENT_ROLES,
  DEPARTMENTS,
} from "../components/StylishSelect";
import ReactCrop, {
  centerCrop,
  makeAspectCrop,
  type Crop,
  type PixelCrop,
} from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Camera,
  FileText,
  LockKeyhole,
  Mail,
  Phone,
  ScanFace,
  Upload,
  UserRound,
  X,
} from "lucide-react";

interface EmployeeProfile {
  employee_id: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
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

export default function Profile() {
  const navigate = useNavigate();
  const webcamRef = useRef<Webcam>(null);
  const cropImageRef = useRef<HTMLImageElement>(null);
  const [profile, setProfile] = useState<EmployeeProfile | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [department, setDepartment] = useState("IT");
  const [designation, setDesignation] = useState("Software Engineer");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [cvFile, setCvFile] = useState("");
  const [cvFileName, setCvFileName] = useState("");
  const [showFaceEnrollment, setShowFaceEnrollment] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [faceSaving, setFaceSaving] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  const [showImageModal, setShowImageModal] = useState(false);

  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const employeeId = localStorage.getItem("employee_id") || "";

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const loadProfile = useCallback(async () => {
    if (!employeeId) {
      navigate("/", { replace: true });
      return;
    }
    try {
      setLoading(true);
      const res = await API.get("/employees/profile/", {
        params: { employee_id: employeeId },
      });
      const data = res.data.employee as EmployeeProfile;
      setProfile(data);
      setName(data.name || "");
      setPhone(data.phone || "");
      setDepartment(data.department || "IT");
      setDesignation(data.designation || "Software Engineer");
    } catch (err) {
      showToast(getError(err, "Could not load profile"), false);
    } finally {
      setLoading(false);
    }
  }, [employeeId, navigate]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const saveProfile = async () => {
    if (!name.trim()) {
      showToast("Name is required", false);
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      showToast("New passwords do not match", false);
      return;
    }
    try {
      setSaving(true);
      const res = await API.post("/employees/update-profile/", {
        employee_id: employeeId,
        name,
        phone,
        department,
        designation,
        current_password: currentPassword,
        new_password: newPassword,
        cv_file: cvFile,
        cv_file_name: cvFileName,
      });
      const data = res.data.employee as EmployeeProfile;
      setProfile(data);
      localStorage.setItem("employee_name", data.name);
      localStorage.setItem("cv_file", data.cv_file || "");
      setDepartment(data.department || "IT");
      setDesignation(data.designation || "Software Engineer");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setCvFile("");
      setCvFileName("");
      showToast(res.data.message || "Profile updated");
    } catch (err) {
      showToast(getError(err, "Profile update failed"), false);
    } finally {
      setSaving(false);
    }
  };

  const uploadCv = (file: File) => {
    const lowerName = file.name.toLowerCase();

    if (file.type !== "application/pdf" && !lowerName.endsWith(".pdf")) {
      showToast("Please choose a PDF file", false);
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const encoded = String(reader.result);
      setCvFile(encoded);
      setCvFileName(file.name);
      try {
        setSaving(true);
        const res = await API.post("/employees/update-profile/", {
          employee_id: employeeId,
          name: name || profile?.name || "",
          phone: phone || profile?.phone || "",
          department,
          designation,
          cv_file: encoded,
          cv_file_name: file.name,
        });
        const data = res.data.employee as EmployeeProfile;
        setProfile(data);
        localStorage.setItem("cv_file", data.cv_file || "");
        setCvFile("");
        setCvFileName("");
        showToast("CV updated successfully");
      } catch (err) {
        showToast(getError(err, "CV upload failed"), false);
      } finally {
        setSaving(false);
      }
    };
    reader.onerror = () => showToast("Could not read CV file", false);
    reader.readAsDataURL(file);
  };

  const uploadProfilePhoto = (file: File) => {
    if (!file.type.startsWith("image/")) {
      showToast("Please choose an image file", false);
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setSelectedImage(String(reader.result));
      setCrop(undefined);
      setCompletedCrop(undefined);
    };

    reader.readAsDataURL(file);
  };

  const getCroppedImg = async () => {
    const image = cropImageRef.current;
    if (!image || !completedCrop?.width || !completedCrop?.height) {
      showToast("Please crop the image first", false);
      return;
    }

    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = completedCrop.width;
    canvas.height = completedCrop.height;
    ctx.drawImage(
      image,
      completedCrop.x * scaleX,
      completedCrop.y * scaleY,
      completedCrop.width * scaleX,
      completedCrop.height * scaleY,
      0,
      0,
      completedCrop.width,
      completedCrop.height,
    );

    const croppedBase64 = canvas.toDataURL("image/jpeg", 0.92);

    try {
      setSaving(true);
      const res = await API.post("/employees/update-profile-photo/", {
        employee_id: employeeId,
        image: croppedBase64,
      });

      const data = res.data.employee;
      setProfile(data);
      localStorage.setItem("profile_img", data.profile_img || "");
      showToast("Profile photo updated");
      setSelectedImage(null);
      setCrop(undefined);
      setCompletedCrop(undefined);
    } catch (err) {
      showToast(getError(err, "Upload failed"), false);
    } finally {
      setSaving(false);
    }
  };

  const onCropImageLoad = (event: SyntheticEvent<HTMLImageElement>) => {
    const { width, height } = event.currentTarget;
    const centered = centerCrop(
      makeAspectCrop({ unit: "%", width: 80 }, 1, width, height),
      width,
      height,
    );
    setCrop(centered);
  };

  const captureFace = () => {
    const snap = webcamRef.current?.getScreenshot();
    if (!snap) {
      showToast("Could not capture image", false);
      return;
    }
    setCapturedImage(snap);
  };

  const saveFace = async () => {
    if (!capturedImage) {
      showToast("Capture your face first", false);
      return;
    }
    try {
      setFaceSaving(true);
      const res = await API.post(
        "/employees/update-face/",
        {
          employee_id: employeeId,
          image: capturedImage,
        },
        { timeout: FACE_REQUEST_TIMEOUT_MS },
      );
      const data = res.data.employee as EmployeeProfile;
      setProfile(data);
      localStorage.setItem("profile_img", data.profile_img || "");
      setCapturedImage(null);
      showToast(res.data.message || "Face profile updated");
    } catch (err) {
      showToast(getError(err, "Face update failed"), false);
    } finally {
      setFaceSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-transparent flex items-center justify-center text-slate-300">
        Loading profile...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-transparent px-4 py-6 text-white">
      {toast && (
        <div
          className={`fixed top-5 left-1/2 z-50 -translate-x-1/2 rounded-2xl border px-5 py-3 text-sm font-semibold shadow-xl ${
            toast.ok
              ? "border-green-500/30 bg-green-500/15 text-green-300"
              : "border-red-500/30 bg-red-500/15 text-red-300"
          }`}
        >
          {toast.msg}
        </div>
      )}

      <div className="mx-auto max-w-6xl pb-16">
        {/* Top Header */}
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
                Employee Profile
              </span>
              <h1 className="text-xl sm:text-2xl font-bold text-white mt-0.5">
                Account &amp; Biometric Settings
              </h1>
            </div>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[360px_1fr] items-start">
          {/* LEFT: EMPLOYEE CARD */}
          <section className="relative overflow-hidden rounded-4xl border border-white/15 bg-linear-to-br from-white/8 via-white/5 to-slate-900/60 p-6 shadow-2xl backdrop-blur-2xl">
            <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-cyan-500/15 blur-2xl" />

            <div className="relative flex flex-col items-center text-center">
              <div className="relative mb-4">
                <div
                  onClick={() => profile?.profile_img && setShowImageModal(true)}
                  className="h-28 w-28 overflow-hidden rounded-full border-2 border-cyan-400/40 bg-slate-800 shadow-xl shadow-cyan-500/15 cursor-pointer"
                >
                  {profile?.profile_img ? (
                    <img
                      src={getMediaUrl(profile.profile_img)}
                      alt={profile.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-blue-500 to-cyan-400 text-4xl font-bold">
                      {profile?.name?.charAt(0) || "E"}
                    </div>
                  )}
                </div>
                <span className="absolute bottom-1 right-1 h-4 w-4 rounded-full border-2 border-slate-900 bg-emerald-400" />
              </div>

              <label className="mb-4 inline-flex items-center gap-2 cursor-pointer rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-4 py-2 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20">
                <Camera size={14} />
                <span>Change Photo</span>
                <Input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadProfilePhoto(file);
                    e.target.value = "";
                  }}
                />
              </label>

              <h2 className="text-2xl font-bold text-white">{profile?.name}</h2>
              <span className="mt-1.5 inline-block rounded-lg border border-white/10 bg-slate-950/70 px-3 py-1 font-mono text-xs text-cyan-300">
                {profile?.employee_id}
              </span>
            </div>

            {/* Details */}
            <div className="mt-6 space-y-3 text-sm">
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/60 p-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-300">
                  <Mail size={16} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Email
                  </p>
                  <p className="truncate font-medium text-slate-200">{profile?.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/60 p-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
                  <Phone size={16} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Phone
                  </p>
                  <p className="truncate font-medium text-slate-200">
                    {profile?.phone || "Not set"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/60 p-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                  <BriefcaseBusiness size={16} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Department &amp; Role
                  </p>
                  <p className="truncate font-medium text-slate-200">
                    {department || "IT"} · {designation || "Software Engineer"}
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom: View CV & Update CV */}
            <div className="mt-5 pt-5 border-t border-white/10 space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Curriculum Vitae (PDF)
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {profile?.cv_file ? (
                  <a
                    href={getMediaUrl(profile.cv_file)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center gap-2 rounded-2xl border border-blue-400/30 bg-blue-500/15 px-3 py-3 text-xs font-semibold text-blue-300 transition hover:bg-blue-500/25"
                  >
                    <FileText size={15} />
                    <span>View CV</span>
                  </a>
                ) : (
                  <div className="flex items-center justify-center rounded-2xl border border-white/10 bg-slate-950/60 px-3 py-3 text-xs text-slate-500">
                    No CV yet
                  </div>
                )}

                <label className="flex items-center justify-center gap-2 cursor-pointer rounded-2xl border border-cyan-400/30 bg-cyan-500/15 px-3 py-3 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/25">
                  <Upload size={15} />
                  <span>{saving ? "Uploading..." : "Update CV"}</span>
                  <Input
                    type="file"
                    accept=".pdf,application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadCv(file);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              {cvFileName && (
                <p className="text-xs text-cyan-300 text-center truncate">
                  Selected: {cvFileName}
                </p>
              )}
            </div>
          </section>

          {/* RIGHT: PROFILE DETAILS + CHANGE PASSWORD + FACE */}
          <div className="grid gap-5">
            {/* Profile Details Card */}
            <section className="relative z-20 rounded-4xl border border-white/15 bg-linear-to-br from-white/8 via-white/5 to-slate-900/60 p-6 shadow-2xl backdrop-blur-2xl">
              <div className="flex items-center gap-3 mb-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-500/20 text-blue-300 ring-1 ring-blue-400/30">
                  <UserRound size={20} />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-white">Profile Details</h2>
                  <p className="text-xs text-slate-400">
                    Update your personal and role information
                  </p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Full Name
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-2 w-full rounded-2xl border border-white/15 bg-slate-950/75 p-3.5 text-sm font-normal normal-case text-white outline-none focus:border-cyan-400"
                  />
                </label>

                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Phone
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-2 w-full rounded-2xl border border-white/15 bg-slate-950/75 p-3.5 text-sm font-normal normal-case text-white outline-none focus:border-cyan-400"
                  />
                </label>

                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <span>Department</span>
                  <StylishSelect
                    value={department}
                    options={DEPARTMENTS}
                    onChange={(nextDept) => {
                      setDepartment(nextDept);
                      const validRoles = DEPARTMENT_ROLES[nextDept] || [];
                      if (validRoles.length > 0 && !validRoles.includes(designation)) {
                        setDesignation(validRoles[0]);
                      }
                    }}
                  />
                </div>

                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <span>Job Role</span>
                  <StylishSelect
                    value={designation}
                    options={DEPARTMENT_ROLES[department] || DEPARTMENT_ROLES.IT}
                    onChange={setDesignation}
                  />
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <Button
                  text={saving ? "Saving..." : "Save Profile"}
                  onClick={saveProfile}
                  disabled={saving}
                  className="rounded-2xl bg-linear-to-r from-blue-600 to-cyan-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-cyan-500/20 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-50 cursor-pointer"
                />
              </div>
            </section>

            {/* Change Password Card */}
            <section className="relative overflow-hidden rounded-4xl border border-white/15 bg-linear-to-br from-white/8 via-white/5 to-slate-900/60 p-6 shadow-2xl backdrop-blur-2xl">
              <div className="flex items-center gap-3 mb-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-300 ring-1 ring-violet-400/30">
                  <LockKeyhole size={20} />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-white">Change Password</h2>
                  <p className="text-xs text-slate-400">
                    Enter your current password to set a new one
                  </p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Current Password
                  <Input
                    type="password"
                    placeholder="Current password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="mt-2 w-full rounded-2xl border border-white/15 bg-slate-950/75 p-3.5 text-sm font-normal normal-case text-white outline-none focus:border-violet-400"
                  />
                </label>
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  New Password
                  <Input
                    type="password"
                    placeholder="New password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="mt-2 w-full rounded-2xl border border-white/15 bg-slate-950/75 p-3.5 text-sm font-normal normal-case text-white outline-none focus:border-violet-400"
                  />
                </label>
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Confirm Password
                  <Input
                    type="password"
                    placeholder="Confirm password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="mt-2 w-full rounded-2xl border border-white/15 bg-slate-950/75 p-3.5 text-sm font-normal normal-case text-white outline-none focus:border-violet-400"
                  />
                </label>
              </div>

              <div className="mt-5 flex justify-end">
                <Button
                  text={saving ? "Updating..." : "Update Password"}
                  onClick={saveProfile}
                  disabled={saving}
                  className="rounded-2xl bg-linear-to-r from-violet-600 to-indigo-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-violet-500/20 hover:from-violet-500 hover:to-indigo-400 disabled:opacity-50 cursor-pointer"
                />
              </div>
            </section>

            {/* Face Re-enrollment Card */}
            <section className="relative overflow-hidden rounded-4xl border border-white/15 bg-linear-to-br from-white/8 via-white/5 to-slate-900/60 p-6 shadow-2xl backdrop-blur-2xl">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/30">
                    <ScanFace size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold text-white">Face Re-enrollment</h2>
                    <p className="text-xs text-slate-400">
                      Update your biometric face profile if verification fails
                    </p>
                  </div>
                </div>
                <Button
                  text={
                    showFaceEnrollment
                      ? "Close Re-enrollment"
                      : "Start Re-enrollment"
                  }
                  onClick={() => {
                    setShowFaceEnrollment((value) => !value);
                    setCapturedImage(null);
                  }}
                  className="rounded-2xl border border-cyan-400/30 bg-cyan-500/15 px-5 py-3 text-sm font-bold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                />
              </div>

              {showFaceEnrollment && (
                <div className="mt-5 grid gap-5 lg:grid-cols-[420px_1fr]">
                  <div className="relative aspect-video overflow-hidden rounded-[28px] border-4 border-slate-700 bg-black">
                    {capturedImage ? (
                      <img
                        src={capturedImage}
                        alt="Captured face"
                        className="h-full w-full object-cover"
                      />
                    ) : (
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
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="flex flex-col justify-center gap-3">
                    <Button
                      text="Capture new face"
                      onClick={captureFace}
                      disabled={!cameraReady || faceSaving}
                      className="rounded-2xl bg-blue-600 px-5 py-3 font-bold hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                    />

                    <Button
                      text={faceSaving ? "Updating..." : "Save face profile"}
                      onClick={saveFace}
                      disabled={!capturedImage || faceSaving}
                      className="rounded-2xl bg-green-600 px-5 py-3 font-bold hover:bg-green-700 disabled:opacity-50 cursor-pointer"
                    />

                    {capturedImage && (
                      <Button
                        text="Retake photo"
                        onClick={() => setCapturedImage(null)}
                        className="rounded-2xl border border-slate-700 px-5 py-3 font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
                      />
                    )}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>

      {showImageModal && profile?.profile_img && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-5">
          <div className="relative">
            <Button
              text={<X />}
              onClick={() => setShowImageModal(false)}
              className="absolute top-2 right-2 text-black text-xl cursor-pointer"
            />

            <img
              src={getMediaUrl(profile.profile_img)}
              alt="Profile"
              className="max-h-[90vh] max-w-[90vw] rounded-3xl"
            />
          </div>
        </div>
      )}

      {selectedImage && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-5">
          <div className="bg-slate-900 p-5 rounded-3xl w-full max-w-lg">
            <div className="relative max-h-[65vh] w-full overflow-auto rounded-2xl bg-slate-950">
              <ReactCrop
                crop={crop}
                aspect={1}
                circularCrop
                keepSelection
                onChange={(_, percentCrop) => setCrop(percentCrop)}
                onComplete={(pixelCrop) => setCompletedCrop(pixelCrop)}
                className="max-h-[65vh]"
              >
                <img
                  ref={cropImageRef}
                  src={selectedImage}
                  alt="Crop profile"
                  onLoad={onCropImageLoad}
                  className="max-h-[65vh] w-full object-contain"
                />
              </ReactCrop>
            </div>

            <div className="flex gap-3 mt-5">
              <Button
                text="Cancel"
                onClick={() => setSelectedImage(null)}
                className="flex-1 bg-slate-700 text-white"
              />

              <Button
                text="Crop & Save"
                onClick={getCroppedImg}
                className="flex-1 bg-blue-600 text-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
