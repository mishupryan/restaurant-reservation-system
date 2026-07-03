import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios.js";
import { TIME_SLOTS, todayISO } from "../constants.js";

export default function NewReservation() {
  const navigate = useNavigate();
  const [date, setDate] = useState(todayISO());
  const [guests, setGuests] = useState(2);
  const [availability, setAvailability] = useState(null);
  const [slot, setSlot] = useState("");
  const [tableId, setTableId] = useState(""); // empty = let the system auto-assign best-fit table
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingAvailability, setLoadingAvailability] = useState(false);

  const loadAvailability = async () => {
    setLoadingAvailability(true);
    setError("");
    try {
      const res = await api.get("/reservations/availability", { params: { date } });
      setAvailability(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load availability");
    } finally {
      setLoadingAvailability(false);
    }
  };

  useEffect(() => {
    loadAvailability();
    setSlot("");
    setTableId("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const tablesForSlot = slot && availability ? availability[slot] : [];
  const eligibleTables = tablesForSlot.filter((t) => t.capacity >= Number(guests));
  const anyAvailable = eligibleTables.some((t) => t.isAvailable);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const res = await api.post("/reservations", {
        date,
        slot,
        guests: Number(guests),
        ...(tableId ? { tableId } : {}),
      });
      setSuccess(`Booked! Table ${res.data.data.table.label} is reserved for you.`);
      setTimeout(() => navigate("/"), 1200);
    } catch (err) {
      setError(err.response?.data?.message || "Booking failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 640, paddingTop: "2.5rem", paddingBottom: "3rem" }}>
      <h2>New reservation</h2>
      <form className="grid-form card" onSubmit={submit}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.9rem" }}>
          <div>
            <label>Date</label>
            <input type="date" min={todayISO()} required value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <label>Guests</label>
            <input
              type="number"
              min={1}
              max={20}
              required
              value={guests}
              onChange={(e) => {
                setGuests(e.target.value);
                setTableId("");
              }}
            />
          </div>
        </div>

        <div>
          <label>Time slot</label>
          {loadingAvailability && <p className="muted">Checking availability...</p>}
          {!loadingAvailability && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.5rem" }}>
              {TIME_SLOTS.map((s) => {
                const slotTables = (availability?.[s] || []).filter((t) => t.capacity >= Number(guests));
                const hasAvailable = slotTables.some((t) => t.isAvailable);
                const isSelected = slot === s;
                return (
                  <button
                    type="button"
                    key={s}
                    disabled={!hasAvailable}
                    onClick={() => {
                      setSlot(s);
                      setTableId("");
                    }}
                    className={isSelected ? "btn-primary btn-small" : "btn-outline btn-small"}
                    style={!hasAvailable ? { opacity: 0.35, cursor: "not-allowed" } : {}}
                    title={hasAvailable ? "Available" : "No suitable table free for this slot"}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {slot && (
          <div>
            <label>Table (optional — leave on Auto to get the best-fit table automatically)</label>
            <select value={tableId} onChange={(e) => setTableId(e.target.value)}>
              <option value="">Auto-assign best-fit table</option>
              {eligibleTables.map((t) => (
                <option key={t._id} value={t._id} disabled={!t.isAvailable}>
                  {t.label} · seats {t.capacity} {!t.isAvailable ? "(booked)" : ""}
                </option>
              ))}
            </select>
            {!anyAvailable && (
              <p className="error-text">No table large enough for {guests} guests is free in this slot.</p>
            )}
          </div>
        )}

        {error && <p className="error-text">{error}</p>}
        {success && <p style={{ color: "var(--accent)", fontWeight: 600 }}>{success}</p>}

        <button className="btn-primary" disabled={busy || !slot || !anyAvailable}>
          {busy ? "Booking..." : "Confirm reservation"}
        </button>
      </form>
    </div>
  );
}
