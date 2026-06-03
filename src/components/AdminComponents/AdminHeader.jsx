import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function AdminHeader({ admin, logout }) {
  const navigate = useNavigate();

  const [showProfile, setShowProfile] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/adminLogin");
  };

  return (
    <div className="flex justify-between items-center px-6 py-2 border-b border-slate-200 bg-white sticky top-0 z-40">

      {/* TITLE */}
      <div className="text-lg font-semibold text-slate-900">
        Admin Panel
      </div>
      <div
        onClick={() => navigate("/QaDashboard")}
        className="cursor-pointer  py-2 rounded hover:bg-slate-100 transition"
      >
        📩 Q/A Requests
      </div>

      <div
        onClick={() => navigate("/Knowledgebase")}
        className="cursor-pointer  py-2 rounded hover:bg-slate-100 transition"
      >
        📚 Knowledgebase
      </div>

      <div
        onClick={() => navigate("/appointmentAdmin",{state:{admin_id:admin.id}})}
        className="cursor-pointer  py-2 rounded hover:bg-slate-100 transition"
      >
        📅 Appointments
      </div>
      <div className="flex gap-2 items-center">

        {/* PROFILE */}
        <div
          className="relative"
          onMouseEnter={() => {
            setShowProfile(true);
            setShowSettings(false);
          }}
          onMouseLeave={() => setShowProfile(false)}
        >
          <img
            src={admin?.picture || "https://ui-avatars.com/api/?name=Admin"}
            alt="profile"
            className="w-10 h-10 rounded-full cursor-pointer border border-slate-300 hover:border-slate-400 transition-all"
          />

          {/* PROFILE DROPDOWN */}
          {showProfile && admin && (
            <div className="absolute right-0 top-full pt-2 z-50">
              <div className="w-72 bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">

                {/* admin INFO */}
                <div className="flex items-center gap-3 p-4 bg-slate-100">
                  <img
                    src={admin?.picture || "https://ui-avatars.com/api/?name=Admin"}
                    alt="profile"
                    className="w-12 h-12 rounded-full border border-slate-300"
                  />
                  <div className="flex flex-col">
                    <span className="text-slate-900 font-medium text-sm">
                      {admin?.name}
                    </span>
                    <span className="text-slate-500 text-xs break-all">
                      {admin?.email}
                    </span>
                  </div>
                </div>

                <div className="border-t border-slate-200" />

                {/* OPTIONS */}
                <div className="p-3 space-y-2 text-sm">

                  <div
                    onClick={() => navigate("/profileAdmin")}
                    className="cursor-pointer px-3 py-2 rounded-lg hover:bg-slate-100 transition text-slate-700"
                  >
                    👤 View Profile
                  </div>

                  <button
                    onClick={handleLogout}
                    className="w-full mt-2 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition font-medium"
                  >
                    🚪 Logout
                  </button>

                </div>
              </div>
            </div>
          )}
        </div>

        {/* SETTINGS */}
        <div
          className="relative"
          onMouseEnter={() => {
            setShowSettings(true);
            setShowProfile(false);
          }}
          onMouseLeave={() => setShowSettings(false)}
        >
          <button className="p-2.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition">
            ⚙️
          </button>

          {/* {showSettings && (
            <div className="absolute right-0 top-full pt-2 z-50">
              <div className="bg-white p-2 rounded-lg space-y-1 min-w-[180px] text-slate-700 shadow-lg border border-slate-200">

                <div
                  onClick={() => navigate("/QaDashboard")}
                  className="cursor-pointer px-3 py-2 rounded hover:bg-slate-100 transition"
                >
                  📩 Q/A Requests
                </div>

                <div
                  onClick={() => navigate("/Knowledgebase")}
                  className="cursor-pointer px-3 py-2 rounded hover:bg-slate-100 transition"
                >
                  📚 Knowledgebase
                </div>

                <div
                  onClick={() => navigate("/appointmentAdmin")}
                  className="cursor-pointer px-3 py-2 rounded hover:bg-slate-100 transition"
                >
                  📅 Appointments
                </div>

              </div>
            </div>
          )} */}
        </div>

      </div>
    </div>
  );
}