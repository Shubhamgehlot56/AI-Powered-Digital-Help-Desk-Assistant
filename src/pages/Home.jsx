import { useState, useRef, useEffect } from "react";
import Sidebar from "../components/HomeComponents/Sidebar";
import Header from "../components/HomeComponents/Header";
import ChatArea from "../components/HomeComponents/ChatArea";
import ChatInput from "../components/HomeComponents/ChatInput";
import API from "../api";
import useAuthStore from "../store/authStore";
import toast from "react-hot-toast";
import { useParams, useNavigate } from "react-router-dom";

export default function Home() {
  const { chatId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const logout = useAuthStore((s) => s.logout);

  const [sidebarOpen, setSidebarOpen] = useState(true);

  // ChatGPT-like structure: chats contain multiple Q&A
  const [chats, setChats] = useState([]); // [{id, title, messages: []}]
  const [publicChats, setPublicChats] = useState([]); // Public chats from API
  const [activeChatId, setActiveChatId] = useState(null);
  const [currentPublicQuestion, setCurrentPublicQuestion] = useState(null); // Currently displayed public question
  const [isLoadingChat, setIsLoadingChat] = useState(false); // Track if chat is loading
  const [input, setInput] = useState("");
  const [showLoginPopup, setShowLoginPopup] = useState(false);
  const bottomRef = useRef(null);



  const [deskId, setDeskId] = useState(1);
  const [admins, setAdmins] = useState([]);


  // fetch admins
  useEffect(() => {
    const fetchAdmins = async () => {
      try {
        const res = await API.get("/admin-auth/admins");
        // console.log(res.data)
        setAdmins(res.data);
      } catch (err) {
        console.error("Failed to fetch admins", err);
      }
    };

    fetchAdmins();
  }, []);


  // Get current chat's messages
  const currentChat = chats.find(c => c.id === activeChatId);
  const messages = currentPublicQuestion
    ? [
      { role: "user", content: currentPublicQuestion.question },
      {
        role: "assistant",
        ai_answer: currentPublicQuestion.answer || "",
        human_answer: currentPublicQuestion.human_answer || "",
        ask: null,
        status: currentPublicQuestion.human_answer ? "human_answered" : "ai_answered",
        id: currentPublicQuestion.id
      }
    ]
    : currentChat?.messages || [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!user) {
      setChats([]);
      setActiveChatId(null);
    } else {
      // Load user's existing chats/sessions from API
      loadUserChats();
    }
  }, [user]);

  useEffect(() => {
    if (!chatId) return;

    if (chatId.startsWith("public_")) {
      const id = chatId.replace("public_", "");
      const publicChat = publicChats.find(c => c.id == id);
      if (publicChat) loadPublicChat(publicChat);
    } else {
      const chatExists = chats.find(c => c.id === chatId);

      // ✅ ONLY load from backend if chat exists in sidebar (already saved)
      if (chatExists) {
        loadChat(chatId);
      } else {
        // ✅ NEW CHAT → just set active, NO API CALL
        setActiveChatId(chatId);
        setCurrentPublicQuestion(null);
      }
    }
  }, [chatId, chats, publicChats]);

  // Load user's chats from /user/sessions endpoint
  const loadUserChats = async () => {
    try {
      const res = await API.get("/user/sessions");
      if (res.data && Array.isArray(res.data)) {
        // Convert API response to chat objects
        const userChats = res.data.map(session => ({
          id: session.session_id,
          title: session.last_question.slice(0, 50) + (session.last_question.length > 50 ? "..." : ""),
          messages: [], // Messages will be loaded on demand
          created_at: session.created_at,
          lastQuestion: session.last_question
        }));
        setChats(userChats);
      }
    } catch (err) {
      // console.log("Failed to load user chats", err.message);
      toast.error("Failed to load user chats");
      setChats([]);
    }
  };

  // Load public chats on mount
  useEffect(() => {
    const loadPublicChats = async () => {
      try {
        let res;
        res = await API.get("/public-questions");

        if (res.data && Array.isArray(res.data)) {
          // Filter for public questions if using admin endpoint
          const publicQuestionsOnly = res.data.filter(q => q.is_public);
          setPublicChats(publicQuestionsOnly);
        }
      } catch (err) {
        // console.log("No public questions available", err.message);
        toast.error("No public questions available");
        // Public chats are optional - just set to empty array
        setPublicChats([]);
      }
    };
    loadPublicChats();
  }, []);

  // Create new chat - just set active without adding to sidebar yet
  const newChat = () => {
    // Generate chat ID but don't add to chats array yet
    const newChatId = `chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    setActiveChatId(newChatId);
    setCurrentPublicQuestion(null);
    navigate(`/c/${newChatId}`);
  };

  // Send message to API with chat_id
  const sendMessage = async () => {
    if (!input.trim()) return;

    // If viewing a public chat, create a new private chat first
    if (currentPublicQuestion) {
      const newChatId = `chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      setActiveChatId(newChatId);
      setCurrentPublicQuestion(null);
      // Return and let the user send on the new chat (they'll click send again)
      return;
    }

    // Auto-create chat on first message if no active chat, or if active chat not yet in sidebar
    let chatIdToUse = activeChatId;
    let needsToCreateChat = false;

    if (!activeChatId) {
      // No active chat at all - generate one
      chatIdToUse = `chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      needsToCreateChat = true;
    } else {
      // Check if this chat exists in our chats array
      const chatInArray = chats.find(c => c.id === activeChatId);
      if (!chatInArray) {
        // Chat ID exists but not in array - it's a new chat waiting for first message
        needsToCreateChat = true;
        chatIdToUse = activeChatId;
      }
    }

    // If this is a new chat, create it with the first message as title
    if (needsToCreateChat) {
      const newChatObj = {
        id: chatIdToUse,
        title: input.slice(0, 50) + (input.length > 50 ? "..." : ""),
        messages: [],
        created_at: new Date().toISOString()
      };
      setChats(prev => [newChatObj, ...prev]);
      setActiveChatId(chatIdToUse);
      navigate(`/c/${chatIdToUse}`);
    }

    const text = input;
    setInput("");

    // Add user message immediately
    const userMessage = { role: "user", content: text };
    setChats(prev =>
      prev.map(chat =>
        chat.id === chatIdToUse
          ? { ...chat, messages: [...chat.messages, userMessage] }
          : chat
      )
    );

    // Add loading assistant message
    const loadingMessage = {
      role: "assistant",
      status: "loading",
      ai_answer: "",
      human_answer: "",
      ask: null,
      id: null
    };
    setChats(prev =>
      prev.map(chat =>
        chat.id === chatIdToUse
          ? { ...chat, messages: [...chat.messages, loadingMessage] }
          : chat
      )
    );

    try {
      // console.log(deskId)
      const res = await API.post("/ask", { text, session_id: chatIdToUse, admin_id: deskId });
      const q = res.data;
      console.log(q)
      // Replace loading message with actual response
      setChats(prev =>
        prev.map(chat =>
          chat.id === chatIdToUse
            ? {
              ...chat,
              messages: chat.messages.map(msg =>
                msg.role === "assistant" && msg.status === "loading"
                  ? {
                    role: "assistant",
                    ai_answer: q.answer || "",
                    human_answer: "",
                    ask: null,
                    status: q.status,
                    id: q.question_id,
                    sources: q.sources || []
                  }
                  : msg
              )
            }
            : chat
        )
      );
    } catch (err) {
      if (err === "Guest limit reached. Please login.") {
        setShowLoginPopup(true);
        return;
      }

      let errorMsg = err?.response?.data?.detail;
      if (typeof errorMsg === "object") {
        errorMsg = errorMsg?.msg || JSON.stringify(errorMsg);
      }
      errorMsg = errorMsg || "⚠ Server error. Try again.";

      // Replace loading message with error
      setChats(prev =>
        prev.map(chat =>
          chat.id === chatIdToUse
            ? {
              ...chat,
              messages: chat.messages.map(message =>
                message.role === "assistant" && message.status === "loading"
                  ? {
                    role: "assistant",
                    ai_answer: errorMsg,
                    human_answer: "",
                    ask: null,
                    status: "ai_answered",
                    id: null
                  }
                  : message
              )
            }
            : chat
        )
      );
    }
  };

  const sendEditedMessage = async (text) => {
    // same as sendMessage but using text instead of input
    if (!text.trim()) return;

    // If viewing a public chat, create a new private chat first
    if (currentPublicQuestion) {
      const newChatId = `chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      setActiveChatId(newChatId);
      setCurrentPublicQuestion(null);
      // Return and let the user send on the new chat (they'll click send again)
      return;
    }

    // Auto-create chat on first message if no active chat, or if active chat not yet in sidebar
    let chatIdToUse = activeChatId;
    let needsToCreateChat = false;

    if (!activeChatId) {
      // No active chat at all - generate one
      chatIdToUse = `chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      needsToCreateChat = true;
    } else {
      // Check if this chat exists in our chats array
      const chatInArray = chats.find(c => c.id === activeChatId);
      if (!chatInArray) {
        // Chat ID exists but not in array - it's a new chat waiting for first message
        needsToCreateChat = true;
        chatIdToUse = activeChatId;
      }
    }

    // If this is a new chat, create it with the first message as title
    if (needsToCreateChat) {
      const newChatObj = {
        id: chatIdToUse,
        title: text.slice(0, 50) + (text.length > 50 ? "..." : ""),
        messages: [],
        created_at: new Date().toISOString()
      };
      setChats(prev => [newChatObj, ...prev]);
      setActiveChatId(chatIdToUse);
    }

    // Add user message immediately
    const userMessage = { role: "user", content: text };
    setChats(prev =>
      prev.map(chat =>
        chat.id === chatIdToUse
          ? { ...chat, messages: [...chat.messages, userMessage] }
          : chat
      )
    );

    // Add loading assistant message
    const loadingMessage = {
      role: "assistant",
      status: "loading",
      ai_answer: "",
      human_answer: "",
      ask: null,
      id: null
    };
    setChats(prev =>
      prev.map(chat =>
        chat.id === chatIdToUse
          ? { ...chat, messages: [...chat.messages, loadingMessage] }
          : chat
      )
    );

    try {
      const res = await API.post("/ask", { text, session_id: chatIdToUse, admin_id: deskId });
      const q = res.data;
      console.log(q)
      // Replace loading message with actual response
      setChats(prev =>
        prev.map(chat =>
          chat.id === chatIdToUse
            ? {
              ...chat,
              messages: chat.messages.map(msg =>
                msg.role === "assistant" && msg.status === "loading"
                  ? {
                    role: "assistant",
                    ai_answer: q.answer || "",
                    human_answer: "",
                    ask: null,
                    status: q.status,
                    id: q.question_id,
                    sources: q.sources || []
                  }
                  : msg
              )
            }
            : chat
        )
      );
    } catch (err) {
      if (err === "Guest limit reached. Please login.") {
        setShowLoginPopup(true);
        return;
      }

      let errorMsg = err?.response?.data?.detail;
      if (typeof errorMsg === "object") {
        errorMsg = errorMsg?.msg || JSON.stringify(errorMsg);
      }
      errorMsg = errorMsg || "⚠ Server error. Try again.";

      // Replace loading message with error
      setChats(prev =>
        prev.map(chat =>
          chat.id === chatIdToUse
            ? {
              ...chat,
              messages: chat.messages.map(message =>
                message.role === "assistant" && message.status === "loading"
                  ? {
                    role: "assistant",
                    ai_answer: errorMsg,
                    human_answer: "",
                    ask: null,
                    status: "ai_answered",
                    id: null
                  }
                  : message
              )
            }
            : chat
        )
      );
    }
  };

  const deleteChat = async (chatId) => {
    try {
      const chatToDelete = chats.find(c => c.id === chatId);
      // Don't allow deletion of public chats
      if (chatToDelete?.isPublic) {
        console.log("Cannot delete public chats");
        return;
      }
      // Call DELETE API endpoint to delete the session
      await API.delete(`/user/sessions/${chatId}`);

      // Remove from local state after successful deletion
      setChats(prev => prev.filter(c => c.id !== chatId));
      if (activeChatId === chatId) {
        setActiveChatId(null);
      }
    } catch (err) {
      console.log("Delete error", err);
    }
  };

  // Load a public chat - just display the public question without creating a chat
  const loadPublicChat = (publicChat) => {
    setCurrentPublicQuestion(publicChat);
    setActiveChatId(null); // Clear active private chat
  };

  // Load a private chat and fetch its messages if needed
  const loadChat = async (chatId) => {
    setCurrentPublicQuestion(null); // Clear public chat view

    // If messages are already loaded, set active immediately
    const chat = chats.find(c => c.id === chatId);
    if (chat && chat.messages && chat.messages.length > 0) {
      setActiveChatId(chatId);
      return;
    }

    // Show loading state while fetching
    setIsLoadingChat(true);

    // Load messages for this chat from API
    try {
      const res = await API.get(`/user/sessions/${chatId}`);
      // console.log(res.data)
      if (res.data && res.data.questions && Array.isArray(res.data.questions)) {
        // Convert questions array to messages format
        const messages = [];
        res.data.questions.forEach(question => {
          // Add user message
          messages.push({
            role: "user",
            content: question.question
          });
          // Add assistant message
          messages.push({
            role: "assistant",
            ai_answer: question.ai_answer || "",
            human_answer: question.human_answer || "",
            ask: null,
            status: question.status || "ai_answered",
            id: question.id
          });
        });

        // Update the chat with loaded messages
        setChats(prev =>
          prev.map(c =>
            c.id === chatId
              ? { ...c, messages }
              : c
          )
        );

        // Now set active chat after messages are loaded
        setActiveChatId(chatId);
      }
    } catch (err) {
      console.log("Failed to load chat messages", err.message);
      // Set active even if loading fails, so user can see the chat
      setActiveChatId(chatId);
    } finally {
      setIsLoadingChat(false);
    }
  };

  // ================= REGENERATE =================
  const handleRegenerate = async (messageIndex) => {
    try {
      // Set loading state
      setChats(prev =>
        prev.map(chat =>
          chat.id === activeChatId
            ? {
              ...chat,
              messages: chat.messages.map((msg, idx) =>
                idx === messageIndex ? { ...msg, status: "loading" } : msg
              )
            }
            : chat
        )
      );

      const message = messages[messageIndex];
      const res = await API.post(`/regenerate/${message.id}`);
      const newans = res.data.answer;

      // Update with new answer
      setChats(prev =>
        prev.map(chat =>
          chat.id === activeChatId
            ? {
              ...chat,
              messages: chat.messages.map((msg, idx) =>
                idx === messageIndex
                  ? { ...msg, ai_answer: newans, status: "ai_answered" }
                  : msg
              )
            }
            : chat
        )
      );
    } catch (err) {
      toast.error("Regenerate failed");
      setChats(prev =>
        prev.map(chat =>
          chat.id === activeChatId
            ? {
              ...chat,
              messages: chat.messages.map((msg, idx) =>
                idx === messageIndex
                  ? { ...msg, ai_answer: "⚠ Server error. Try again.", status: "ai_answered" }
                  : msg
              )
            }
            : chat
        )
      );
    }
  };

  // ================= ASK HUMAN =================
  async function askHuman(messageIndex) {
    try {
      const message = messages[messageIndex];

      // Set loading state
      setChats(prev =>
        prev.map(chat =>
          chat.id === activeChatId
            ? {
              ...chat,
              messages: chat.messages.map((msg, idx) =>
                idx === messageIndex ? { ...msg, ask: "⏳ Sending request..." } : msg
              )
            }
            : chat
        )
      );

      const res = await API.put(`/user/questions/${message.id}/ask-admin`);

      setChats(prev =>
        prev.map(chat =>
          chat.id === activeChatId
            ? {
              ...chat,
              messages: chat.messages.map((msg, idx) =>
                idx === messageIndex ? { ...msg, ask: "Waiting for Desk Person answer..." } : msg
              )
            }
            : chat
        )
      );
      toast.success(res.data.message);
    } catch (err) {
      setChats(prev =>
        prev.map(chat =>
          chat.id === activeChatId
            ? {
              ...chat,
              messages: chat.messages.map((msg, idx) =>
                idx === messageIndex ? { ...msg, ask: "❌ Question Already send for human answer" } : msg
              )
            }
            : chat
        )
      );
      toast.error(" Question Already send ")
    }
  }

  const downloadFile = async (url, filename) => {
    try {
      let finalUrl = url;

      // ✅ attach admin_id
      if (url.includes("/documents/")) {
        const adminId = deskId;

        if (adminId) {
          const separator = url.includes("?") ? "&" : "?";
          finalUrl = `${url}${separator}admin_id=${adminId}`;
        } else {
          console.warn("admin_id missing");
        }
      }

      console.log("FINAL URL:", finalUrl);

      const res = await API.get(finalUrl, {
        responseType: "blob",
      });

      const blob = new Blob([res.data], {
        type: "application/pdf",
      });

      const fileURL = window.URL.createObjectURL(blob);

      // ✅ open in new tab instead of download
      window.open(fileURL, "_blank");

    } catch (err) {
      console.error("View failed", err);
    }
  };
  return (
    <div
      className="h-screen flex overflow-hidden bg-slate-50"
    >

      <Sidebar
        open={sidebarOpen}
        setOpen={setSidebarOpen}
        publicChats={publicChats}
        chats={chats}
        activeChatId={activeChatId}
        newChat={newChat}
        deleteChat={deleteChat}
        loadChat={loadChat}
        loadPublicChat={loadPublicChat}
      />

      <div className="flex-1 flex flex-col">

        <Header user={user} logout={logout} setDeskId={setDeskId} admins={admins} />

        <ChatArea
          setChats={setChats}
          activeChatId={activeChatId}
          messages={messages}
          bottomRef={bottomRef}
          askHuman={askHuman}
          handleRegenerate={handleRegenerate}
          isPublic={!!currentPublicQuestion}
          isLoadingChat={isLoadingChat}
          sendEditedMessage={sendEditedMessage}
          downloadFile={downloadFile}
        />

        <ChatInput
          input={input}
          setInput={setInput}
          sendMessage={sendMessage}
          disabled={!!currentPublicQuestion}
          isPublic={!!currentPublicQuestion}
          onCreateNewChat={newChat}
          isEmpty={messages.length === 0}
        />

      </div>
      {showLoginPopup && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl text-slate-900 w-[320px] text-center">

            <h2 className="text-lg font-semibold mb-2">
              Login Required
            </h2>

            <p className="text-sm text-slate-600 mb-4">
              You’ve reached free question limit.
            </p>

            <button
              onClick={() => window.location.href = "/login"}
              className="bg-blue-600 px-4 py-2 rounded-lg w-full mb-2"
            >
              Login
            </button>

            <button
              onClick={() => setShowLoginPopup(false)}
              className="text-gray-400 text-sm"
            >
              Cancel
            </button>

          </div>
        </div>
      )}
    </div>
  );
}