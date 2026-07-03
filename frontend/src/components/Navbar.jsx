import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="top-nav">
      <div className="top-nav-inner">
        <Link to="/" className="brand" style={{ textDecoration: "none", color: "inherit" }}>
          Table<span>Time</span>
        </Link>
        <div style={{ display: "flex", gap: "0.8rem", alignItems: "center" }}>
          {!user && (
            <>
              <Link to="/login">Log in</Link>
              <Link to="/register">
                <button className="btn-primary btn-small">Sign up</button>
              </Link>
            </>
          )}
          {user?.role === "customer" && (
            <>
              <Link to="/">My reservations</Link>
              <Link to="/new">
                <button className="btn-primary btn-small">New reservation</button>
              </Link>
            </>
          )}
          {user?.role === "admin" && (
            <>
              <Link to="/admin">Timeline</Link>
              <Link to="/admin/reservations">All reservations</Link>
              <Link to="/admin/tables">Tables</Link>
              <span className="badge badge-admin">Admin</span>
            </>
          )}
          {user && (
            <button
              className="btn-outline btn-small"
              onClick={() => {
                logout();
                navigate("/login");
              }}
            >
              Log out
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
