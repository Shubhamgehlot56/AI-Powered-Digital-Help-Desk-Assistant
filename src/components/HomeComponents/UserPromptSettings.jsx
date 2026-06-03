import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../../api";

const UserPromptSettings = () => {
    const navigate = useNavigate();

    const [prompt, setPrompt] = useState("");
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");

    const fetchPrompt = async () => {
        try {
            setLoading(true);
            const res = await API.get("/user/prompt");
            // console.log(res.data)
            setPrompt(res.data.custom_prompt || "");
        } catch (err) {
            setMessage("❌ Failed to load prompt");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPrompt();
    }, []);

    const handleSave = async () => {
        if (!prompt.trim()) {
            setMessage("Prompt cannot be empty");
            return;
        }

        try {
            setSaving(true);
            setMessage("");

            await API.post("/user/prompt", {
                prompt: prompt   // ✅ send in body
            });

            setMessage("✅ Prompt saved successfully");
        } catch (err) {
            console.error(err.response?.data);
            setMessage("❌ Failed to save prompt");
        } finally {
            setSaving(false);
        }
    };
    const handleDelete = async () => {
        try {
            setSaving(true);
            setMessage("");

            await API.delete("/user/prompt");

            setPrompt(""); // clear UI
            setMessage("🗑️ Prompt Reset successfully");
        } catch (err) {
            console.log(err.response?.data || err.message);
            setMessage("❌ Failed to reset prompt");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-white">
            <div className="bg-slate-50 text-slate-900 p-6 rounded-xl w-full max-w-2xl shadow-lg border border-slate-200">

                {/* 🔙 Back Button */}
                <button
                    onClick={() => navigate(-1)}
                    className="mb-4 text-sm text-slate-700 cursor-pointer hover:text-slate-900 transition-colors"
                >
                    ← Back
                </button>

                <h2 className="text-lg font-semibold mb-4">
                    Assistant Behavior Prompt
                </h2>

                {loading ? (
                    <div className="text-slate-600">Loading...</div>
                ) : (
                    <>
                        <textarea
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder="Define how your AI assistant should behave..."
                            className="w-full h-40 p-3 rounded bg-white text-slate-900 placeholder-slate-500 border border-slate-200 outline-none resize-none transition-colors focus:ring-2 focus:ring-gray-400"
                        />

                        <div className="flex gap-3 mt-4">
                            <button
                                onClick={handleSave}
                                disabled={saving}
                                className={`flex-1 px-4 py-2 rounded font-medium cursor-pointer transition-colors ${saving
                                    ? "bg-slate-400 cursor-not-allowed text-white"
                                    : "bg-gray-700 hover:bg-gray-800 text-white"
                                    }`}
                            >
                                {saving ? "Saving..." : "Save Prompt"}
                            </button>

                            <button
                                onClick={handleDelete}
                                disabled={saving}
                                className={`flex-1 px-4 py-2 rounded font-medium cursor-pointer transition-colors ${saving
                                    ? "bg-red-200 cursor-not-allowed text-white"
                                    : "bg-red-500 hover:bg-error-700 text-white"
                                    }`}
                            >
                                Reset to Default
                            </button>
                        </div>

                        {message && (
                            <div className={`mt-3 text-sm ${{ '✅': 'text-success-600', '❌': 'text-error-600' }[message.charAt(0)] || 'text-slate-700'}`}>
                                {message}
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default UserPromptSettings;