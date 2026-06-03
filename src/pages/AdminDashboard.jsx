import { useState, useEffect } from "react";
import AdminSidebar from "../components/AdminComponents/AdminSidebar";
import AdminHeader from "../components/AdminComponents/AdminHeader";
import AdminMain from "../components/AdminComponents/AdminMain";
import APL from "../apiAdmin";
import useAuthStore1 from "../store/adminauthstore";

export default function AdminDashboard() {

  const { admin } = useAuthStore1();
  const logout = useAuthStore1((s) => s.logout);

  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);



  /* LOAD SESSIONS FROM BACKEND */
  useEffect(() => {
    const loadSessions = async () => {
      try {
        const res = await APL.get("/session/");
        // console.log(res.data)
        setSessions(res.data);

      } catch (err) {
        console.error(err);
      }
    };

    loadSessions();
  }, []);

  /* CREATE SESSION */
  const newSession = async () => {
    try {
      const res = await APL.post("/session/", {
        name: "New Session"
      });

      const session = res.data;

      setSessions(prev => [...prev, session]);
      setActiveSession(session);

    } catch (err) {
      console.error(err);
    }
  };

  /* RENAME SESSION */
  const renameSession = async (id, name) => {

    try {

      await APL.put(`/session/${id}/rename`, {
        name
      });

      setSessions(prev =>
        prev.map(s =>
          s.id === id ? { ...s, name } : s
        )
      );

    } catch (err) {
      console.error(err);
    }
  };

  /* DELETE SESSION */
  const deleteSession = async (id) => {

    try {

      await APL.delete(`/session/${id}`);

      setSessions(prev => {

        const updated = prev.filter(s => s.id !== id);

        if (activeSession?.id === id) {
          setActiveSession(updated[0] || null);
        }

        return updated;
      });

    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="h-screen flex overflow-hidden bg-slate-50">

      <AdminSidebar
        sessions={sessions}
        newSession={newSession}
        renameSession={renameSession}
        deleteSession={deleteSession}
        activeSession={activeSession}
        setActiveSession={setActiveSession}
      />

      <div className="flex-1 flex flex-col">

        <AdminHeader admin={admin} logout={logout} />

        <AdminMain
          activeSession={activeSession}
        />

      </div>

    </div>
  );
}