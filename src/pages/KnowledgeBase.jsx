import { useState, useRef, useEffect } from "react";
import {
    HiOutlinePlus,
    HiOutlineBookOpen,
    HiOutlineMagnifyingGlass,
    HiOutlineEye
} from "react-icons/hi2";
import APL from "../apiAdmin";

export default function KnowledgeBase() {
    const [docs, setDocs] = useState([]);
    const [filteredDocs, setFilteredDocs] = useState([]);
    const [search, setSearch] = useState("");
    const [previewUrl, setPreviewUrl] = useState(null);

    const fileRef = useRef();
    const uploadingRef = useRef(new Set());
    const isMounted = useRef(true);

    /* ================= SAFE MOUNT ================= */
    useEffect(() => {
        return () => {
            isMounted.current = false;
        };
    }, []);

    /* ================= FETCH ================= */
    const fetchDocs = async () => {
        try {
            const res = await APL.get("/admin/documents");

            const data = (res?.data || []).map((d) => ({
                id: crypto.randomUUID(),
                backendId: d.id,
                fileName: d.filename || "Unknown file",
                enable: !!d.is_enabled,
                saved: true,
                error: false,
                file: null,
                progress: 100,
                isUploading: false,
            }));

            if (!isMounted.current) return;

            setDocs(data);
            setFilteredDocs(data);
        } catch (err) {
            console.error("Fetch error:", err);
        }
    };

    useEffect(() => {
        fetchDocs();
    }, []);

    /* ================= SEARCH ================= */
    useEffect(() => {
        const f = docs.filter((d) =>
            (d.fileName || "").toLowerCase().includes(search.toLowerCase())
        );
        setFilteredDocs(f);
    }, [search, docs]);

    /* ================= ADD FILE ================= */
    const addFile = (file) => {
        if (!file || !file.name) return;

        const allowed = ["pdf", "doc", "docx", "txt"];
        const ext = file.name.split(".").pop()?.toLowerCase();

        if (!allowed.includes(ext)) return;

        // 🔥 size limit (10MB)
        if (file.size > 10 * 1024 * 1024) return;

        const tempId = crypto.randomUUID();

        const newDoc = {
            id: tempId,
            backendId: null,
            file,
            fileName: file.name,
            saved: false,
            enable: false,
            error: false,
            progress: 0,
            isUploading: true,
        };

        setDocs((prev) => [...prev, newDoc]);
        uploadDoc(newDoc);
    };

    const handleFile = (e) => {
        Array.from(e.target.files || []).forEach(addFile);
        e.target.value = null;
    };

    const handleDrop = (e) => {
        e.preventDefault();
        Array.from(e.dataTransfer.files || []).forEach(addFile);
    };

    /* ================= UPLOAD ================= */
    const uploadDoc = async (doc) => {
        if (!doc.file || uploadingRef.current.has(doc.id)) return;

        uploadingRef.current.add(doc.id);

        try {
            const form = new FormData();
            form.append("file", doc.file);

            const res = await APL.post("/admin/upload", form, {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
                onUploadProgress: (e) => {
                    if (!isMounted.current) return;

                    const percent = e.total
                        ? Math.round((e.loaded * 100) / e.total)
                        : 0;

                    setDocs((prev) =>
                        prev.map((d) =>
                            d.id === doc.id
                                ? { ...d, progress: percent }
                                : d
                        )
                    );
                },
            });

            const saved = res?.data;

            if (!saved?.document_id) throw new Error("Invalid response");

            if (!isMounted.current) return;

            setDocs((prev) =>
                prev.map((d) =>
                    d.id === doc.id
                        ? {
                              ...d,
                              backendId: saved.document_id,
                              saved: true,
                              enable: true,
                              error: false,
                              progress: 100,
                              isUploading: false,
                              file: null,
                          }
                        : d
                )
            );
        } catch (err) {
            console.error("Upload error:", err);

            if (!isMounted.current) return;

            setDocs((prev) =>
                prev.map((d) =>
                    d.id === doc.id
                        ? {
                              ...d,
                              isUploading: false,
                              progress: 0,
                              saved: false,
                              error: true,
                          }
                        : d
                )
            );
        } finally {
            uploadingRef.current.delete(doc.id);
        }
    };

    /* ================= RETRY ================= */
    const retryUpload = (doc) => {
        if (!doc.file) return;

        setDocs((prev) =>
            prev.map((d) =>
                d.id === doc.id
                    ? { ...d, error: false, isUploading: true }
                    : d
            )
        );

        uploadDoc(doc);
    };

    /* ================= ENABLE ================= */
    const embedDoc = async (doc) => {
        if (!doc.backendId) return;

        try {
            await APL.put(`/admin/documents/${doc.backendId}/enable`);

            setDocs((prev) =>
                prev.map((d) =>
                    d.id === doc.id ? { ...d, enable: true } : d
                )
            );
        } catch (err) {
            console.error("Embed error:", err);
        }
    };

    /* ================= DISABLE ================= */
    const disableEmbedding = async (doc) => {
        if (!doc.backendId) return;

        try {
            await APL.put(`/admin/documents/${doc.backendId}/disable`);

            setDocs((prev) =>
                prev.map((d) =>
                    d.id === doc.id ? { ...d, enable: false } : d
                )
            );
        } catch (err) {
            console.error("Disable embed error:", err);
        }
    };

    /* ================= DELETE (Optimistic) ================= */
    const deleteDoc = async (doc) => {
        if (!doc.backendId) return;

        const prevDocs = docs;

        // optimistic remove
        setDocs((prev) => prev.filter((d) => d.id !== doc.id));

        try {
            await APL.delete(`/admin/documents/${doc.backendId}`);
        } catch (err) {
            console.error("Delete error:", err);

            // rollback
            setDocs(prevDocs);
        }
    };

    /* ================= PREVIEW ================= */
    const previewDoc = async (doc) => {
        if (!doc.backendId) return;

        try {
            if (previewUrl) URL.revokeObjectURL(previewUrl);

            const res = await APL.get(
                `/admin/documents/${doc.backendId}`,
                { responseType: "blob" }
            );

            const url = URL.createObjectURL(res.data);
            setPreviewUrl(url);
        } catch (err) {
            console.error("Preview error:", err);
        }
    };

    useEffect(() => {
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
        };
    }, [previewUrl]);

    return (
        <div className="h-screen flex flex-col bg-white text-slate-900 transition-colors">

            <div className="h-11 flex items-center justify-between px-6 border-b border-slate-200 bg-white">
                <button onClick={() => window.history.back()} className="text-sm text-slate-700 hover:text-slate-900 cursor-pointer">
                    ← Back
                </button>

                <div className="flex items-center gap-2 text-slate-900">
                    <HiOutlineBookOpen /> KnowledgeBase
                </div>

                <div className="w-10"></div>
            </div>

            <div className="p-4 border-b border-slate-200 flex items-center gap-2 text-slate-700">
                <HiOutlineMagnifyingGlass />
                <input
                    placeholder="Search documents..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="bg-white text-slate-900 outline-none w-full px-2 py-1"
                />
            </div>

            <div
                className="flex-1 overflow-y-auto p-6 space-y-4"
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
            >
                {filteredDocs.map((doc) => (
                    <div key={doc.id} className="bg-slate-50 p-4 rounded-xl border border-slate-200">

                        <div className="flex justify-between">
                            <div>
                                <div>{doc.fileName}</div>

                                <div className="text-xs mt-1 flex gap-2 text-slate-600">
                                    {doc.isUploading && <span className="text-yellow-400">Uploading...</span>}
                                    {doc.saved && !doc.isUploading && <span className="text-green-400">Uploaded</span>}
                                    {doc.enable && <span className="text-blue-400">Embedded</span>}
                                    {doc.error && <span className="text-red-400">Failed</span>}
                                </div>

                                {doc.isUploading && (
                                    <div className="w-full bg-slate-200 h-1 mt-2">
                                        <div className="bg-green-500 h-1" style={{ width: `${doc.progress}%` }} />
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center gap-3">
                                <button onClick={() => previewDoc(doc)} className="cursor-pointer">
                                    <HiOutlineEye />
                                </button>

                                {doc.error && (
                                    <button onClick={() => retryUpload(doc)} className="text-yellow-400 cursor-pointer text-sm">
                                        Retry
                                    </button>
                                )}

                                {!doc.enable && !doc.error && (
                                    <button onClick={() => embedDoc(doc)} className="text-blue-400 cursor-pointer text-sm">
                                        Save
                                    </button>
                                )}

                                {doc.enable && (
                                    <button onClick={() => disableEmbedding(doc)} className="text-orange-400 cursor-pointer text-sm">
                                        Disable
                                    </button>
                                )}

                                <button onClick={() => deleteDoc(doc)} className="text-red-400 cursor-pointer">
                                    Delete
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <input
                ref={fileRef}
                hidden
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.txt"
                onChange={handleFile}
            />

            <button
                onClick={() => fileRef.current.click()}
                className="fixed bottom-6 right-6 w-14 h-14 bg-blue-500 cursor-pointer rounded-full flex items-center justify-center text-white"
            >
                <HiOutlinePlus size={28} />
            </button>

            {previewUrl && (
                <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50">
                    <div className="w-[85%] h-[85%] bg-white rounded-xl overflow-hidden relative">
                        <button
                            onClick={() => setPreviewUrl(null)}
                            className="absolute top-10 cursor-pointer right-7 bg-white px-2 py-1"
                        >
                            ✕
                        </button>

                        <iframe src={previewUrl} className="w-full h-full" />
                    </div>
                </div>
            )}
        </div>
    );
}