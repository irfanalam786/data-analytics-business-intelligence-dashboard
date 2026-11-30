
import { useEffect, useState } from "react";
import api from "../../services/api";

const initialForm = {
    name: "",
    source_type: "csv",
    description: "",
};

const DataSourceList = () => {
    const [sources, setSources] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const fetchSources = async () => {
        try {
            const response = await api("/data-sources");
            setSources(response.data || []);
            setError("");
        } catch (err) {
            setError(err.message || "Failed to load data sources");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSources();
    }, []);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((current) => ({
            ...current,
            [name]: value,
        }));
    };

    const resetForm = () => {
        setForm(initialForm);
        setEditingId(null);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setSaving(true);
        setError("");
        setSuccess("");

        try {
            const payload = {
                name: form.name.trim(),
                source_type: form.source_type,
                description: form.description.trim(),
            };

            if (editingId) {
                const response = await api(`/data-sources/${editingId}`, {
                    method: "PUT",
                    body: JSON.stringify(payload),
                });

                setSources((current) =>
                    current.map((source) =>
                        source.id === editingId ? response.data : source
                    )
                );

                setSuccess("Data source updated successfully!");
            } else {
                const response = await api("/data-sources", {
                    method: "POST",
                    body: JSON.stringify(payload),
                });

                setSources((current) => [response.data, ...current]);
                setSuccess("Data source created successfully!");
            }

            resetForm();
        } catch (err) {
            setError(err.message || "Failed to save data source");
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (source) => {
        setEditingId(source.id);

        setForm({
            name: source.name,
            source_type: source.source_type,
            description: source.description || "",
        });

        setError("");
        setSuccess("");
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleStatusChange = async (source, status) => {
        setError("");
        setSuccess("");

        try {
            const response = await api(`/data-sources/${source.id}`, {
                method: "PUT",
                body: JSON.stringify({ status }),
            });

            setSources((current) =>
                current.map((item) =>
                    item.id === source.id ? response.data : item
                )
            );

            setSuccess("Data source status updated!");
        } catch (err) {
            setError(err.message || "Failed to update status");
        }
    };

    const handleDelete = async (source) => {
        if (!window.confirm(`Delete data source "${source.name}"?`)) {
            return;
        }

        setError("");
        setSuccess("");

        try {
            await api(`/data-sources/${source.id}`, {
                method: "DELETE",
            });

            setSources((current) =>
                current.filter((item) => item.id !== source.id)
            );

            if (editingId === source.id) {
                resetForm();
            }

            setSuccess("Data source deleted successfully!");
        } catch (err) {
            setError(err.message || "Failed to delete data source");
        }
    };

    return (
        <section className="dataset-list-page">
            <div className="page-heading">
                <div>
                    <h2>Data Sources</h2>
                    <p>
                        Connect and manage your business data sources.
                    </p>
                </div>

                <span className="dashboard-count">
                    {sources.length} Data Sources
                </span>
            </div>

            <form
                className="dashboard-create-form"
                onSubmit={handleSubmit}
            >
                <h3>
                    {editingId ? "Edit Data Source" : "Add New Data Source"}
                </h3>

                <label htmlFor="source-name">Source Name</label>
                <input
                    id="source-name"
                    name="name"
                    type="text"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter source name"
                    maxLength={150}
                    required
                />

                <label htmlFor="source-type">Source Type</label>
                <select
                    id="source-type"
                    name="source_type"
                    value={form.source_type}
                    onChange={handleChange}
                    required
                >
                    <option value="csv">CSV</option>
                    <option value="excel">Excel</option>
                    <option value="api">API</option>
                    <option value="database">Database</option>
                </select>

                <label htmlFor="source-description">Description</label>
                <textarea
                    id="source-description"
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    placeholder="Describe this data source"
                />

                {error && <p className="stats-error">{error}</p>}
                {success && <p className="stats-message">{success}</p>}

                <button type="submit" disabled={saving}>
                    {saving
                        ? "Saving..."
                        : editingId
                            ? "Update Data Source"
                            : "Create Data Source"}
                </button>

                {editingId && (
                    <button
                        type="button"
                        onClick={resetForm}
                    >
                        Cancel Edit
                    </button>
                )}
            </form>

            <div className="page-heading">
                <div>
                    <h3>All Data Sources</h3>
                    <p>Manage your registered data connections.</p>
                </div>
            </div>

            {loading ? (
                <p>Loading data sources...</p>
            ) : sources.length === 0 ? (
                <div className="empty-state">
                    <h3>No data sources found</h3>
                    <p>Create your first data source above.</p>
                </div>
            ) : (
                <div className="dashboard-list-grid">
                    {sources.map((source) => (
                        <article
                            className="dashboard-list-card"
                            key={source.id}
                        >
                            <div className="dashboard-card-icon">⇄</div>

                            <div className="dashboard-card-content">
                                <h3>{source.name}</h3>

                                <p>
                                    {source.description ||
                                        "No description available"}
                                </p>

                                <div className="dashboard-card-meta">
                                    <span>
                                        {source.source_type.toUpperCase()}
                                    </span>
                                    <span>
                                        {source.status.toUpperCase()}
                                    </span>
                                </div>

                                <div className="dashboard-card-actions">
                                    <button
                                        type="button"
                                        onClick={() => handleEdit(source)}
                                    >
                                        Edit
                                    </button>

                                    <select
                                        aria-label={`Status for ${source.name}`}
                                        value={source.status}
                                        onChange={(event) =>
                                            handleStatusChange(
                                                source,
                                                event.target.value
                                            )
                                        }
                                    >
                                        <option value="active">Active</option>
                                        <option value="inactive">Inactive</option>
                                        <option value="failed">Failed</option>
                                    </select>

                                    <button
                                        type="button"
                                        onClick={() => handleDelete(source)}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </section>
    );
};

export default DataSourceList;
