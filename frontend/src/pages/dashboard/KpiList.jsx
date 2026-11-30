
import { useEffect, useState } from "react";
import api from "../../services/api";

const initialForm = {
    name: "",
    description: "",
    formula: "",
    target_value: "",
    unit: "",
    dataset_id: "",
};

const KpiList = () => {
    const [kpis, setKpis] = useState([]);
    const [datasets, setDatasets] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const fetchData = async () => {
        try {
            const [kpiResponse, datasetResponse] = await Promise.all([
                api("/kpis"),
                api("/datasets"),
            ]);

            setKpis(kpiResponse.data || []);
            setDatasets(datasetResponse.data || []);
            setError("");
        } catch (err) {
            setError(err.message || "Failed to load KPI data");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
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

        const payload = {
            name: form.name.trim(),
            description: form.description.trim(),
            formula: form.formula.trim(),
            unit: form.unit.trim(),
        };

        if (form.target_value.trim() !== "") {
            payload.target_value = Number(form.target_value);
        }

        if (form.dataset_id) {
            payload.dataset_id = form.dataset_id;
        }

        try {
            if (editingId) {
                const response = await api(`/kpis/${editingId}`, {
                    method: "PUT",
                    body: JSON.stringify(payload),
                });

                setKpis((current) =>
                    current.map((kpi) =>
                        kpi.id === editingId ? response.data : kpi
                    )
                );

                setSuccess("KPI updated successfully!");
            } else {
                const response = await api("/kpis", {
                    method: "POST",
                    body: JSON.stringify(payload),
                });

                setKpis((current) => [response.data, ...current]);
                setSuccess("KPI created successfully!");
            }

            resetForm();
        } catch (err) {
            setError(err.message || "Failed to save KPI");
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (kpi) => {
        setEditingId(kpi.id);

        setForm({
            name: kpi.name || "",
            description: kpi.description || "",
            formula: kpi.formula || "",
            target_value: kpi.target_value ?? "",
            unit: kpi.unit || "",
            dataset_id: kpi.dataset_id || "",
        });

        setError("");
        setSuccess("");
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleDelete = async (kpi) => {
        if (!window.confirm(`Delete KPI "${kpi.name}"?`)) {
            return;
        }

        setError("");
        setSuccess("");

        try {
            await api(`/kpis/${kpi.id}`, {
                method: "DELETE",
            });

            setKpis((current) =>
                current.filter((item) => item.id !== kpi.id)
            );

            if (editingId === kpi.id) {
                resetForm();
            }

            setSuccess("KPI deleted successfully!");
        } catch (err) {
            setError(err.message || "Failed to delete KPI");
        }
    };

    return (
        <section className="dataset-list-page">
            <div className="page-heading">
                <div>
                    <h2>KPI Management</h2>
                    <p>
                        Define and manage your business performance indicators.
                    </p>
                </div>

                <span className="dashboard-count">
                    {kpis.length} KPIs
                </span>
            </div>

            <form
                className="dashboard-create-form"
                onSubmit={handleSubmit}
            >
                <h3>{editingId ? "Edit KPI" : "Create New KPI"}</h3>

                <label htmlFor="kpi-name">KPI Name</label>
                <input
                    id="kpi-name"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Example: Total Revenue"
                    maxLength={150}
                    required
                />

                <label htmlFor="kpi-description">Description</label>
                <textarea
                    id="kpi-description"
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    placeholder="Describe this KPI"
                />

                <label htmlFor="kpi-formula">Formula</label>
                <input
                    id="kpi-formula"
                    name="formula"
                    value={form.formula}
                    onChange={handleChange}
                    placeholder="Example: SUM(Sales)"
                />

                <label htmlFor="kpi-target">Target Value</label>
                <input
                    id="kpi-target"
                    name="target_value"
                    type="number"
                    step="any"
                    value={form.target_value}
                    onChange={handleChange}
                    placeholder="Example: 100000"
                />

                <label htmlFor="kpi-unit">Unit</label>
                <input
                    id="kpi-unit"
                    name="unit"
                    value={form.unit}
                    onChange={handleChange}
                    placeholder="Example: INR, %, Units"
                />

                <label htmlFor="kpi-dataset">Linked Dataset</label>
                <select
                    id="kpi-dataset"
                    name="dataset_id"
                    value={form.dataset_id}
                    onChange={handleChange}
                >
                    <option value="">No dataset linked</option>

                    {datasets.map((dataset) => (
                        <option key={dataset.id} value={dataset.id}>
                            {dataset.name}
                        </option>
                    ))}
                </select>

                {error && <p className="stats-error">{error}</p>}
                {success && <p className="stats-message">{success}</p>}

                <button type="submit" disabled={saving}>
                    {saving
                        ? "Saving..."
                        : editingId
                            ? "Update KPI"
                            : "Create KPI"}
                </button>

                {editingId && (
                    <button type="button" onClick={resetForm}>
                        Cancel Edit
                    </button>
                )}
            </form>

            <div className="page-heading">
                <div>
                    <h3>All KPIs</h3>
                    <p>Your registered performance indicators.</p>
                </div>
            </div>

            {loading ? (
                <p>Loading KPIs...</p>
            ) : kpis.length === 0 ? (
                <div className="empty-state">
                    <h3>No KPIs found</h3>
                    <p>Create your first KPI above.</p>
                </div>
            ) : (
                <div className="dashboard-list-grid">
                    {kpis.map((kpi) => {
                        const linkedDataset = datasets.find(
                            (dataset) => dataset.id === kpi.dataset_id
                        );

                        return (
                            <article
                                className="dashboard-list-card"
                                key={kpi.id}
                            >
                                <div className="dashboard-card-icon">◈</div>

                                <div className="dashboard-card-content">
                                    <h3>{kpi.name}</h3>

                                    <p>
                                        {kpi.description ||
                                            "No description available"}
                                    </p>

                                    <div className="dashboard-card-meta">
                                        <span>
                                            Target: {kpi.target_value ?? "—"}
                                        </span>
                                        <span>
                                            Unit: {kpi.unit || "—"}
                                        </span>
                                    </div>

                                    <p>
                                        Formula: {kpi.formula || "Not defined"}
                                    </p>

                                    <p>
                                        Dataset:{" "}
                                        {linkedDataset?.name || "Not linked"}
                                    </p>

                                    <div className="dashboard-card-actions">
                                        <button
                                            type="button"
                                            onClick={() => handleEdit(kpi)}
                                        >
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleDelete(kpi)}
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </section>
    );
};

export default KpiList;
