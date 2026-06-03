import React, { useEffect, useState } from "react";
import APL from "../../apiAdmin";
import toast from "react-hot-toast";
import { useLocation } from "react-router-dom";

const daysList = [
  "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"
];

const formatToAMPM = (time24) => {
  if (!time24) return "";
  const [hour, minute] = time24.split(":");
  let h = parseInt(hour, 10);
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${minute} ${ampm}`;
};
const cleanTime = (time) => {
  if (!time) return "";

  // Handle all cases safely
  if (time.includes("T")) {
    return time.split("T")[1].slice(0, 5); // ISO → HH:MM
  }

  return time.slice(0, 5); // already HH:MM:SS or HH:MM
};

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

export default function AppointmentAdmin() {


  const location = useLocation();

  const admin_id = location.state.admin_id;

  const [appointments, setAppointments] = useState([]);
  const [slots, setSlots] = useState([]);
  const [viewDate, setViewDate] = useState("");

  // ================= AVAILABILITY =================
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [repeatType, setRepeatType] = useState("daily");
  const [selectedDays, setSelectedDays] = useState([]);

  const [deleteDay, setDeleteDay] = useState("");
  const [deleteDate, setDeleteDate] = useState("");
  // ================= RESCHEDULE =================
  const [activeRescheduleId, setActiveRescheduleId] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("");

  const [slotDuration, setSlotDuration] = useState(30);
  const [isCustom, setIsCustom] = useState(false);
  const [customDuration, setCustomDuration] = useState("");

  // ================= FETCH =================
  const fetchAppointments = async () => {
    try {
      const res = await APL.get("/appointments/admin/appointments");
      setAppointments(res.data || []);
    } catch {
      toast.error("Failed to load appointments");
    }
  };

  const fetchSlots = async (date) => {
    try {
      if (!date) return;

      const res = await APL.get("/appointments/slots", {
        params: { date, admin_id }
      });

      setSlots(res.data?.slots || []);
    } catch (err) {
      setSlots([]);
      toast.error("Failed to load slots");
    }
  };
  const deleteAvailability = async () => {
    if (!deleteDay && !deleteDate) {
      return toast.error("Select day or date");
    }

    // ❌ prevent wrong mix
    if (deleteDay && deleteDate) {
      return toast.error("Select either day OR date, not both");
    }

    try {
      await APL.delete("/appointments/admin/availability", {
        params: {
          ...(deleteDay && { day: deleteDay }),
          ...(deleteDate && { date: deleteDate }),
          confirm: true // ✅ always send confirm
        }
      });

      toast.success("Availability deleted");

    } catch (err) {
      const msg = err.response?.data?.detail;
      // console.log(msg);
      toast.error(msg);
    }
  };
  // ================= CONFIRM =================
  const isSlotAlreadyConfirmed = (a) => {
    return appointments.some(
      (x) =>
        x.id !== a.id &&
        x.status === "CONFIRMED" &&
        x.appointment_date === a.appointment_date &&
        x.appointment_time === a.appointment_time
    );
  };

  const confirmAppointment = async (id) => {
    try {
      await APL.put(`/appointments/admin/${id}/confirm`);
      toast.success("Confirmed");
      fetchAppointments();
    } catch {
      toast.error("Failed");
    }
  };
  // ================= RESCHEDULE =================
  const handleReschedule = async (id) => {
    if (!rescheduleDate || !rescheduleTime) {
      return toast.error("Select date & time");
    }

    try {

      await APL.put(`/appointments/admin/${id}/reschedule`, {
        appointment_date: rescheduleDate,
        appointment_time: cleanTime(rescheduleTime)
      });

      toast.success("Rescheduled");
      setActiveRescheduleId(null);
      fetchAppointments();
    } catch (err) {
      console.log(cleanTime(rescheduleTime))
      console.log(err, id)
      toast.error("Failed to reschedule");
    }
  };

  // ================= AVAILABILITY =================
  const toggleDay = (day) => {
    setSelectedDays((prev) =>
      prev.includes(day)
        ? prev.filter((d) => d !== day)
        : [...prev, day]
    );
  };

  const isEndTimeValid = (start, end) => {
    return end > start; // simple string compare works for HH:MM
  };

  const setAvailability = async () => {
    const duration = isCustom ? Number(customDuration) : slotDuration;
    if (!duration || duration <= 0) {
      return toast.error("Enter valid slot duration");
    }
    if (!startTime || !endTime || !slotDuration) {
      return toast.error("Fill all fields");
    }

    if (!isEndTimeValid(startTime, endTime)) {
      return toast.error("End time must be greater than start time");
    }


    const totalMinutes =
      (new Date(`1970-01-01T${endTime}`) - new Date(`1970-01-01T${startTime}`)) / 60000;

    if (totalMinutes % duration !== 0) {
      return toast.error("Slot duration must divide time range exactly");
    }
    try {

      await APL.post("/appointments/admin/availability", null, {
        params: {
          start_time: startTime,
          end_time: endTime,
          slot_duration: duration,
          repeat_type: repeatType,
          ...(repeatType === "custom" &&
            selectedDays.reduce((acc, day) => {
              acc["days"] = acc["days"] ? [...acc["days"], day] : [day];
              return acc;
            }, {}))
        },
        paramsSerializer: (params) => {
          const searchParams = new URLSearchParams();

          Object.keys(params).forEach((key) => {
            const value = params[key];

            if (Array.isArray(value)) {
              value.forEach((v) => searchParams.append(key, v)); // ✅ NO [] here
            } else if (value !== undefined) {
              searchParams.append(key, value);
            }
          });

          return searchParams.toString();
        }
      });

      toast.success("Availability set");
    } catch (err) {
      const msg = err.response?.data?.detail;
      console.log(msg)
      if (msg?.includes("overlap")) {
        toast.error("Time overlaps with existing availability");
      } else {
        toast.error("Failed");
      }
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  // ================= CANCEL =================
  const cancel = async (id) => {
    try {
      await API.put(`/appointments/admin/${id}/cancel`);
      toast.success("Cancelled");
      fetchAppointments();
    } catch (err) {
      toast.error(err.response.data.detail || "Cancel failed");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">

        {/* ================= AVAILABILITY ================= */}
        <div className="bg-white border border-slate-200 p-5 rounded-xl space-y-4 shadow-sm">

          <h2 className="text-sm font-semibold text-slate-700">
            Set Availability
          </h2>

          <div className="flex flex-wrap gap-3 items-center">
            <h2 className="text-sm font-semibold text-slate-700">
              Start Time:
            </h2>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="border border-slate-200 bg-slate-50 px-3 py-2 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
            />
            <h2 className="text-sm font-semibold text-slate-700">
              End Time:
            </h2>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="border border-slate-200 bg-slate-50 px-3 py-2 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
            />

            <div className="flex items-center gap-2">

              <select
                value={isCustom ? "custom" : slotDuration}
                onChange={(e) => {
                  if (e.target.value === "custom") {
                    setIsCustom(true);
                    setCustomDuration("");
                  } else {
                    setIsCustom(false);
                    setSlotDuration(Number(e.target.value));
                  }
                }}
                className="border border-slate-200 bg-slate-50 px-3 py-2 rounded-md text-sm"
              >
                <option value={15}>15 min</option>
                <option value={30}>30 min</option>
                <option value={60}>60 min</option>
                <option value="custom">Custom</option>
              </select>

              {isCustom && (
                <input
                  type="number"
                  value={customDuration}
                  min="5"
                  step="5"
                  placeholder="Min"
                  onChange={(e) => setCustomDuration(e.target.value)}
                  className="border border-slate-200 bg-slate-50 px-3 py-2 rounded-md text-sm w-24"
                />
              )}

            </div>

            <select
              value={repeatType}
              onChange={(e) => setRepeatType(e.target.value)}
              className="border border-slate-200 bg-slate-50 px-3 py-2 rounded-md text-sm"
            >
              <option value="daily">Daily</option>
              <option value="weekdays">Weekdays</option>
              <option value="custom">Custom</option>
            </select>

            <button
              onClick={setAvailability}
              className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-md text-sm transition"
            >
              Save
            </button>
          </div>

          {/* DAYS */}
          {repeatType === "custom" && (
            <div className="flex flex-wrap gap-2">
              {daysList.map((d) => (
                <button
                  key={d}
                  onClick={() => toggleDay(d)}
                  className={`px-3 py-1 text-xs rounded-full border transition ${selectedDays.includes(d)
                    ? "bg-slate-800 text-white border-slate-800"
                    : "bg-slate-100 border-slate-300 text-slate-700"
                    }`}
                >
                  {d.slice(0, 3)}
                </button>
              ))}
            </div>
          )}

        </div>

        {/* ================= VIEW SLOTS ================= */}
        <div className="bg-white border  border-slate-200 p-5 grid grid-cols-2 rounded-xl space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-700">
              View Slots
            </h2>

            <input
              type="date"
              value={viewDate}
              onChange={(e) => {
                setViewDate(e.target.value);
                fetchSlots(e.target.value);
              }}
              className="border border-slate-200 bg-slate-50 px-3 py-2 rounded-md text-sm"
            />

            <div className="flex flex-wrap gap-2 mt-2">
              {slots.length === 0 ? (
                <p className="text-xs text-slate-400">No slots available</p>
              ) : (
                slots.map((s, i) => (
                  <div
                    key={i}
                    className={`px-3 py-1 text-xs rounded-full border ${s.available
                      ? "bg-green-50 text-green-700 border-green-200"
                      : "bg-red-50 text-red-600 border-red-200"
                      }`}
                  >
                    {s.time}
                  </div>
                ))
              )}
            </div>

          </div>
          <div>
            <h2 className="text-sm font-semibold text-red-600">
              Delete Availability
            </h2>

            <div className="flex flex-wrap gap-3 items-center">

              <select
                value={deleteDay}
                onChange={(e) => setDeleteDay(e.target.value)}
                className="border border-slate-200 bg-slate-50 px-3 py-2 rounded-md text-sm"
              >
                <option value="">Select Day</option>
                {daysList.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>

              <input
                type="date"
                value={deleteDate}
                onChange={(e) => setDeleteDate(e.target.value)}
                className="border border-slate-200 bg-slate-50 px-3 py-2 rounded-md text-sm"
              />

              <button
                onClick={deleteAvailability}
                className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-md text-sm"
              >
                Delete
              </button>

            </div>
          </div>
        </div>


        {/* ================= APPOINTMENTS ================= */}
        <div className="columns-1 md:columns-2 gap-4 space-y-4">
          {appointments.map((a) => {
            const isConflict = isSlotAlreadyConfirmed(a);

            return (
              <div
                key={a.id}
                className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm break-inside-avoid"
              >

                <div className="flex justify-between items-center">
                  <div className="text-xs text-slate-600">
                    <p className="text-slate-400">#{a.id}</p>
                    <p>{a.appointment_date}</p>
                    <p>{formatToAMPM(a.appointment_time)}</p>
                  </div>

                  <StatusBadge status={a.status} />
                </div>

                <div className="flex justify-end gap-2 mt-3">

                  {a.status !== "CANCELLED" && (
                    <button
                      onClick={() => cancel(a.id)}
                      className="bg-red-100 text-red-700 px-2 py-0.5 text-[11px] rounded-md"
                    >
                      Cancel
                    </button>
                  )}

                  {a.status === "PENDING" && (
                    <button
                      disabled={isConflict}
                      onClick={() => confirmAppointment(a.id)}
                      className={`px-3 py-1 text-xs rounded-md ${isConflict
                        ? "bg-slate-100 text-slate-400"
                        : "bg-green-100 text-green-700"
                        }`}
                    >
                      Confirm
                    </button>
                  )}
                  {a.status !== "CANCELLED" && (
                    <button
                      onClick={() => {
                        setActiveRescheduleId(a.id);
                        fetchSlots(a.appointment_date);
                      }}
                      className="bg-blue-100 text-blue-700 px-3 py-1 text-xs rounded-md"
                    >
                      Reschedule
                    </button>
                  )}
                </div>

              </div>
            );
          })}
        </div>

      </div>
    </div>
  );
}