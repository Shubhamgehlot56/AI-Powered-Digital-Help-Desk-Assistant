import { useState, useEffect, useRef } from "react";
import {
  HiOutlineHandThumbUp,
  HiOutlineHandThumbDown,
  HiOutlineEllipsisHorizontal,
  HiOutlineArrowPath,
  HiOutlinePencil,
  HiOutlineClipboard, HiOutlineCheck
} from "react-icons/hi2";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css"; // nice code theme
import API from "../../api";

export default function ChatArea({ setChats, activeChatId, messages, bottomRef, askHuman, handleRegenerate, isPublic, isLoadingChat, sendEditedMessage, downloadFile }) {
  const navigate = useNavigate();
  const [openIndex, setOpenIndex] = useState(null);
  const menuRef = useRef({});
  const [editingIndex, setEditingIndex] = useState(null);
  const [editedText, setEditedText] = useState("");
  const [copiedIndex, setCopiedIndex] = useState(null);



  // ================= OUTSIDE CLICK =================
  useEffect(() => {
    function handleClickOutside(e) {
      if (
        openIndex !== null &&
        menuRef.current[openIndex] &&
        !menuRef.current[openIndex].contains(e.target)
      ) {
        setOpenIndex(null);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [openIndex]);

  const handleEditSubmit = async (index) => {
    const newText = editedText;

    // Remove everything after this question
    setChats(prev =>
      prev.map(chat =>
        chat.id === activeChatId
          ? {
            ...chat,
            messages: chat.messages.slice(0, index)
          }
          : chat
      )
    );

    setEditingIndex(null);

    // Re-send as new question
    await sendEditedMessage(newText);
  };



  return (
    <div className="flex-1 overflow-y-auto px-6 pt-6 bg-white text-slate-900">
      {/* LOADING STATE */}
      {isLoadingChat && (
        <div className="h-full flex flex-col items-center justify-center text-slate-500">
          <div className="flex gap-1">
            <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></span>
            <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-100"></span>
            <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-200"></span>
          </div>
          <div className="text-sm mt-3">Loading chat...</div>
        </div>
      )}

      {/* EMPTY STATE */}
      {messages.length === 0 && !isLoadingChat && (
        <div className="h-full flex flex-col items-center justify-center text-slate-500">
          <div className="text-4xl mb-3">👋</div>
          <div className="text-2xl font-semibold text-slate-900">Welcome to HelpDesk</div>
          <div className="text-slate-600 text-sm mt-2">
            Ask any question or browse public questions
          </div>
        </div>
      )}

      {/* CHAT */}
      {messages.map((message, i) => {
        const ai = message.ai_answer;
        const human = message.human_answer;
        // console.log(message.sources)
        const sources = message.sources || [];
        const firstSource = sources[0];
        const isDownloadable =
          sources.length > 0 && sources[0]?.is_downloadable;

        return (
          <div key={i} className="w-full flex justify-center">
            <div className="w-full max-w-3xl">
              {/* USER */}
              {message.role === "user" && (
                <div className="flex justify-end mb-10 group relative">

                  {/* MESSAGE BUBBLE */}
                  <div className="bg-slate-100 text-slate-900 px-6 py-3 rounded-2xl max-w-[75%]  border border-slate-100">

                    {editingIndex === i ? (
                      <div
                        contentEditable
                        suppressContentEditableWarning
                        onInput={(e) => setEditedText(e.currentTarget.textContent)}
                        ref={(el) => {
                          if (el && editingIndex === i && el.innerText !== editedText) {
                            el.innerText = editedText; // set only once
                          }
                        }}
                        className="w-full whitespace-pre-wrap break-words text-sm leading-relaxed outline-none"
                      />
                    ) : (
                      <div className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                        {message.content}
                      </div>
                    )}

                  </div>
                  {!isPublic && (
                    <div className="absolute right-2 -bottom-7 flex items-center gap-2 opacity-0 group-hover:opacity-100  transition">

                      {/* EDIT / SAVE */}
                      {editingIndex === i ? (
                        <>
                          <button
                            onClick={() => handleEditSubmit(i)}
                            className="text-[10px] px-2 py-1 rounded bg-slate-100 text-slate-100 text-slate-900 hover:bg-slate-300"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditingIndex(null)}
                            className="text-[10px] px-2 py-1 rounded bg-slate-100 text-slate-900 hover:bg-slate-300"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(message.content);
                              setCopiedIndex(i);
                              setTimeout(() => setCopiedIndex(null), 1500);
                            }}
                            className="p-1.5 rounded-md  border border-slate-100 text-slate-900 hover:text-green-400 hover:bg-slate-100 transition"
                          >
                            {copiedIndex === i ? (
                              <HiOutlineCheck size={16} className="text-green-400" />
                            ) : (
                              <HiOutlineClipboard size={14} />
                            )}
                          </button>
                          <button
                            onClick={() => {
                              setEditingIndex(i);
                              setEditedText(message.content);
                            }}
                            className="p-1.5 rounded-md  border border-slate-100 text-slate-900 hover:text-blue-400 hover:bg-slate-100 transition"
                          >
                            <HiOutlinePencil size={14} />
                          </button>
                        </>
                      )}

                    </div>)}
                  {/* ACTIONS BELOW RIGHT */}


                </div>
              )}

              {/* ASSISTANT */}
              {message.role === "assistant" && (
                <div className="mb-6">
                  <div className="w-full max-w-3xl">
                    {/* MESSAGE BLOCK */}
                    <div className="w-full text-left">
                      {/* AI LABEL */}
                      <div className="text-xs mb-1 text-slate-400">
                        AI Answer :
                      </div>

                      {/* AI ANSWER */}

                      <div className="w-full pr-2 text-sm leading-relaxed">
                        {message.status === "loading" ? (
                          <div className="flex items-center gap-2 text-slate-500">
                            <span className="animate-pulse">Thinking...</span>

                            <span className="flex gap-1">
                              <span className="w-1 h-1 bg-slate-500 rounded-full animate-bounce"></span>
                              <span className="w-1 h-1 bg-slate-500 rounded-full animate-bounce delay-150"></span>
                              <span className="w-1 h-1 bg-slate-500 rounded-full animate-bounce delay-300"></span>
                            </span>
                          </div>
                        ) : (
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            rehypePlugins={[rehypeHighlight]}
                            components={{
                              h1: (props) => (
                                <h1 className="text-xl font-bold mt-4 mb-2 text-slate-900" {...props} />
                              ),
                              h2: (props) => (
                                <h2 className="text-lg font-semibold mt-4 mb-2 text-slate-800" {...props} />
                              ),
                              h3: (props) => (
                                <h3 className="text-md font-semibold mt-3 mb-1 text-slate-800" {...props} />
                              ),

                              p: (props) => (
                                <p className="mb-3 text-slate-700 leading-relaxed" {...props} />
                              ),

                              strong: (props) => (
                                <strong className="font-semibold text-slate-900" {...props} />
                              ),

                              ul: (props) => (
                                <ul className="list-disc pl-5 mb-3 text-slate-800 space-y-1" {...props} />
                              ),

                              ol: (props) => (
                                <ol className="list-decimal pl-5 mb-3 text-slate-800 space-y-1" {...props} />
                              ),

                              li: (props) => (
                                <li className="leading-relaxed" {...props} />
                              ),

                              code({ inline, children, ...props }) {
                                return !inline ? (
                                  <pre className="bg-slate-900 text-slate-100 text-sm p-3 rounded-lg overflow-x-auto mb-3">
                                    <code {...props}>{children}</code>
                                  </pre>
                                ) : (
                                  <code className="bg-slate-200 px-1 py-0.5 rounded text-sm text-slate-900">
                                    {children}
                                  </code>
                                );
                              },

                              blockquote: (props) => (
                                <blockquote className="border-l-4 border-slate-300 pl-3 italic text-slate-600 mb-3" {...props} />
                              ),
                            }}
                          >
                            {typeof ai === "string" ? ai : ""}
                          </ReactMarkdown>
                        )}


                        {/* CTA TEXT */}
                        {message.status !== "loading" && (
                          <div className="mt-5 space-y-3">

                            {message.status === "ai_answered" && isDownloadable && (
                              <div className="flex items-center gap-2 text-xs text-slate-500 mt-2 flex-wrap">

                                <span>Need more details?</span>

                                <button
                                  onClick={() =>
                                    downloadFile(
                                      `/user/documents/${sources[0].source_id}`,
                                      sources[0].file_name || "file.pdf"
                                    )
                                  }
                                  className="text-slate-700 hover:text-black underline decoration-dotted underline-offset-4 transition cursor-pointer font-medium"
                                >
                                  View Source Document
                                </button>

                              </div>
                            )}
                            {message.status !== "pending" && !isPublic && (
                              <>
                                <p className="text-sm text-slate-500 leading-relaxed">
                                  Not satisfied with this answer?{" "}
                                  <button
                                    onClick={() => askHuman(i)}
                                    className="text-slate-600 hover:text-slate-800 underline decoration-dotted underline-offset-4 transition cursor-pointer"
                                  >
                                    Ask Human
                                  </button>{" "}
                                  or{" "}
                                  <button
                                    onClick={() => navigate("/appointmentUser")}
                                    className="text-slate-600 hover:text-slate-800 underline decoration-dotted underline-offset-4 transition cursor-pointer"
                                  >
                                    Book Appointment
                                  </button>
                                </p>
                              </>
                            )}

                          </div>
                        )}


                      </div>
                      {/* AI ACTIONS - COPY ALWAYS, MENU ONLY FOR MY CHATS */}
                      {message.status !== "loading" && (
                        <div className="flex items-center gap-4 mt-2">
                          <ActionIcon
                            icon={
                              copiedIndex === i ? (
                                <HiOutlineCheck size={16} className="text-green-400" />
                              ) : (
                                <HiOutlineClipboard size={16} />
                              )
                            }
                            onClick={() => {
                              navigator.clipboard.writeText(ai);
                              setCopiedIndex(i);
                              setTimeout(() => setCopiedIndex(null), 1500);
                            }}
                            title="Copy"
                            className="
                             opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                          />


                          {!isPublic && (
                            <>
                              <ActionIcon
                                icon={<HiOutlineHandThumbUp size={18} />}
                                title="Like"
                              />

                              <ActionIcon
                                icon={<HiOutlineHandThumbDown size={18} />}
                                title="Dislike"
                              />

                              <ActionIcon
                                icon={<HiOutlineArrowPath size={18} />}
                                onClick={() => handleRegenerate(i)}
                                title="Regenerate"
                              />


                              <div
                                className="relative"
                                ref={(el) => (menuRef.current[i] = el)}
                              >
                                <ActionIcon
                                  icon={<HiOutlineEllipsisHorizontal size={20} />}
                                  onClick={() =>
                                    setOpenIndex(openIndex === i ? null : i)
                                  }
                                  title="More options"
                                />

                                {/* {openIndex === i && (
                                  <div className="absolute right-0 mt-2 bg-white border border-slate-200 rounded-lg shadow-xl w-48 z-30">
                                    <MenuItem
                                      label="Ask Human"
                                      onClick={() => {
                                        askHuman(i);
                                        setOpenIndex(null);
                                      }}
                                    />

                                    <MenuItem label="Book Appointment"
                                      onClick={() => navigate("/appointmentUser")} />
                                  </div>
                                )} */}
                              </div>

                            </>
                          )}
                        </div>
                      )}
                      {message.ask && (
                        <div className="mt-6">
                          <div className="text-xs mb-1 text-slate-500">
                            {message.ask}
                          </div>
                        </div>)}

                      {/* HUMAN SECTION */}
                      {message.status !== "ai_answered" && message.status !== "loading" && (
                        <div className="mt-6">
                          <div className="text-xs mb-1 text-slate-500">
                            Human Answer :
                          </div>

                          {message.status === "pending" ? (
                            <div className="text-warning-600 text-sm">
                              Waiting for Desk Person answer...
                            </div>
                          ) : (
                            <>
                              <div className="whitespace-pre-wrap break-all max-h-[60vh] overflow-y-auto pr-2">
                                {typeof human === "string" ? human : ""}
                              </div>

                              {/* HUMAN ACTION */}
                              <div className="flex items-center gap-4 mt-3">
                                <ActionIcon
                                  icon={<HiOutlineClipboard size={18} />}
                                  onClick={() => {
                                    if (typeof human === "string") {
                                      navigator.clipboard.writeText(human);
                                    }
                                  }}
                                />
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>

  );
}

// ================= ICON =================
function ActionIcon({ icon, onClick, title }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="p-2 rounded-lg transition hover:bg-slate-100 cursor-pointer active:scale-90 text-slate-700"
    >
      {icon}
    </button>
  );
}

// ================= MENU =================
function MenuItem({ label, onClick }) {
  return (
    <div
      onClick={onClick}
      className="px-4 py-2 text-sm hover:bg-slate-200 cursor-pointer text-slate-900 transition-colors"
    >
      {label}
    </div>
  );
}