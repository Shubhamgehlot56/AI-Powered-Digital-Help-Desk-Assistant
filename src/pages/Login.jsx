import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import API from "../api";
import useAuthStore from "../store/authStore";

export default function Login() {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // 🔹 If already logged in → redirect
  const user = useAuthStore((s) => s.user);

  // useEffect(() => {
  //   if (user) navigate("/");
  // }, [user]);

  // 🔹 Normal Login
  const handleLogin = async () => {
    if (loading) return;
    setError("");

    if (!username || !password) {
      setError("Please fill in all fields");
      return;
    }

    try {
      setLoading(true);

      const res = await API.post("/auth/login", {
        username,
        password,
      });

      const { access_token, user } = res.data;

      login({
        accessToken: access_token,
        user: user
      });

      navigate("/home");
    } catch (err) {
      setError(
        err?.response?.data?.detail || "Invalid credentials or server error"
      );
    } finally {
      setLoading(false);
    }
  };

  // 🔹 Google Login
  const handleGoogleSuccess = async (credentialResponse) => {
    if (loading) return;
    setError("");

    try {
      setLoading(true);

      const res = await API.post("/auth/google-login", {
        token: credentialResponse.credential,
      });

      const { access_token, user } = res.data;

      login({
        accessToken: access_token,
        user: user
      });

      navigate("/home");
    } catch (err) {
      setError("Google login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 px-4">
      <div className="w-full max-w-md bg-white shadow-2xl rounded-2xl p-8 border border-slate-200">

        <h2 className="text-3xl font-semibold text-center mb-6 text-slate-900">
          Welcome Back
        </h2>

        {error && (
          <p className="mb-4 text-sm text-error-600 bg-error-50 p-2 rounded-lg text-center">
            {error}
          </p>
        )}

        <div className="space-y-4">

          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-4 py-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-lg placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-gray-400 transition"
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-lg placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-gray-400 transition"
          />

          <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full bg-gray-700 hover:bg-gray-800 py-3 rounded-lg cursor-pointer text-white font-medium transition disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>

        </div>

        {/* Divider */}
        <div className="flex items-center my-6">
          <div className="flex-grow border-t border-slate-200"></div>
          <span className="mx-3 text-slate-500 text-sm">OR</span>
          <div className="flex-grow border-t border-slate-200"></div>
        </div>

        {/* Google Login */}
        <div className="flex justify-center">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => setError("Google login failed")}
            size="large"
            theme="outline"
            text="signin_with"
            shape="rectangular"
            logo_alignment="left"
          />
        </div>

        <p className="mt-6 text-center text-sm text-slate-600">
          Don't have an account?{" "}
          <a
            href="/signup"
            className="text-gray-700 hover:text-gray-900 cursor-pointer hover:underline transition"
          >
            Register here
          </a>
        </p>

      </div>
    </div>
  );
}