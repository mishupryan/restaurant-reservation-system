import { useEffect, useState } from "react";
import api from "../api/axios.js";

export default function AdminReservations() {
  const [date, setDate] = useState("");
  const [status, setStatus] = useState("");
  const [reservations, setReservations] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (date) params.date = date;
      if (status) params.status = status;
      const res = await api.get("/admin/reservations", { params });
      setReservations(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load reservations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, status]);

  const cancel = async (id) => {
    if (!confirm("Cancel this reservation?")) return;
    try {
      await api.delete(`/admin/reservations/${id}`);
      load();
    } catch (err) {
      alert(err.response?.data?.message || "Could not cancel");
    }
  };

  return (
    <div className="container" style={{ paddingTop: "2.5rem", paddingBottom: "3rem" }}>
      <h2>All reservations</h2>

      <div className="card" style={{ display: "flex", gap: "1rem", marginBottom: "1rem", flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 160 }}>
          <label>Filter by date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div style={{ flex: 1, minWidth: 160 }}>
          <label>Filter by status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {loading && <p className="muted">Loading...</p>}
      {error && <p className="error-text">{error}</p>}

      {!loading && reservations.length === 0 && (
        <div className="card">
          <p className="muted">No reservations match these filters.</p>
        </div>
      )}

      {!loading && reservations.length > 0 && (
        <div className="card">
          {reservations.map((r) => (
            <div className="reservation-row" key={r._id}>
              <div>
                <strong>{r.date}</strong>
                <div className="muted">{r.slot}</div>
              </div>
              <div>{r.user?.name}</div>
              <div>
                {r.guests} guests · Table {r.table?.label}
              </div>
              <div>
                <span className={`badge badge-${r.status}`}>{r.status}</span>
              </div>
              <div>
                {r.status === "confirmed" && (
                  <button className="btn-danger btn-small" onClick={() => cancel(r._id)}>
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
