import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  HiOutlineBars3,
  HiOutlinePlus,
  HiOutlineMagnifyingGlass
} from "react-icons/hi2";

export default function AdminSidebar({
  sessions,
  newSession,
  renameSession,
  deleteSession,
  activeSession,
  setActiveSession
}) {

  const [open, setOpen] = useState(true);
  const [activeMenu, setActiveMenu] = useState(null);
  const [editingId, setEditingId] = useState(null);

  const navigate = useNavigate();
  const ref = useRef();

  useEffect(() => {
    const close = e => {
      if (ref.current && !ref.current.contains(e.target)) {
        setActiveMenu(null);
      }
    };

    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);

  }, []);

  const handleRename = async (session, name) => {

    if (!name.trim()) return;

    await renameSession(session.id, name);

    setEditingId(null);
  };

  const handleDelete = async (session) => {

    await deleteSession(session.id);

    setActiveMenu(null);
  };

  return (
    <div
      className={`bg-white text-slate-900 border-r border-slate-200 ${open ? "w-60" : "w-16"
        } h-full p-3 flex flex-col transition-all duration-300`}
    >
      <div className="flex flex-col h-full">

        {/* Toggle */}
        <div className="flex items-center justify-end mb-4">
          <button
            onClick={() => setOpen(!open)}
            className="p-2 rounded hover:bg-slate-100 transition-colors"
          >
            <HiOutlineBars3 size={20} />
          </button>
        </div>

        {/* Search */}
        {open ? (
          <input
            className="w-full mb-4 bg-slate-100 text-slate-800 rounded-full px-4 py-2 outline-none"
            placeholder="Search..."
          />
        ) : (
          <div className="flex justify-center mb-4 text-slate-600">
            <HiOutlineMagnifyingGlass size={20} />
          </div>
        )}

        {/* New Session */}
        <button
          onClick={newSession}
          className="w-full mb-4 bg-slate-900 text-white rounded-xl py-2 flex justify-center gap-2 cursor-pointer hover:bg-slate-800 transition-colors"
        >
          <HiOutlinePlus size={18} />
          {open && "New Session"}
        </button>

        {/* Sessions */}
        <div className="flex-1 overflow-y-auto">
          {open &&
            sessions.map((session) => (
              <div key={session.id} className="relative mb-2">

                <div
                  onClick={() => setActiveSession(session)}
                  className={`border rounded-full px-4 py-2 flex justify-between items-center cursor-pointer transition-colors
                ${activeSession?.id === session.id
                      ? "bg-slate-200 border-slate-300"
                      : "border-slate-200 hover:bg-slate-100"
                    }`}
                >

                  {editingId === session.id ? (
                    <input
                      autoFocus
                      defaultValue={session.name}
                      onBlur={(e) => handleRename(session, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleRename(session, e.target.value);
                        }
                      }}
                      className="bg-transparent outline-none w-full text-slate-800"
                    />
                  ) : (
                    <span className="truncate text-slate-700">
                      {session.name}
                    </span>
                  )}

                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveMenu(session.id);
                    }}
                    className="px-2 text-slate-500 hover:text-slate-800"
                  >
                    ⋮
                  </span>
                </div>

                {/* Dropdown */}
                {activeMenu === session.id && (
                  <div
                    ref={ref}
                    className="absolute right-2 top-full mt-1 w-[140px] bg-white border border-slate-200 rounded-xl shadow-lg z-50"
                  >
                    <Menu
                      label="Rename"
                      onClick={() => {
                        setEditingId(session.id);
                        setActiveMenu(null);
                      }}
                    />

                    <Menu
                      label="Delete"
                      danger
                      onClick={() => handleDelete(session)}
                    />
                  </div>
                )}
              </div>
            ))}
        </div>
      </div>

      {/* Footer */}
      <button
        onClick={() => navigate("/")}
        className="mt-auto border-t border-slate-200 pt-2 p-2 rounded hover:bg-slate-100 flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        {open && "main page"}
      </button>
    </div>
  );
}

const Menu = ({ label, onClick, danger }) => (
  <div
    onClick={onClick}
    className={`px-4 py-2 cursor-pointer transition-colors
      ${danger ? "text-red-500 hover:bg-red-50" : "hover:bg-slate-100"}
    `}
  >
    {label}
  </div>
);