import { useState } from "react";
import { HiOutlineUserCircle } from "react-icons/hi2";
import { useNavigate } from "react-router-dom";
import { useRef, useEffect } from "react";
import {
  HiChevronRight
} from "react-icons/hi2";

export default function Header({ user, logout, setDeskId, admins }) {
  const navigate = useNavigate();
  const [showProfile, setShowProfile] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [openDropdown, setOpenDropdown] = useState(false);

  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpenDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // ✅ Logout
  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="flex justify-between items-center px-6 py-1 border-b border-slate-200 bg-white shadow-sm z-40 sticky top-0">

      {/* TITLE */}
      <div className="text-xl font-bold text-slate-800 flex items-center gap-2 min-w-max">
        <span>Digital Help Desk</span>
      </div>

      <div className="flex gap-2 items-center">
        <div ref={dropdownRef} className="relative w-52">

          {/* BUTTON */}
          <div
            onClick={() => setOpenDropdown((prev) => !prev)}
            className="flex items-center justify-between gap-2 cursor-pointer 
             px-3 py-2 rounded-md bg-white border border-slate-200 
             hover:bg-slate-100 transition text-sm font-medium"
          >
            <span className="truncate">
              {selectedAdmin ? selectedAdmin.name : "Select Desk"}
            </span>

            <div className="flex items-center gap-2">

              {/* ❌ CLEAR BUTTON */}
              {selectedAdmin && (
                <span
                  onClick={(e) => {
                    e.stopPropagation(); // important
                    setDeskId(1);
                    setSelectedAdmin(null);
                  }}
                  className="text-slate-400 hover:text-red-500 text-xs cursor-pointer"
                >
                  ✕
                </span>
              )}

              <HiChevronRight
                size={16}
                className={`transition-transform ${openDropdown ? "rotate-90" : ""}`}
              />
            </div>
          </div>

          {/* DROPDOWN */}
          {openDropdown && (
            <div className="absolute left-0 mt-2 w-full bg-white 
                    border border-slate-200 rounded-lg shadow-lg 
                    z-50 overflow-hidden">

              {admins.length === 0 ? (
                <div className="p-3 text-sm text-slate-500">
                  No admins available
                </div>
              ) : (
                <div className="max-h-48 overflow-y-auto">
                  {admins.map((admin) => (
                    <div
                      key={admin.id}
                      onClick={() => {
                        setDeskId(admin.id);
                        setSelectedAdmin(admin);
                        setOpenDropdown(false);
                      }}
                      className="px-4 py-2 text-sm cursor-pointer 
                         hover:bg-slate-100 transition"
                    >
                      {admin.name}({admin.email})
                    </div>
                  ))}
                </div>
              )}

            </div>
          )}
        </div>
        <div
          onClick={() => navigate("/userPromptSettings")}
          className="cursor-pointer px-3 py-2 rounded hover:bg-gray-100 transition hover:text-gray-900 font-medium"
          title="Configure prompt settings"
        >
          🛠️ Prompt Settings
        </div>
        <div
          onClick={() => navigate("/appointmentUser")}
          className="cursor-pointer px-3 py-2 rounded hover:bg-gray-100 transition hover:text-gray-900 font-medium"
          title="Book an appointment"
        >
          📅 Book Appointment
        </div>
        {/* ================= PROFILE ================= */}
        <div
          className="relative"
          onMouseEnter={() => {
            setShowProfile(true);
            setShowSettings(false);
          }}
          onMouseLeave={() => setShowProfile(false)}
        >
          {/* 🔥 NOT LOGGED IN */}
          {!user ? (
            <button
              onClick={() => navigate("/login")}
              className="p-2 px-3 rounded-lg hover:bg-slate-100 flex cursor-pointer items-center text-slate-700 transition-colors gap-2 font-medium"
            >
              <HiOutlineUserCircle size={20} />
              <span className="text-sm">Sign In</span>
            </button>
          ) : (
            /* 🔥 LOGGED IN IMAGE */
            <img
              src={user?.picture || `https://ui-avatars.com/api/?name=${user.username}`}
              alt="profile"
              className="w-10 h-10 rounded-full cursor-pointer border-2 border-gray-400 hover:border-gray-500 transition-all hover:scale-110 shadow-md"
            />
          )}

          {/* 🔥 DROPDOWN */}
          {showProfile && user && (
            <div className="absolute right-0 top-full pt-3 z-50">
              <div className="w-72 bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">

                {/* HEADER */}
                <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-gray-100 to-gray-100">
                  <img
                    src={user?.picture || `https://ui-avatars.com/api/?name=${user.username}`}
                    alt="profile"
                    className="w-12 h-12 rounded-full border-2 border-gray-400 shadow-md"
                  />
                  <div className="flex flex-col">
                    <span className="text-slate-900 font-semibold text-sm">
                      {user.username}
                    </span>
                    <span className="text-slate-500 text-xs break-all">
                      {user.email}
                    </span>
                  </div>
                </div>

                <div className="border-t border-slate-200" />

                {/* OPTIONS */}
                <div className="p-4 space-y-3 text-sm">

                  <div className="flex justify-between text-slate-600">
                    <span className="font-medium">Daily Limit</span>
                    <span className="text-success-600 font-bold">10</span>
                  </div>

                  <div
                    onClick={() => navigate("/profile")}
                    className="cursor-pointer px-3 py-2 rounded-lg hover:bg-gray-100 transition text-slate-700 hover:text-gray-900 font-medium"
                  >
                    👤 View Profile
                  </div>

                  <button
                    onClick={handleLogout}
                    className="w-full mt-2 py-2 cursor-pointer rounded-lg bg-error-50 hover:bg-error-100 text-error-600 hover:text-error-700 transition font-medium"
                  >
                    🚪 Logout
                  </button>

                </div>
              </div>
            </div>
          )}
        </div>

        {/* ================= SETTINGS ================= */}
        <div
          className="relative"
          onMouseEnter={() => {
            setShowSettings(true);
            setShowProfile(false);
          }}
          onMouseLeave={() => setShowSettings(false)}
        >
          <button className="p-2.5 rounded-lg bg-slate-100 text-slate-800 hover:bg-slate-200 transition-all hover:scale-110 active:scale-95" title="Settings">
            ⚙️
          </button>

          {/* {showSettings && (
            <div className="absolute right-0 top-full pt-1 z-50">
              <div className="bg-white p-3 rounded-lg space-y-2 min-w-[220px] text-slate-700 shadow-lg border border-slate-200 animate-in fade-in slide-in-from-top-2 duration-200">

                <div
                  onClick={() => navigate("/userPromptSettings")}
                  className="cursor-pointer px-3 py-2 rounded hover:bg-gray-100 transition hover:text-gray-900 font-medium"
                  title="Configure prompt settings"
                >
                  🛠️ Prompt Settings
                </div>
                <div
                  onClick={() => navigate("/appointmentUser")}
                  className="cursor-pointer px-3 py-2 rounded hover:bg-gray-100 transition hover:text-gray-900 font-medium"
                  title="Book an appointment"
                >
                  📅 Book Appointment
                </div>

              </div>
            </div>
          )} */}
        </div>
      </div>
    </div>
  );
}