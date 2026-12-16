import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import ApplicationForm from "../components/ApplicationForm";

const STATUSES = ["Applied", "Online Test", "Interview", "Offer", "Rejected"];

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);

  // Add, edit, delete tarvata list malli load cheyadaniki
  const refresh = () => setReload((r) => r + 1);

  // Filter, search, reload marinappudu data fetch chestundi
  useEffect(() => {
    let ignore = false;

    const fetchData = async () => {
      try {
        const params = {};
        if (statusFilter) params.status = statusFilter;
        if (search.trim()) params.search = search.trim();
        const [apps, st] = await Promise.all([
          api.get("/applications", { params }),
          api.get("/applications/stats"),
        ]);
        if (ignore) return;
        setApplications(apps.data);
        setStats(st.data);
        setError("");
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || "Failed to load applications");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    fetchData();
    return () => {
      ignore = true;
    };
  }, [statusFilter, search, reload]);

  const countFor = (status) => stats.find((s) => s.status === status)?.count || 0;

  const handleSubmit = async (formData) => {
    try {
      if (editing) {
        await api.put(`/applications/${editing._id}`, formData);
      } else {
        await api.post("/applications", formData);
      }
      setShowForm(false);
      setEditing(null);
      refresh();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save application");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this application?")) return;
    try {
      await api.delete(`/applications/${id}`);
      refresh();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete application");
    }
  };

  const openEdit = (app) => {
    // Backend ISO date istundi, date input ki YYYY-MM-DD kavali
    setEditing({ ...app, appliedDate: app.appliedDate?.slice(0, 10) });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openAdd = () => {
    setEditing(null);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
  };

  return (
    <div className="dashboard">
      <header className="dash-header">
        <h2>Welcome, {user.name}</h2>
        <button onClick={logout}>Logout</button>
      </header>

      <div className="stats">
        {STATUSES.map((s) => (
          <div className="stat-card" key={s}>
            <strong>{countFor(s)}</strong>
            <span>{s}</span>
          </div>
        ))}
      </div>

      <div className="toolbar">
        <input
          placeholder="Search company..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <button onClick={openAdd}>+ Add application</button>
      </div>

      {error && <p className="error">{error}</p>}

      {showForm && (
        <div className="form-box">
          <h3>{editing ? "Edit application" : "New application"}</h3>
          <ApplicationForm
            key={editing?._id || "new"}
            initialData={editing || undefined}
            onSubmit={handleSubmit}
            onCancel={closeForm}
          />
        </div>
      )}

      {loading ? (
        <p>Loading...</p>
      ) : applications.length === 0 ? (
        <p>No applications found.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Company</th>
                <th>Role</th>
                <th>Status</th>
                <th>Applied</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app) => (
                <tr key={app._id}>
                  <td>
                    {app.jobLink ? (
                      <a href={app.jobLink} target="_blank" rel="noreferrer">{app.company}</a>
                    ) : (
                      app.company
                    )}
                  </td>
                  <td>{app.role}</td>
                  <td>{app.status}</td>
                  <td>{new Date(app.appliedDate).toLocaleDateString()}</td>
                  <td>
                    <button onClick={() => openEdit(app)}>Edit</button>{" "}
                    <button onClick={() => handleDelete(app._id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}