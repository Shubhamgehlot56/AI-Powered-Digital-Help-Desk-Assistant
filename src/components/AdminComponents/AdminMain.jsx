import { useState, useEffect, useRef } from "react";
import { HiOutlineMicrophone } from "react-icons/hi";
import APL from "../../apiAdmin";

export default function AdminMain({ activeSession }) {

  const [draftText, setDraftText] = useState("");
  const [badWords, setBadWords] = useState([]);

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [enable, setEnable] = useState(false);

  const [refining, setRefining] = useState(false);
  const [analysing, setAnalysing] = useState(false);

  const [loading, setLoading] = useState(null);
  const [disabling, setDesabling] = useState(null);

  const [preprocessing, setPreprocessing] = useState(false);
  const [storing, setStoring] = useState(false);

  const [recording, setRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [file, setFile] = useState(null);

  const streamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const allChunksRef = useRef([]);
  const timerRef = useRef(null);

  const [audioURL, setAudioURL] = useState(null);

  const hasBadWords = badWords && badWords.length > 0;

  /* TIMER */
  useEffect(() => {
    if (recording) {
      timerRef.current = setInterval(() => {
        setDuration((d) => d + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }

    return () => clearInterval(timerRef.current);
  }, [recording]);



  /* 🔹 LOAD DRAFT WHEN SESSION CHANGES */
  useEffect(() => {
    if (!activeSession?.id) return;

    setLoading(true);

    const fetchDraft = async () => {
      try {
        const res = await APL.get(`/session/${activeSession.id}`);
        setEnable(res.data.is_enabled);

        const draftText = res.data.draft;
        // console.log(res.data)

        setDraftText(draftText);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchDraft();
  }, [activeSession]);


  /* 🔹 MANUAL BACKEND SAVE */
  const handleSave = async () => {
    if (!activeSession?.id) return;
    // console.log(activeSession.id)
    setSaving(true);

    try {
      await APL.put(`/session/${activeSession.id}`, {
        draft: draftText
      });

      setSaved(true);

    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  /* RECORD / PAUSE */
  const toggleRecording = async () => {

    if (!mediaRecorderRef.current) {

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {

          allChunksRef.current.push(e.data);

          const blob = new Blob(allChunksRef.current, { type: "audio/wav" });
          setAudioURL(URL.createObjectURL(blob));
        }
      };

      mediaRecorder.start();
      setRecording(true);
      return;
    }

    if (mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.pause();
      setRecording(false);
    }
    else if (mediaRecorderRef.current.state === "paused") {
      mediaRecorderRef.current.resume();
      setRecording(true);
    }
  };

  /* UPLOAD AUDIO OR FILE */
  const handleFileUpload = async () => {

    if (!activeSession?.id) {
      alert("Create or select a session first");
      return;
    }

    if (recording) return alert("Stop recording first");

    if (!file && !allChunksRef.current.length) {
      alert("Record or upload file First");
      return;
    }

    setPreprocessing(true);

    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;

    let uploadFile = file;

    if (!uploadFile) {
      const blob = new Blob(allChunksRef.current, { type: "audio/wav" });
      uploadFile = new File([blob], `${activeSession.id}.wav`);
    }

    const formData = new FormData();
    formData.append("file", uploadFile);
    formData.append("session_id", activeSession.id);

    try {

      const res = await APL.post("/admin/process-file", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      const original = res.data.original;
      const issues = res.data.issues;
      setDraftText(original);
      setBadWords(issues);

      setFile(null);

      allChunksRef.current = [];
      setDuration(0);
      setAudioURL(null);

    } catch {
      alert("Processing failed");
    } finally {
      setPreprocessing(false);
    }
  };

  /* RESET */
  const handleStop = () => {

    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;

    streamRef.current?.getTracks().forEach((t) => t.stop());

    allChunksRef.current = [];
    setAudioURL(null);
    setFile(null);
  };


  const highlightText = (text, issues) => {
    if (!issues?.length) return text;

    let result = text;

    issues.forEach(({ word }) => {
      const regex = new RegExp(`\\b${word}\\b`, "gi");

      result = result.replace(
        regex,
        (match) =>
          `<span class="underline decoration-red-500 text-red-400">${match}</span>`
      );
    });

    return result;
  };

  const handleAnalyze = async () => {
    if (!draftText) return;

    setAnalysing(true);

    try {
      const res = await APL.post("/session/analyze", {
        text: draftText
      });

      const issues = res.data.issues;
      // console.log(issues)
      setBadWords(issues);

    } catch (err) {
      console.error(err);
      alert("Refine failed");
    } finally {
      setAnalysing(false);
    }
  };
  const handleRefine = async () => {
    if (!draftText) return;

    setRefining(true);

    try {
      const res = await APL.post("/session/refine", {
        text: draftText
      });

      const refined = res.data.refined_text;

      setDraftText(refined);
      setBadWords([]);

    } catch (err) {
      console.error(err);
      alert("Refine failed");
    } finally {
      setRefining(false);
    }
  };


  /* SAVE KNOWLEDGE */
  const handleStore = async () => {

    if (!activeSession?.id) {
      alert("Create or select a session first");
      return;
    }

    if (!draftText) {
      alert("No text to save or Need to press save button");
      return;
    }

    setStoring(true);

    try {

      await APL.put(`/session/${activeSession.id}/enable`);
      // alert("Saved to Knowledgebase");
      setEnable(true)
    } catch {
      alert("Saving failed or please save draft first");
    } finally {
      setStoring(false);
    }
  };

  const handleDisable = async () => {
    try {
      setDesabling(true);

      await APL.put(`/session/${activeSession.id}/disable`);

      setEnable(false);
    } catch (err) {
      console.error("Disable failed", err);
    } finally {
      setDesabling(false);
    }
  };
  // 🔹 LOADING STATE (prevents flicker)
  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-50 text-slate-400">
        Loading session...
      </div>
    );
  }

  /* FORMAT TIMER */
  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div className="flex-1 overflow-y-auto p-4 text-slate-800 bg-slate-50">

      {!activeSession && (
        <div className="h-full flex items-center justify-center text-slate-400 text-xl">
          👋 Welcome Admin — Create a New Session to Start
        </div>
      )}

      {activeSession && (
            <>
              {/* STATUS */}
              <div className="text-sm text-slate-500 mb-2">
                {loading ? "Loading…" : saving ? "Saving…" : "Saved"}
              </div>

              {/* TEXT AREA */}
              <div className="relative w-full bg-white border border-slate-200 rounded-2xl">

                {/* Highlight */}
                {hasBadWords && (
                  <div
                    className="absolute inset-0 p-6 text-slate-700 whitespace-pre-wrap pointer-events-none"
                    dangerouslySetInnerHTML={{
                      __html: highlightText(draftText, badWords)
                    }}
                  />
                )}

                {/* Input */}
                <textarea
                  value={draftText}
                  onChange={(e) => {
                    setDraftText(e.target.value);
                    setSaved(false);
                  }}
                  placeholder="Start typing your draft..."
                  disabled={loading}
                  className={`
              w-full bg-transparent rounded-2xl p-6 mb-2
              ${hasBadWords ? "text-transparent" : "text-slate-800"}
              caret-slate-900
              resize-none min-h-[300px] max-h-[400px]
              overflow-y-auto outline-none relative z-10
             `}
                />
              </div>

              {/* SAVE */}
              <div className="flex justify-end mb-3">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-slate-900 hover:bg-slate-800 px-6 py-2 rounded-xl text-white transition disabled:opacity-50"
                >
                  {saving ? "Saving…" : "Save"}
                </button>
              </div>

              {/* CONTROL PANEL */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col items-center gap-3 shadow-sm">

                {/* TIMER */}
                <div className="text-sm text-green-600 font-medium">
                  {fmt(duration)}
                </div>

                {/* FILE */}
                {file && (
                  <span className="text-xs text-slate-500 truncate max-w-[150px]">
                    {file.name}
                  </span>
                )}

                {/* AUDIO */}
                {audioURL && (
                  <audio controls src={audioURL} className="w-[320px] h-8" />
                )}

                {/* BUTTONS */}
                <div className="flex gap-10 flex-wrap justify-center">

                  <input
                    type="file"
                    id="adminFile"
                    accept=".pdf,.mp3,.wav,.txt"
                    disabled={recording}
                    onChange={(e) => setFile(e.target.files[0])}
                    className="hidden"
                  />

                  <label
                    htmlFor="adminFile"
                    className={`px-5 h-11 flex items-center rounded-full transition
              ${recording
                        ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer"
                      }`}
                  >
                    📁 Select File
                  </label>

                  <button
                    onClick={toggleRecording}
                    className={`px-5 h-11 flex items-center gap-2 rounded-full transition cursor-pointer
              ${recording
                        ? "bg-red-500 text-white"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                      }`}
                  >
                    <HiOutlineMicrophone size={20} />
                    {recording ? "Pause" : "Record"}
                  </button>

                  <button
                    disabled={recording}
                    onClick={handleStop}
                    className={`px-5 h-11 rounded-full transition cursor-pointer
              ${recording
                        ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                      }`}
                  >
                    Stop
                  </button>

                  <button
                    disabled={preprocessing || recording}
                    onClick={handleFileUpload}
                    className="px-5 h-11 rounded-full bg-slate-900 hover:bg-slate-800 text-white cursor-pointer transition"
                  >
                    {preprocessing ? "Processing..." : "Upload"}
                  </button>

                </div>

                {/* ACTION BUTTONS */}
                <div className="flex gap-8 flex-wrap justify-center">

                  <button
                    onClick={handleAnalyze}
                    disabled={analysing || recording || !draftText}
                    className="px-5 h-11 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 transition cursor-pointer"
                  >
                    {analysing ? "Analysing..." : "Analyze"}
                  </button>

                  <button
                    onClick={handleRefine}
                    disabled={refining || recording || !draftText}
                    className="px-5 h-11 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 transition cursor-pointer"
                  >
                    {refining ? "Refining..." : "Refine"}
                  </button>
                {enable ? (
                  <button
                  onClick={handleDisable}
                  disabled={disabling}
                  className={`px-6 h-11 rounded-full text-white transition cursor-pointer
                  ${disabling
                      ? "bg-red-100 cursor-not-allowed"
                      : "bg-red-500 hover:bg-red-400 border border-slate-200 active:scale-95"
                    }
                `}
                >
                  {disabling ? "Disabling..." : "Disable Session"}
                </button>
                   ) : (
                <button
                    onClick={handleStore}
                    disabled={storing || recording}
                    className="px-6 h-11 rounded-full bg-green-600 hover:bg-green-700 text-white transition cursor-pointer"
                  > 
                    {storing ? "Saving..." : "Save to KnowledgeBase"}
                  </button>
                ) }

                </div>
              </div>
            </>
          )
         }
    </div>
  );
}