import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { HiOutlineUser, HiOutlineShieldCheck } from "react-icons/hi2";

export default function HelpDeskLanding() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-[#303030] text-white flex flex-col">

            {/* ================= NAVBAR ================= */}
            <div className="flex justify-between items-center px-8 py-5 border-b border-[#3f4046]">

                <h1 className="text-xl font-semibold">
                    Digital HelpDesk
                </h1>

                <div className="flex gap-3">

                    <button
                        onClick={() => navigate("/login")}
                        className="px-4 py-2 text-sm bg-[#40414F] hover:bg-[#4b4c5c] rounded-lg transition cursor-pointer"
                    >
                        Login
                    </button>

                    <button
                        onClick={() => navigate("/register")}
                        className="px-4 py-2 text-sm bg-white text-black rounded-lg hover:bg-gray-200 transition cursor-pointer"
                    >
                        Register
                    </button>

                </div>
            </div>

            {/* ================= HERO SECTION ================= */}
            <div className="flex-1 flex items-center justify-center px-6">

                <div className="max-w-3xl text-center">

                    <motion.h1
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        className="text-4xl md:text-5xl font-semibold mb-6"
                    >
                        AI-Powered Helpdesk Assistant
                    </motion.h1>

                    <p className="text-slate-400 text-lg mb-8">
                        Get instant AI answers to your questions, or connect with human support when needed.
                        Designed for students and faculty to save time and improve productivity.
                    </p>

                    {/* MAIN ACTION BUTTONS */}
                    <div className="flex justify-center gap-4 flex-wrap">

                        <button
                            onClick={() => navigate("/signup")}
                            className="px-6 py-3 bg-white text-black rounded-xl font-medium hover:bg-gray-200 transition cursor-pointer"
                        >
                            Get Started
                        </button>

                        <button
                            onClick={() => navigate("/login")}
                            className="px-6 py-3 bg-[#40414F] rounded-xl hover:bg-[#4b4c5c] transition cursor-pointer"
                        >
                            Login
                        </button>

                    </div>

                </div>
            </div>

            {/* ================= FEATURES ================= */}
            <div className="px-6 pb-16">

                <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-6">

                    {/* FEATURE 1 */}
                    <div className="bg-[#1f2024] border border-[#3f4046] p-6 rounded-2xl text-center">
                        <h3 className="text-lg font-semibold mb-2">AI Answers</h3>
                        <p className="text-slate-400 text-sm">
                            Ask questions and get instant responses powered by AI.
                        </p>
                    </div>

                    {/* FEATURE 2 */}
                    <div className="bg-[#1f2024] border border-[#3f4046] p-6 rounded-2xl text-center">
                        <h3 className="text-lg font-semibold mb-2">Human Support</h3>
                        <p className="text-slate-400 text-sm">
                            Not satisfied? Request answers from admin or experts.
                        </p>
                    </div>

                    {/* FEATURE 3 */}
                    <div className="bg-[#1f2024] border border-[#3f4046] p-6 rounded-2xl text-center">
                        <h3 className="text-lg font-semibold mb-2">Appointments</h3>
                        <p className="text-slate-400 text-sm">
                            Book meetings easily with available time slots.
                        </p>
                    </div>

                </div>
            </div>
            {/* ================= ADMIN SECTION ================= */}
            <div className="border-t border-[#3f4046] py-6 text-center">

                <div className="flex justify-center items-center gap-6">

                    <button
                        onClick={() => navigate("/adminSignup")}
                        className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white transition cursor-pointer"
                    >
                        <HiOutlineShieldCheck size={18} />
                        Admin Registration
                    </button>

                    <button
                        onClick={() => navigate("/adminLogin")}
                        className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white transition cursor-pointer"
                    >
                        <HiOutlineShieldCheck size={18} />
                        Admin Login
                    </button>

                </div>

            </div>

        </div>
    );
}