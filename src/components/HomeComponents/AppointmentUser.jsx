import React, { useRef, useEffect, useState } from "react";
import API from "../../api";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import {
  HiChevronRight
} from "react-icons/hi2";

const StatusBadge = ({ status }) => {
  const styles = {
    PENDING: "bg-yellow-100 text-yellow-700",
    CONFIRMED: "bg-green-100 text-green-700",
    CANCELLED: "bg-red-100 text-red-700"
  };
  return (
    <span className={`px-2 py-1 text-xs rounded-full ${styles[status]}`}>
      {status}
    </span>
  );
};

// ================= TIME HELPERS =================

// Always send to backend in 24hr format
const cleanTime = (t) => {
  if (!t) return "";

  let time = t.trim();

  if (time.length > 5) time = time.slice(0, 5);

  const [h, m] = time.split(":");
  if (!h || !m) return "";

  return `${h.padStart(2, "0")}:${m.padStart(2, "0")}`;
};

// Convert 24hr → AM/PM (for UI only)
const formatToAMPM = (time24) => {
  if (!time24) return "";

  const [hour, minute] = time24.split(":");
  let h = parseInt(hour, 10);

  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;

  return `${h}:${minute} ${ampm}`;
};

// Convert AM/PM → 24hr (if backend sends mixed format)
const convertTo24Hour = (time12h) => {
  if (!time12h.includes("AM") && !time12h.includes("PM")) return time12h;

  const [time, modifier] = time12h.split(" ");
  let [hours, minutes] = time.split(":");

  if (hours === "12") {
    hours = modifier === "AM" ? "00" : "12";
  } else if (modifier === "PM") {
    hours = String(parseInt(hours, 10) + 12);
  }

  return `${hours.padStart(2, "0")}:${minutes}`;
};

