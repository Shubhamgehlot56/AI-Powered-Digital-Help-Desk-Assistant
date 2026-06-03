import { useRef, useEffect, useState } from "react";
import { HiOutlineMicrophone } from "react-icons/hi2";
import { MdAdd } from "react-icons/md";

export default function ChatInput({
  input,
  setInput,
  sendMessage,
  isPublic,
  onCreateNewChat,
}) {
  const recognitionRef = useRef(null);
  const [isListening, setIsListening] = useState(false);

  const ref = useRef(null);

  // 🔥 RESET textarea height when input clears
  useEffect(() => {
    if (input === "" && ref.current) {
      ref.current.style.height = "auto";
    }
  }, [input]);

  // Show special UI for public chats
  if (isPublic) {
    return null;
  }

  const handleMic = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Speech recognition not supported in this browser");
      return;
    }

    // 🔁 TOGGLE
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();

    // ✅ FIXED (was "IN")
    recognition.lang = "en-IN"; // or "hi-IN"
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      let transcript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }

      setInput((prev) => prev + " " + transcript);
    };

    recognition.onerror = (e) => {
      console.error("Mic error:", e);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
    recognitionRef.current = recognition;
  };

  return (
    <div className="w-full py-10 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-end gap-3 px-5 py-3 rounded-3xl transition-all border border-slate-200 bg-white text-slate-900">
          
          {/* Plus Button */}
          <button
            onClick={onCreateNewChat}
            className="flex-shrink-0 transition-colors hover:scale-110 active:scale-95 text-slate-700"
            title="New chat"
          >
            <MdAdd size={24} />
          </button>

          {/* Textarea */}
          <textarea
            ref={ref}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              ref.current.style.height = "auto";
              ref.current.style.height =
                Math.min(ref.current.scrollHeight, 150) + "px";
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            className="flex-1 w-full bg-white text-slate-900 outline-none resize-none scrollbar-hide text-base leading-6"
            placeholder="Ask anything"
            rows={1}
          />

          {/* 🎤 MIC BUTTON */}
          <button
            onClick={handleMic}
            className={`flex-shrink-0 transition-colors cursor-pointer hover:scale-110 active:scale-95 ${
              isListening ? "text-red-500" : "text-slate-700"
            }`}
            title="Voice input"
          >
            <HiOutlineMicrophone size={20} />
          </button>

          {/* SEND OR WAVE */}
          {input.trim() && !isListening ? (
            <button
              onClick={sendMessage}
              className="flex-shrink-0 transition-colors hover:scale-110 active:scale-95"
              title="Send message"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M16.6915026,12.4744748 L3.50612381,13.2599618 C3.19218622,13.2599618 3.03521743,13.4170592 3.03521743,13.5741566 L1.15159189,20.0151496 C0.8376543,20.8006365 0.99,21.89 1.77946707,22.52 C2.41,22.99 3.50612381,23.1 4.13399899,22.8429026 L21.714504,14.0454487 C22.6563168,13.5741566 23.1272231,12.6315722 22.9702544,11.6889879 L4.13399899,1.16346271 C3.34915502,0.9 2.40734225,1.00636533 1.77946707,1.4776575 C0.994623095,2.10604706 0.837654326,3.0486314 1.15159189,3.99021575 L3.03521743,10.4310088 C3.03521743,10.5881061 3.34915502,10.7452035 3.50612381,10.7452035 L16.6915026,11.5306905 Z" />
              </svg>
            </button>
          ) : (
            // 🔥 LIVE WAVEFORM
            <div className="flex items-center gap-[2px] px-1">
              {[...Array(5)].map((_, i) => (
                <span
                  key={i}
                  className={`w-[3px] rounded-full ${
                    isListening
                      ? "bg-green-500 animate-wave"
                      : "bg-slate-400 h-3"
                  }`}
                  style={{
                    animationDelay: `${i * 0.1}s`,
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}