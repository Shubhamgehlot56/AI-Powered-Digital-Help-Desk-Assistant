import { Navigate } from "react-router-dom";
import useAuthStore from "../store/authStore";
import useAuthStore1 from "../store/adminauthstore";

export default function RoleRoute({ children, role }) {
  const { user, loading } = useAuthStore();
  const { admin, loading1 } = useAuthStore1();
  if (loading) return <p>Loading...</p>;
  if (loading1) return <p>Loading...</p>;

  if (!user && role === "user") {
    return <Navigate to="/Login" />;
  }
   if (!admin && role === "admin") {
    return <Navigate to="/adminLogin" />;
  }

  return children;
}