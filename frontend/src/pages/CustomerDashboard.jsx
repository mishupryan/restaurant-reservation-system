import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios.js";

export default function CustomerDashboard() {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/reservations/me");
      setReservations(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load reservations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const cancel = async (id) => {
    if (!confirm("Cancel this reservation?")) return;
    try {
      await api.patch(`/reservations/${id}/cancel`);
      load();
    } catch (err) {
      alert(err.response?.data?.message || "Could not cancel reservation");
    }
  };

  return (
    <div className="container" style={{ paddingTop: "2.5rem", paddingBottom: "3rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2>My reservations</h2>
        <Link to="/new">
          <button className="btn-primary">New reservation</button>
        </Link>
      </div>

      {loading && <p className="muted">Loading...</p>}
      {error && <p className="error-text">{error}</p>}

      {!loading && reservations.length === 0 && (
        <div className="card" style={{ marginTop: "1rem" }}>
          <p className="muted">You have no reservations yet.</p>
        </div>
      )}

      {!loading && reservations.length > 0 && (
        <div className="card" style={{ marginTop: "1rem" }}>
          {reservations.map((r) => (
            <div className="reservation-row" key={r._id}>
              <div>
                <strong>{r.date}</strong>
              </div>
              <div>{r.slot}</div>
              <div>
                {r.guests} guest{r.guests > 1 ? "s" : ""} · Table {r.table?.label}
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
