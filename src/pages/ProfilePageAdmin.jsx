import { useNavigate } from "react-router-dom";
import useAuthStore1 from "../store/adminauthstore";

export default function ProfilePageAdmin() {
  const navigate = useNavigate();

  const { admin } = useAuthStore1();

  if (!admin) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-white text-slate-900 gap-4">
        <p>No admin found</p>
        <button
          onClick={() => navigate("/adminLogin")}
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
              admin.picture ||
              `https://ui-avatars.com/api/?name=${admin.name}`
            }
            alt="profile"
            className="w-20 h-20 rounded-full border-2 border-slate-300 shadow-md"
          />

          <div>
            <h2 className="text-xl font-semibold text-slate-900">{admin.email}</h2>

            <span
              className="text-xs px-3 py-1 rounded-full bg-error-100 text-error-700"
            >
              Admin
            </span>
          </div>
        </div>

        <div className="border-t border-slate-200 my-6"></div>

        <div className="space-y-4 text-sm">
          <div>
            <p className="text-slate-600">admin ID</p>
            <p className="font-medium text-slate-900">{admin.id}</p>
          </div>

          <div>
            <p className="text-slate-600">Name</p>
            <span className="font-medium text-slate-900">
              {admin.name}
            </span>
          </div>
          <div>
            <p className="text-slate-600">Registered Date</p>
            <span className="font-medium text-slate-900">
              {admin.created_at}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}