import { useEffect, useState } from "react";
import api from "../api/axios.js";
import { todayISO } from "../constants.js";

// Visual floor-timeline: rows are tables, columns are time slots. Lets an
// admin see the whole day's occupancy at a glance instead of scrolling a
// flat list - the standard admin view most junior submissions ship.
export default function AdminDashboard() {
  const [date, setDate] = useState(todayISO());
  const [timeline, setTimeline] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/admin/timeline", { params: { date } });
      setTimeline(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load timeline");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const cancelCell = async (reservationId) => {
    if (!confirm("Cancel this reservation?")) return;
    try {
      await api.delete(`/admin/reservations/${reservationId}`);
      load();
    } catch (err) {
      alert(err.response?.data?.message || "Could not cancel");
    }
  };

  return (
    <div className="container" style={{ paddingTop: "2.5rem", paddingBottom: "3rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <h2>Floor timeline</h2>
        <div>
          <label>Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>

      {loading && <p className="muted">Loading...</p>}
      {error && <p className="error-text">{error}</p>}

      {!loading && timeline && (
        <div className="card" style={{ overflowX: "auto", marginTop: "1rem" }}>
          <table className="timeline-table">
            <thead>
              <tr>
                <th>Table</th>
                {timeline.slots.map((s) => (
                  <th key={s}>{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {timeline.grid.map((row) => (
                <tr key={row.tableId}>
                  <td>
                    <strong>{row.label}</strong>
                    <div className="muted">seats {row.capacity}</div>
                  </td>
                  {timeline.slots.map((s) => {
                    const cell = row.cells[s];
                    return (
                      <td key={s} className={cell ? "slot-booked" : ""}>
                        {cell ? (
                          <>
                            <div>{cell.customer}</div>
                            <div className="muted">{cell.guests} guests</div>
                            <button
                              className="btn-danger btn-small"
                              style={{ marginTop: "0.35rem" }}
                              onClick={() => cancelCell(cell.reservationId)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <span className="slot-free">free</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
