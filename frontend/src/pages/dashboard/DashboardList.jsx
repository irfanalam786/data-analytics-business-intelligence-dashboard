import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";

const DashboardList = () => {
    const [dashboards, setDashboards] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [isPublic, setIsPublic] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState("");
    const [editingId, setEditingId] = useState(null);
    const [editName, setEditName] = useState("");
    const [editDescription, setEditDescription] = useState("");
    const [savingEdit, setSavingEdit] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const fetchDashboards = async () => {
        try {
            const response = await api("/dashboard");
            setDashboards(response.data || []);
        } catch (err) {
            setError(err.message || "Failed to load dashboards");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboards();
    }, []);

    const handleCreateDashboard = async (event) => {
        event.preventDefault();

        if (!name.trim()) {
            setError("Dashboard name is required");
            return;
        }

        setSubmitting(true);
        setError("");
        setSuccess("");

        try {
            const response = await api("/dashboard", {
                method: "POST",
                body: JSON.stringify({
                    name: name.trim(),
                    description: description.trim(),
                    is_public: isPublic,
                    is_default: false,
                    layout_config: {
                        columns: 3,
                        responsive: true,
                    },
                }),
            });

            setDashboards((previous) => [
                response.data,
                ...previous,
            ]);

            setName("");
            setDescription("");
            setIsPublic(false);
            setShowForm(false);
            setSuccess("Dashboard created successfully.");
        } catch (err) {
            setError(err.message || "Failed to create dashboard");
        } finally {
            setSubmitting(false);
        }
    };

    const handleUpdateDashboard = async (event) => {
        event.preventDefault();

        if (!editName.trim()) {
            setError("Dashboard name is required");
            return;
        }

        setSavingEdit(true);
        setError("");
        setSuccess("");

        try {
            const response = await api(`/dashboard/${editingId}`, {
                method: "PUT",
                body: JSON.stringify({
                    name: editName.trim(),
                    description: editDescription.trim(),
                }),
            });

            setDashboards((previous) =>
                previous.map((dashboard) =>
                    dashboard.id === editingId
                        ? response.data
                        : dashboard
                )
            );

            setEditingId(null);
            setEditName("");
            setEditDescription("");
            setSuccess("Dashboard updated successfully.");
        } catch (err) {
            setError(err.message || "Failed to update dashboard");
        } finally {
            setSavingEdit(false);
        }
    };

    const handleDeleteDashboard = async (dashboardId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this dashboard? This action cannot be undone."
        );

        if (!confirmed) {
            return;
        }

        setDeletingId(dashboardId);
        setDeleting(true);
        setError("");
        setSuccess("");

        try {
            await api(`/dashboard/${dashboardId}`, {
                method: "DELETE",
            });

            setDashboards((previous) =>
                previous.filter(
                    (dashboard) => dashboard.id !== dashboardId
                )
            );

            setSuccess("Dashboard deleted successfully.");
        } catch (err) {
            setError(err.message || "Failed to delete dashboard");
        } finally {
            setDeletingId(null);
            setDeleting(false);
        }
    };

    if (loading) {
        return <p>Loading dashboards...</p>;
    }

    return (
        <section className="dashboard-list-page">
            <div className="page-heading">
                <div>
                    <h2>My Dashboards</h2>
                    <p>Manage and view your business dashboards.</p>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        setShowForm(!showForm);
                        setError("");
                        setSuccess("");
                    }}
                >
                    {showForm ? "Cancel" : "+ Create Dashboard"}
                </button>
            </div>

            {error && <p className="stats-error">{error}</p>}
            {success && <p className="stats-message">{success}</p>}

            {showForm && (
                <form
                    className="dashboard-create-form"
                    onSubmit={handleCreateDashboard}
                >
                    <h3>Create New Dashboard</h3>

                    <label htmlFor="dashboard-name">
                        Dashboard Name
                    </label>

                    <input
                        id="dashboard-name"
                        type="text"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="Enter dashboard name"
                        maxLength={150}
                        required
                    />

                    <label htmlFor="dashboard-description">
                        Description
                    </label>

                    <textarea
                        id="dashboard-description"
                        value={description}
                        onChange={(event) =>
                            setDescription(event.target.value)
                        }
                        placeholder="Describe your dashboard"
                    />

                    <label className="dashboard-checkbox">
                        <input
                            type="checkbox"
                            checked={isPublic}
                            onChange={(event) =>
                                setIsPublic(event.target.checked)
                            }
                        />
                        Make this dashboard public
                    </label>

                    <button type="submit" disabled={submitting}>
                        {submitting ? "Creating..." : "Create Dashboard"}
                    </button>
                </form>
            )}

            <p className="dashboard-count">
                {dashboards.length} Dashboards
            </p>

            {dashboards.length === 0 ? (
                <div className="empty-state">
                    <h3>No dashboards found</h3>
                    <p>Create your first dashboard to get started.</p>
                </div>
            ) : (
                <div className="dashboard-list-grid">
                    {dashboards.map((dashboard) => (
                        <article
                            className="dashboard-list-card"
                            key={dashboard.id}
                        >
                            <div className="dashboard-card-icon">▦</div>

                            <div className="dashboard-card-content">
                                <h3>{dashboard.name}</h3>

                                <p>
                                    {dashboard.description ||
                                        "No description available"}
                                </p>

                                <div className="dashboard-card-meta">
                                    <span>
                                        {dashboard.is_public
                                            ? "Public"
                                            : "Private"}
                                    </span>

                                    {dashboard.is_default && (
                                        <span>Default</span>
                                    )}
                                </div>
                            </div>

                            {editingId === dashboard.id ? (
                                <form
                                    className="dashboard-create-form"
                                    onSubmit={handleUpdateDashboard}
                                >
                                    <h3>Edit Dashboard</h3>

                                    <label>Dashboard Name</label>
                                    <input
                                        type="text"
                                        value={editName}
                                        onChange={(event) => setEditName(event.target.value)}
                                        maxLength={150}
                                        required
                                    />

                                    <label>Description</label>
                                    <textarea
                                        value={editDescription}
                                        onChange={(event) =>
                                            setEditDescription(event.target.value)
                                        }
                                    />

                                    <button type="submit" disabled={savingEdit}>
                                        {savingEdit ? "Saving..." : "Save Changes"}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setEditingId(null)}
                                    >
                                        Cancel
                                    </button>
                                </form>
                            ) : (
                                <><button
                                        type="button"
                                        onClick={() => {
                                            setEditingId(dashboard.id);
                                            setEditName(dashboard.name);
                                            setEditDescription(dashboard.description || "");
                                            setError("");
                                            setSuccess("");
                                        } }
                                    >
                                        Edit
                                    </button><button
                                        type="button"
                                        onClick={() => handleDeleteDashboard(dashboard.id)}
                                        disabled={deleting && deletingId === dashboard.id}
                                    >
                                            {deleting && deletingId === dashboard.id
                                                ? "Deleting..."
                                                : "Delete"}
                                        </button></>
                            )}

                            <Link
                                to={`/dashboard/${dashboard.id}`}
                                className="dashboard-view-link"
                            >
                                View Dashboard →
                            </Link>
                        </article>
                    ))}
                </div>
            )}
        </section>
    );
};

export default DashboardList;