export default function AppointmentUser() {
  const [appointments, setAppointments] = useState([]);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [slots, setSlots] = useState([]);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [openDropdown, setOpenDropdown] = useState(false);
  const [deskId, setDeskId] = useState(null);
  const [admins, setAdmins] = useState([]);

  const dropdownRef = useRef(null);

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

  const today = new Date().toISOString().split("T")[0];

  // ================= FETCH APPOINTMENTS =================
  const fetchAppointments = async () => {
    try {
      const res = await API.get("/appointments/my");
      setAppointments(Array.isArray(res.data) ? res.data : []);
    } catch {
      toast.error("Failed to load appointments");
      setAppointments([]);
    }
  };

  // ================= FETCH SLOTS =================
  const fetchSlots = async (d) => {
    if (!deskId) {
      toast.error("Please select desk/admin first");
      return;
    }// make sure admin is selected

    try {
      const res = await API.get("/appointments/slots", {
        params: {
          date: d,
          admin_id: deskId
        }
      });
      // console.log(res.data)
      let slotsData = res.data?.slots || [];

      // ✅ filter only available slots (from API response)
      slotsData = slotsData.filter((s) => s.available);

      if (Array.isArray(slotsData) && slotsData.length > 0) {
        const cleanedSlots = slotsData.map((s) => ({
          ...s,
          time: cleanTime(convertTo24Hour(s.time))
        }));

        setSlots(cleanedSlots);
      } else {
        setSlots([]);
        toast.error(res.data?.message || "No slots available");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to load slots");
      setSlots([]);
    }
  };

  // ================= BOOK =================
  const book = async () => {
    if (!date || !time) {
      return toast.error("Select date & time");
    }

    const finalTime = cleanTime(time);

    if (!finalTime) {
      return toast.error("Invalid time format");
    }

    try {
      setLoading(true);

      const payload = {
        admin_id: deskId,
        appointment_date: date,
        appointment_time: finalTime,
        reason: reason?.trim() || "General"
      };
      //  console.log(payload)
      const res = await API.post("/appointments/", payload);

      toast.success(res?.data?.message || "Appointment booked");

      setDate("");
      setTime("");
      setReason("");
      setSlots([]);

      fetchAppointments();
    } catch (e) {
      const msg =
        e?.response?.data?.detail ||
        e?.response?.data?.message ||
        "Booking failed";

      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  // ================= CANCEL =================
  const cancel = async (id) => {
    try {
      await API.put(`/appointments/${id}/cancel`);
      toast.success("Cancelled");
      fetchAppointments();
    } catch (err) {
      toast.error(err.response.data.detail || "Cancel failed");
    }
  };

  // ================= RESCHEDULE =================
  const reschedule = async (id) => {
    if (!date || !time) return toast.error("Select new slot");

    const finalTime = cleanTime(time);

    if (!finalTime) {
      return toast.error("Invalid time format");
    }

    try {
      await API.put(`/appointments/${id}/reschedule`, {
        appointment_date: date,
        appointment_time: finalTime
      });

      toast.success("Rescheduled");
      fetchAppointments();
    } catch {
      toast.error("Reschedule failed");
    }
  };

  // ================= INIT =================
  useEffect(() => {
    fetchAppointments();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* 🔙 Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="mb-4 text-sm text-slate-700 cursor-pointer hover:text-slate-900 transition-colors"
        >
          ← Back
        </button>

        <h1 className="text-3xl font-semibold text-slate-800">
          Appointments
        </h1>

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

        <p className="text-slate-400">Select Desk for make appointment. by default request goes to desk 1</p>

        {/* ================= BOOK ================= */}
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm">

          <div className="flex items-stretch border border-slate-200 rounded-xl overflow-hidden">

            {/* DATE */}
            <input
              type="date"
              min={today}
              value={date}
              onChange={(e) => {
                const selectedDate = e.target.value;
                setDate(selectedDate);
                setTime("");
                fetchSlots(selectedDate);
              }}
              className="w-36 px-3 py-2 bg-slate-50 text-sm outline-none border-r border-slate-200"
            />

            {/* SLOT */}
            <select
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-40 px-3 py-2 bg-slate-50 text-sm outline-none border-r border-slate-200"
            >
              <option value="">
                {slots.length === 0 ? "No Slots" : "Select Slot"}
              </option>

              {slots
                .filter((s) => s.available)
                .map((s, i) => (
                  <option key={i} value={s.time}>
                    {formatToAMPM(s.time)}
                  </option>
                ))}
            </select>

            {/* REASON (flex + multiline) */}
            <textarea
              placeholder="Write reason... (optional)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={1}
              className="flex-1 px-3 py-2 bg-slate-50 text-sm outline-none resize-none"
            />
          </div>

          {/* BUTTON */}
          <button
            onClick={book}
            disabled={loading || slots.length === 0}
            className="mt-4 w-25 bg-slate-900 text-white py-2 rounded-lg text-sm disabled:opacity-50 hover:bg-slate-800 transition"
          >
            {loading ? "Booking..." : "Book"}
          </button>
        </div>

        {/* ================= LIST ================= */}
        <div className="columns-1 md:columns-2 gap-4 space-y-4">
          {appointments.length > 0 ? (
            appointments.map((a) => (
              <div
                key={a.id}
                className="bg-white border border-slate-200 p-3 rounded-xl shadow-sm hover:shadow-md transition break-inside-avoid"
              >

                {/* TOP */}
                <div className="flex items-center justify-between gap-2">

                  {/* LEFT */}
                  <div className="text-xs leading-tight">
                    <p className="text-slate-400">#{a.id}</p>
                    <p className="text-slate-700">{a.appointment_date}</p>
                    <p className="text-slate-700">
                      {formatToAMPM(a.appointment_time)}
                    </p>
                  </div>

                  {/* CENTER */}
                  <div className="flex-1 text-center px-2">
                    <p className="text-[10px] text-slate-400">Reason</p>
                    <p className="text-sm font-medium text-slate-800 truncate">
                      {a.reason || "General"}
                    </p>
                  </div>

                  {/* RIGHT */}
                  <StatusBadge status={a.status} />

                </div>

                {/* ACTIONS */}
                <div className="flex justify-end gap-2 mt-2">

                  {/* CANCEL */}
                  {a.status !== "CANCELLED" && (
                    <button
                      onClick={() => cancel(a.id)}
                      className="bg-red-100 text-red-700 px-2 py-0.5 text-[11px] rounded-md"
                    >
                      Cancel
                    </button>
                  )}

                  {/* RESCHEDULE */}
                  {a.status === "PENDING" && (
                    <button
                      onClick={() => reschedule(a.id)}
                      className="bg-blue-100 text-blue-700 px-2 py-0.5 text-[11px] rounded-md"
                    >
                      Reschedule
                    </button>
                  )}

                </div>

              </div>
            ))
          ) : (
            <p className="text-slate-500 text-sm">No appointments found</p>
          )}
        </div>

      </div>
    </div>
  );
}