import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import API from "../api";

export default function SignUp() {

    const navigate = useNavigate();

    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [error, setError] = useState("");

    // Register
    const handleRegister = async () => {

        if (!username || !email || !password) {
            setError("Please fill in all fields");
            return;
        }

        try {

            await API.post("/auth/register", {
                username,
                email,
                password,
                is_admin: false
            });

            navigate("/login");

        } catch (err) {

            if (err.response?.data?.detail) {
                setError(err.response.data.detail);
            } else {
                setError("Server error");
            }

        }
    };


    // Google Register/Login
    const handleGoogleSuccess = async (credentialResponse) => {

        try {

            const res = await API.post(
                "/auth/google-login",
                { token: credentialResponse.credential }
            );

            localStorage.setItem("access_token", res.data.access_token);
            localStorage.setItem("user", JSON.stringify(res.data.user));

            navigate("/");

        } catch (err) {
            console.log("Google login failed");
        }

    };


    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 px-4">

            <div className="w-full max-w-md bg-white shadow-2xl rounded-2xl p-8 border border-slate-200">

                <h2 className="text-3xl font-semibold text-center mb-6 text-slate-900">
                    Create Account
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
                        type="email"
                        placeholder="Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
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
                        onClick={handleRegister}
                        className="w-full bg-gray-700 hover:bg-gray-800 py-3 rounded-lg text-white font-medium transition"
                    >
                        Register
                    </button>

                </div>


                {/* Divider */}
                <div className="flex items-center my-6">
                    <div className="flex-grow border-t border-slate-200"></div>
                    <span className="mx-3 text-slate-500 text-sm">OR</span>
                    <div className="flex-grow border-t border-slate-200"></div>
                </div>


                {/* Google Register */}
                <div className="flex justify-center">
                    <GoogleLogin
                        onSuccess={handleGoogleSuccess}
                        onError={() => console.log("Google login failed")}
                        size="large"
                        theme="outline"
                    />
                </div>


                <p className="mt-6 text-center text-sm text-slate-600">
                    Already have an account?{" "}
                    <a
                        href="/login"
                        className="text-gray-700 hover:text-gray-900 hover:underline transition"
                    >
                        Sign in
                    </a>
                </p>

            </div>

        </div>
    );
}