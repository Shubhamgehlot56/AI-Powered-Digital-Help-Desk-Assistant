import { useState, useEffect } from "react";
import {
  HiOutlineBars3,
  HiOutlineTrash,
  HiOutlineUserCircle,
  HiOutlinePencilSquare,
  HiChevronRight
} from "react-icons/hi2";
import { useNavigate, useLocation } from "react-router-dom";

export default function Sidebar({
  open,
  setOpen,
  publicChats,
  chats,
  activeChatId,
  newChat,
  deleteChat,
  loadChat,
  loadPublicChat
}) {

  const [menuOpen, setMenuOpen] = useState(null);
  const [showPublic, setShowPublic] = useState(true);
  const [showMy, setShowMy] = useState(true);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".menu-container")) {
        setMenuOpen(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div
      className={`bg-white text-slate-900 border-r border-slate-200 ${open ? "w-70" : "w-16"}
      h-full p-3 flex flex-col transition-all duration-300`}
    >

      {/* Header */}
      <div className="flex items-center justify-end mb-4">

        <button
          onClick={() => setOpen(!open)}
          className="p-2 rounded cursor-pointer hover:bg-slate-100 transition-colors"
        >
          <HiOutlineBars3 size={20} />
        </button>

      </div>

      {/* New Chat Button */}
      <button
        onClick={newChat}
        className="p-2 mb-3 cursor-pointer hover:bg-slate-100 rounded flex items-center gap-2 text-sm transition-colors font-medium"
      >
        <HiOutlinePencilSquare size={20} />
        {open && <span>New Chat</span>}
      </button>

      {/* Chats List */}
      {open && (
        <div className="flex-1 overflow-y-auto">

          {/* PUBLIC CHATS */}
          {publicChats.length > 0 && (
            <>
              <div
                onClick={() => setShowPublic(!showPublic)}
                className="flex items-center justify-between text-xs text-slate-500 mb-1 hover:text-slate-900 cursor-pointer px-2 transition-colors"
              >
                <span>Public Chats</span>
                <HiChevronRight
                  size={16}
                  className={`transition-transform ${showPublic ? "rotate-90" : ""}`}
                />
              </div>

              {showPublic && (
                <div className="space-y-1 mb-3">
                  {publicChats.map((chat) => (
                    <div key={`public_${chat.id}`} className="group">
                      <div
                        onClick={() => navigate(`/c/public_${chat.id}`)}
                        className={`flex items-center justify-between text-sm p-2 rounded cursor-pointer transition-colors ${location.pathname === `/c/public_${chat.id}`}
                            ? "bg-slate-200 text-slate-900"
                            : "hover:bg-slate-100 text-slate-700"
                          }`}
                      >
                        <span className="truncate flex-1 text-slate-700">
                          {chat.question.slice(0, 30)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="border-b border-slate-200 mb-3"></div>
            </>
          )}

          {/* MY CHATS */}
          <div
            onClick={() => setShowMy(!showMy)}
            className="flex items-center justify-between text-xs text-slate-500 mb-1 hover:text-slate-900 cursor-pointer px-2 transition-colors"
          >
            <span>My Chats</span>
            <HiChevronRight
              size={16}
              className={`transition-transform ${showMy ? "rotate-90" : ""}`}
            />
          </div>

          {showMy && (
            <>
              {chats.length === 0 ? (
                <div className="text-xs text-slate-500 px-2 py-4 text-center">
                  No chats yet. Start a new one!
                </div>
              ) : (
                <div className="space-y-1">
                  {chats.map((chat) => (
                    <div key={chat.id} className="group">
                      <div
                        onClick={() => navigate(`/c/${chat.id}`)}
                        className={`flex items-center justify-between text-sm p-2 rounded cursor-pointer transition-colors ${location.pathname === `/c/${chat.id}`
                          ? "bg-slate-200 text-slate-900"
                          : "hover:bg-slate-100 text-slate-700"
                          }`}
                      >
                        <span className="truncate flex-1 text-slate-700">
                          {chat.title}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteChat(chat.id);
                          }}
                          className="p-1 opacity-0 group-hover:opacity-100 hover:bg-error-100 rounded cursor-pointer transition-all"
                          title="Delete chat"
                        >
                          <HiOutlineTrash size={16} className="text-error-600" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Admin Login
      <button
        onClick={() => navigate("/adminDashboard")}
        className="mt-auto border-t cursor-pointer border-gray-600 pt-1 p-1 rounded hover:bg-slate-100 flex items-center justify-center gap-2"
      >
        <HiOutlineUserCircle size={18} />
        {open && <span>Admin Dashboard</span>}
      </button> */}

    </div>
  );
}