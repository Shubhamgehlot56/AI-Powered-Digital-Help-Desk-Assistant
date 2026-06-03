import { useNavigate } from "react-router-dom";
import useAuthStore from "../store/authStore";

export default function ProfilePage() {
  const navigate = useNavigate();

  const { user } = useAuthStore();

  if (!user) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-white text-slate-900 gap-4">
        <p>No user found</p>
        <button
          onClick={() => navigate("/login")}
          className="px-4 py-2 bg-gray-700 hover:bg-gray-800 text-white rounded-lg transition"
        >
          Go to Login
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 p-6">

      <button
        onClick={() => navigate(-1)}
        className="mb-6 px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg transition text-slate-900 cursor-pointer"
      >
        ← Back
      </button>

      <div className="max-w-xl mx-auto bg-slate-50 rounded-2xl shadow-lg p-6 border border-slate-200">

        <div className="flex items-center gap-5">
          <img
            src={
              user.picture ||
              `https://ui-avatars.com/api/?name=${user.username}`
            }
            alt="profile"
            className="w-20 h-20 rounded-full border-2 border-slate-300 shadow-md"
          />

          <div>
            <h2 className="text-xl font-semibold text-slate-900">{user.username}</h2>

            <span
              className={`text-xs px-3 py-1 rounded-full ${user.is_admin
                ? "bg-error-100 text-error-700"
                : "bg-success-100 text-success-700"
                }`}
            >
              {user.is_admin ? "Admin" : "User"}
            </span>
          </div>
        </div>

        <div className="border-t border-slate-200 my-6"></div>

        <div className="space-y-4 text-sm">
          <div>
            <p className="text-slate-600">User ID</p>
            <p className="font-medium text-slate-900">{user.id}</p>
          </div>

          <div>
            <p className="text-slate-600">Username</p>
            <p className="font-medium text-slate-900">{user.username}</p>
          </div>

          <div>
            <p className="text-slate-600">Auth Provider</p>
            <span className="inline-block px-3 py-1 bg-gray-200 text-gray-900 rounded-full text-xs">
              {user.auth_provider}
            </span>
          </div>

          {user.google_id && (
            <div>
              <p className="text-slate-600">Google ID</p>
              <p className="font-medium break-all text-slate-900">{user.google_id}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}