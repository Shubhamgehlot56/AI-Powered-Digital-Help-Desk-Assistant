import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import APL from "../apiAdmin";

export default function AdminSignUp() {

  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [secretKey, setSecretKey] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // REGISTER ADMIN
  const handleRegister = async () => {

    if (!name || !email || !password || !secretKey) {
      setError("Please fill in all fields");
      return;
    }

    try {
      setLoading(true);
      setError("");

      await APL.post("/admin-auth/register", {
        name,
        email,
        password,
        secret_key: secretKey
      });

      navigate("/adminLogin");

    } catch (err) {

      console.log("REGISTER ERROR:", err.response?.data);

      if (err.response?.data?.detail) {
        setError(
          typeof err.response.data.detail === "string"
            ? err.response.data.detail
            : JSON.stringify(err.response.data.detail)
        );
      } else {
        setError("Server error");
      }

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 px-4">

      <div className="w-full max-w-md bg-white shadow-2xl rounded-2xl p-8 border border-slate-200">

        <h2 className="text-3xl font-semibold text-center mb-6 text-slate-900">
          Register Admin
        </h2>

        {error && (
          <p className="mb-4 text-sm text-red-600 bg-red-50 p-2 rounded-lg text-center">
            {error}
          </p>
        )}

        <div className="space-y-4">

          {/* NAME */}
          <input
            type="text"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-lg placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-gray-400 transition"
          />

          {/* EMAIL */}
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-lg placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-gray-400 transition"
          />

          {/* PASSWORD */}
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-lg placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-gray-400 transition"
          />

          {/* SECRET KEY */}
          <input
            type="text"
            placeholder="Secret Key"
            value={secretKey}
            onChange={(e) => setSecretKey(e.target.value)}
            className="w-full px-4 py-3 bg-slate-50 text-slate-900 border border-slate-200 rounded-lg placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-gray-400 transition"
          />

          {/* BUTTON */}
          <button
            onClick={handleRegister}
            disabled={loading}
            className="w-full bg-gray-700 hover:bg-gray-800 py-3 rounded-lg text-white font-medium transition disabled:opacity-60"
          >
            {loading ? "Registering..." : "Register Admin"}
          </button>

        </div>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{" "}
          <span
            onClick={() => navigate("/adminLogin")}
            className="text-gray-700 hover:text-gray-900 hover:underline cursor-pointer"
          >
            Sign in
          </span>
        </p>

      </div>
    </div>
  );
}