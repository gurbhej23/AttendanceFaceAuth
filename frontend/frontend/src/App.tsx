import { useState } from "react";
import { Routes, Route } from "react-router-dom";
import { AnimatePresence } from "framer-motion";

import MessagingDrawer from "./components/MessagingDrawer";
import SplashScreen from "./components/SplashScreen";
import ThreeDBackground from "./components/ThreeDBackground";
import Login from "./pages/Login";
import Register from "./pages/RegisterEmployee";
import FaceVerification from "./pages/FaceVerification";
import VerificationChoice from "./pages/VerificationChoice";
import EmailOtpVerification from "./pages/EmailOtpVerification";
import PinVerification from "./pages/PinVerification";
import Dashboard from "./pages/Dashboard";
import CheckOut from "./pages/CheckOut";
import AdminAttendanceSheet from "./pages/AdminAttendanceSheet";
import AdminLogin from "./pages/AdminLogin";
import ForgotPassword from "./pages/ForgotPassword";
import Profile from "./pages/Profile";
import Teams from "./pages/Teams";
import AdminEmployees from "./pages/AdminEmployees";
import AdminCreateEmployee from "./pages/AdminCreateEmployee";
import AdminAnalytics from "./pages/AdminAnalytics";
import AdminProfile from "./pages/AdminProfile";

function App() {
  const [showSplash, setShowSplash] = useState(true);

  return (
    <>
    <ThreeDBackground />
    <AnimatePresence>
      {showSplash && (
        <SplashScreen onComplete={() => setShowSplash(false)} durationMs={2200} />
      )}
    </AnimatePresence>
    <div className="relative z-10 min-h-screen">
    <Routes>
      <Route path="/" element={<Login />} />

      <Route path="/register" element={<Register />} />

      <Route path="/verify-choice" element={<VerificationChoice />} />
      <Route path="/verify-face" element={<FaceVerification />} />
      <Route path="/verify-otp" element={<EmailOtpVerification />} />
      <Route path="/verify-pin" element={<PinVerification />} />

      <Route path="/dashboard" element={<Dashboard />} />

      <Route path="/check-out" element={<CheckOut />} />

      <Route path="/attendance-sheet" element={<AdminAttendanceSheet />} />

      <Route path="/admin-login" element={<AdminLogin />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/teams" element={<Teams />} />
      <Route path="/admin-employees" element={<AdminEmployees />} />
      <Route path="/admin-create-employee" element={<AdminCreateEmployee/>}/>
      <Route path="/admin-analytics" element={<AdminAnalytics />} />
      <Route path="/admin-profile" element={<AdminProfile />} />
    </Routes>
    </div>
    <MessagingDrawer />
    </>
  );
}

export default App;
