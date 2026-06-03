import { useEffect, useState } from "react";
import { FiSearch } from "react-icons/fi";
import APL from "../apiAdmin"; // axios instance
import ReactMarkdown from "react-markdown";

export default function QaDashboard() {

    const [questions, setQuestions] = useState([]);
    const [filtered, setFiltered] = useState([]);
    const [searchTag, setSearchTag] = useState("");

    const [activeQ, setActiveQ] = useState(null);
    const [mode, setMode] = useState("view");

    const [humanReply, setHumanReply] = useState("");

    /* ---------------- FETCH ALL QUESTIONS ---------------- */
    const fetchQuestions = async () => {
        try {
            const res = await APL.get("/admin/questions");
            // console.log(res.data)
            setQuestions(res.data);
            setFiltered(res.data);
        } catch (err) {
            console.error("Fetch error:", err);
        }
    };

    /* ---------------- FETCH QUESTION BY ID ---------------- */
    const fetchQuestionById = async (id) => {
        try {
            const res = await APL.get(`/admin/questions/${id}`);
            // console.log(res.data)
            setActiveQ(res.data);
            setMode("view");
        } catch (err) {
            console.error("Fetch single error:", err);
        }
    };

    useEffect(() => {
        fetchQuestions();
    }, []);

    /* ---------------- FILTER ---------------- */
    useEffect(() => {
        if (!searchTag) {
            setFiltered(questions);
        } else if (searchTag === "is_public") {
            setFiltered(questions.filter(q => q.is_public));
        }
        else {
            setFiltered(
                questions.filter(q =>
                    q.status.toLowerCase().includes(searchTag.toLowerCase())
                )
            );
        }
    }, [searchTag, questions]);

    /* ---------------- EDIT ANSWER ---------------- */

    const deleteAiAnswer = async () => {
        if (!activeQ) return;

        try {
            await APL.put(`/admin/questions/${activeQ.id}/delete-ai`);

            await fetchQuestionById(activeQ.id); // refresh
            setMode("view");
        } catch (err) {
            console.error("AI delete error:", err);
        }
    };

    const handleHumanReply = async () => {
        if (!humanReply.trim()) {
            alert("Answer cannot be empty");
            return;
        }

        try {
            await APL.put(
                `/admin/questions/${activeQ.id}/human-answer`,
                { answer: humanReply }
            );

            await fetchQuestionById(activeQ.id);
            await fetchQuestions();

            setMode("view");
        } catch (err) {
            console.error("Human edit error:", err);
        }
    };

    const togglePublic = async (id, isPublic) => {
        try {
            if (isPublic) {
                await APL.put(`/questions/${id}/make-private`);
            } else {
                await APL.put(`/questions/${id}/make-public`);
            }

            await fetchQuestions(); // 🔥 important
            await fetchQuestionById(id);

        } catch (err) {
            console.error("Toggle failed", err);
        }
    };
    /* ---------------- DELETE ---------------- */
    const handleDelete = async (id) => {
        try {
            await APL.delete(`/admin/questions/${id}`);
            fetchQuestions();
            setActiveQ(null);
        } catch (err) {
            console.error("Delete error:", err);
        }
    };




    return (
        <div className="h-screen flex flex-col bg-white text-slate-900 overflow-hidden">

            {/* HEADER */}
            <div className="h-11 flex items-center justify-between px-6 border-b border-slate-200 sticky top-0 bg-white">
                <button
                    onClick={() => window.history.back()}
                    className="text-sm text-slate-700 hover:text-slate-900 transition-colors cursor-pointer"
                >
                    ← Back
                </button>

                <div className="text-lg font-semibold">Q/A Dashboard</div>
                <div className="w-10"></div>
            </div>

            <div className="flex-1 p-4 grid grid-cols-1 md:grid-cols-3 gap-4 overflow-hidden">

                {/* LEFT PANEL */}
                <div className="space-y-4 overflow-y-auto pr-2">

                    <div className="flex items-center bg-white rounded-xl px-4 py-3 border border-slate-200">
                        <select
                            value={searchTag}
                            onChange={(e) => setSearchTag(e.target.value)}
                            className="appearance-none bg-white text-slate-900 text-sm outline-none flex-1 cursor-pointer transition-colors"
                        >
                            <option value="">All</option>
                            <option value="pending">Pending</option>
                            <option value="ai_answered">AI answered</option>
                            <option value="human_answered">Human answered</option>
                            <option value="is_public">Public Questions</option>
                        </select>

                        <FiSearch className="text-slate-500" />
                    </div>

                    {filtered.map(q => (
                        <div
                            key={q.id}
                            onClick={() => fetchQuestionById(q.id)}
                            className="bg-slate-50 p-4 rounded-xl cursor-pointer hover:bg-slate-100 text-slate-900 transition-colors"
                        >
                            <p className="text-sm text-slate-800 line-clamp-1">{q.question}</p>
                            <p className="text-xs text-slate-600">{q.status}</p>
                        </div>
                    ))}
                </div>

                {/* RIGHT PANEL */}
                <div className="md:col-span-2 bg-slate-50 rounded-xl p-6 flex flex-col justify-between overflow-y-auto text-slate-900">

                    <div>
                        {!activeQ && <p className="text-slate-600">Select a question</p>}

                        {activeQ && mode === "view" && (
                            <>
                                <h2 className="mb-3 text-lg">Question</h2>
                                <p>{activeQ.question}</p>

                                <p className="mt-4 text-sm text-slate-600">Ai Answer:</p>
                                <div className="text-slate-800">
                                    <ReactMarkdown>
                                        {activeQ.ai_answer}
                                    </ReactMarkdown>
                                </div>

                                <p className="mt-4 text-sm text-slate-600">Human Answer:</p>
                                <p className="text-slate-800">{activeQ.human_answer}</p>

                                <p className="mt-3 text-sm text-slate-600">
                                    Status: {activeQ.status}
                                </p>
                            </>
                        )}

                        {activeQ && mode === "reply" && (
                            <>
                                <div className="flex items-center gap-3 mb-3">
                                    <button
                                        onClick={() => setMode("view")}
                                        className="text-sm text-slate-700 hover:text-slate-900 cursor-pointer transition-colors"
                                    >
                                        ← Back
                                    </button>

                                    <h2 className="text-lg">Edit Human Answer</h2>
                                </div>

                                <textarea
                                    rows={6}
                                    className="w-full bg-white rounded-2xl p-6 mb-2 text-slate-800 caret-slate-900 resize-none min-h-[300px] max-h-[400px] overflow-y-auto outline-none relative z-10"
                                    value={humanReply}
                                    onChange={(e) => setHumanReply(e.target.value)}
                                />

                                <button
                                    onClick={handleHumanReply}
                                    className="bg-gray-300 px-4 py-2 rounded cursor-pointer"
                                >
                                    Submit
                                </button>
                            </>
                        )}
                    </div>

                    {/* ACTIONS */}
                    {activeQ && mode === "view" && (
                        <div className="flex justify-end gap-4 mt-6 border-t pt-4">

                            <button
                                onClick={deleteAiAnswer}
                                disabled={!activeQ?.ai_answer}
                                className="bg-gray-100 px-4 py-2 rounded disabled:opacity-50 cursor-pointer"
                            >
                                Delete AI Answer
                            </button>

                            <button
                                onClick={() => {
                                    setHumanReply(activeQ.human_answer || "");
                                    setMode("reply");
                                }}
                                className="bg-gray-100 px-4 py-2 rounded cursor-pointer"
                            >
                                Edit Human answer
                            </button>

                            <button
                                onClick={() => togglePublic(activeQ.id, activeQ.is_public)}
                                className="bg-gray-100 px-4 py-2 rounded cursor-pointer"
                            >
                                {activeQ.is_public ? "Make Private" : "Make Public"}
                            </button>

                            <button
                                onClick={() => handleDelete(activeQ.id)}
                                className="bg-red-500 px-4 py-2 rounded cursor-pointer"
                            >
                                Delete
                            </button>

                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}