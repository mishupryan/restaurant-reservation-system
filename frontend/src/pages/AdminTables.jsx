import { useEffect, useState } from "react";
import api from "../api/axios.js";

export default function AdminTables() {
  const [tables, setTables] = useState([]);
  const [label, setLabel] = useState("");
  const [capacity, setCapacity] = useState(2);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/tables");
      setTables(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load tables");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const addTable = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/tables", { label, capacity: Number(capacity) });
      setLabel("");
      setCapacity(2);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create table");
    }
  };

  const toggleActive = async (table) => {
    try {
      if (table.isActive) {
        await api.delete(`/tables/${table._id}`);
      } else {
        await api.patch(`/tables/${table._id}`, { isActive: true });
      }
      load();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update table");
    }
  };

  return (
    <div className="container" style={{ paddingTop: "2.5rem", paddingBottom: "3rem" }}>
      <h2>Manage tables</h2>

      <form className="card" onSubmit={addTable} style={{ display: "flex", gap: "0.9rem", alignItems: "end", flexWrap: "wrap", marginBottom: "1rem" }}>
        <div style={{ flex: 1, minWidth: 140 }}>
          <label>Label</label>
          <input required value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. T7" />
        </div>
        <div style={{ flex: 1, minWidth: 140 }}>
          <label>Capacity</label>
          <input type="number" min={1} required value={capacity} onChange={(e) => setCapacity(e.target.value)} />
        </div>
        <button className="btn-primary">Add table</button>
      </form>

      {error && <p className="error-text">{error}</p>}
      {loading && <p className="muted">Loading...</p>}

      {!loading && (
        <div className="card">
          {tables.map((t) => (
            <div className="reservation-row" key={t._id} style={{ gridTemplateColumns: "1fr 1fr 1fr auto" }}>
              <div>
                <strong>{t.label}</strong>
              </div>
              <div>seats {t.capacity}</div>
              <div>
                <span className={t.isActive ? "badge badge-confirmed" : "badge badge-cancelled"}>
                  {t.isActive ? "active" : "inactive"}
                </span>
              </div>
              <div>
                <button className="btn-outline btn-small" onClick={() => toggleActive(t)}>
                  {t.isActive ? "Deactivate" : "Reactivate"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
