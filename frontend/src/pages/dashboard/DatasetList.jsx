import { useEffect, useState } from "react";
import api from "../../services/api";
import DatasetUpload from "../../components/datasets/DatasetUpload";

const DatasetList = () => {
    const [datasets, setDatasets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchDatasets = async () => {
        try {
            const response = await api("/datasets");
            setDatasets(response.data || []);
            setError("");
        } catch (err) {
            setError(err.message || "Failed to load datasets");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDatasets();
    }, []);

    return (
        <section className="dataset-list-page">
            <div className="page-heading">
                <div>
                    <h2>Datasets</h2>
                    <p>Manage and explore your imported business data.</p>
                </div>

                <span className="dashboard-count">
                    {datasets.length} Datasets
                </span>
            </div>

            <DatasetUpload onUploadSuccess={fetchDatasets} />

            {error && <p className="stats-error">{error}</p>}

            {loading ? (
                <p>Loading datasets...</p>
            ) : datasets.length === 0 ? (
                <div className="empty-state">
                    <h3>No datasets found</h3>
                    <p>Upload a CSV or Excel file to get started.</p>
                </div>
            ) : (
                <div className="dashboard-list-grid">
                    {datasets.map((dataset) => (
                        <article
                            className="dashboard-list-card"
                            key={dataset.id}
                        >
                            <div className="dashboard-card-icon">▤</div>

                            <div className="dashboard-card-content">
                                <h3>{dataset.name}</h3>

                                <p>
                                    {dataset.description ||
                                        "No description available"}
                                </p>

                                <div className="dashboard-card-meta">
                                    <span>
                                        {dataset.file_type?.toUpperCase() ||
                                            "DATA"}
                                    </span>

                                    <span>
                                        {dataset.row_count ?? 0} Rows
                                    </span>

                                    <span>
                                        {dataset.column_count ?? 0} Columns
                                    </span>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() =>
                                    window.location.assign(`/dashboard/datasets/${dataset.id}`)
                                }
                            >
                                View Details
                            </button>
                        </article>
                    ))}
                </div>
            )}
        </section>
    );
};

export default DatasetList;