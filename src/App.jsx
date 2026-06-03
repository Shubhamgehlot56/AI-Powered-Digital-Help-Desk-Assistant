import { Routes, Route } from "react-router-dom";
import { useEffect } from "react";
import RoleRoute from "./routes/RoleRoute";

import Login from "./pages/Login";
import AdminDashboard from "./pages/AdminDashboard";
import Home from "./pages/Home";
import ProfilePage from "./pages/ProfilePage";
import KnowledgeBase from "./pages/KnowledgeBase";
import QaDashboard from "./pages/QaDashboard";
import SignUp from "./pages/SignUp";
import AdminLogin from "./pages/adminLogin";
import useAuthStore from "./store/authStore";
import useAuthStore1 from "./store/adminauthstore";
import UserPromptSettings from "./components/HomeComponents/UserPromptSettings";
import AppointmentUser from "./components/HomeComponents/AppointmentUser";
import AppointmentAdmin from "./components/AdminComponents/AppointmentAdmin";
import { Toaster } from "react-hot-toast";
import HelpDeskLanding from "./pages/helpdesk";
import AdminSignUp from "./pages/AdminSignup";
import ProfilePageAdmin from "./pages/ProfilePageAdmin";

export default function App() {
  const initAuth = useAuthStore((s) => s.initAuth);
  const initAuth1 = useAuthStore1((s) => s.initAuth);
  useEffect(() => {
    initAuth1();
  }, [initAuth1]);

  useEffect(() => {
    initAuth();
  }, [initAuth]);



  return (
    <>
      <Toaster position="top-right" />

      <Routes>
        {/* PUBLIC ROUTES */}
        <Route path="/" element={<HelpDeskLanding />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/adminSignup" element={<AdminSignUp />} />
        <Route path="/login" element={<Login />} />
        <Route path="/adminLogin" element={<AdminLogin />} />

        {/* USER PROTECTED ROUTES */}
        <Route
          path="/home"
          element={
            <RoleRoute role="user">
              <Home />
            </RoleRoute>
          }
        />

        <Route
          path="/c/:chatId"
          element={
            <RoleRoute role="user">
              <Home />
            </RoleRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <RoleRoute role="user">
              <ProfilePage />
            </RoleRoute>
          }
        />

        <Route
          path="/userPromptSettings"
          element={
            <RoleRoute role="user">
              <UserPromptSettings />
            </RoleRoute>
          }
        />

        <Route
          path="/appointmentUser"
          element={
            <RoleRoute role="user">
              <AppointmentUser />
            </RoleRoute>
          }
        />

        {/* ADMIN PROTECTED ROUTES */}
        <Route
          path="/adminDashboard"
          element={
            <RoleRoute role="admin">
              <AdminDashboard />
            </RoleRoute>
          }
        />

        <Route
          path="/knowledgeBase"
          element={
            <RoleRoute role="admin">
              <KnowledgeBase />
            </RoleRoute>
          }
        />

        <Route
          path="/qaDashboard"
          element={
            <RoleRoute role="admin">
              <QaDashboard />
            </RoleRoute>
          }
        />

        <Route
          path="/appointmentAdmin"
          element={
            <RoleRoute role="admin">
              <AppointmentAdmin />
            </RoleRoute>
          }
        />

        <Route
          path="/profileAdmin"
          element={
            <RoleRoute role="admin">
              <ProfilePageAdmin />
            </RoleRoute>
          }
        />
      </Routes>
    </>
  );
}