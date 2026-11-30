
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../services/api";

const DatasetDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [dataset, setDataset] = useState(null);
    const [rows, setRows] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchDatasetDetails = async () => {
            setLoading(true);
            setError("");

            try {
                const [detailsResponse, rowsResponse] = await Promise.all([
                    api(`/datasets/${id}`),
                    api(`/datasets/${id}/rows?page=${page}&limit=10`)
                ]);

                setDataset(detailsResponse.data);
                setRows(rowsResponse.data || []);
                setPagination(rowsResponse.pagination);
            } catch (err) {
                setError(err.message || "Failed to load dataset details");
            } finally {
                setLoading(false);
            }
        };

        fetchDatasetDetails();
    }, [id, page]);

    if (loading) {
        return <p>Loading dataset details...</p>;
    }

    if (error) {
        return (
            <section>
                <p className="stats-error">{error}</p>
                <button onClick={() => navigate("/dashboard/datasets")}>
                    Back to Datasets
                </button>
            </section>
        );
    }

    const columns = rows.length > 0
        ? Object.keys(rows[0].row_data)
        : [];

    return (
        <section className="dataset-details-page">
            <button
                className="dataset-back-button"
                onClick={() => navigate("/dashboard/datasets")}
            >
                ← Back to Datasets
            </button>

            <div className="page-heading">
                <div>
                    <h2>{dataset?.name}</h2>
                    <p>
                        {dataset?.description || "No description available"}
                    </p>
                </div>
            </div>

            <div className="dataset-details-grid">
                <div className="dataset-detail-card">
                    <span>File Type</span>
                    <strong>{dataset?.file_type?.toUpperCase()}</strong>
                </div>

                <div className="dataset-detail-card">
                    <span>Total Rows</span>
                    <strong>{dataset?.row_count}</strong>
                </div>

                <div className="dataset-detail-card">
                    <span>Total Columns</span>
                    <strong>{dataset?.column_count}</strong>
                </div>

                <div className="dataset-detail-card">
                    <span>File Name</span>
                    <strong>{dataset?.file_name}</strong>
                </div>
            </div>

            <div className="dataset-preview-section">
                <div className="page-heading">
                    <div>
                        <h3>Data Preview</h3>
                        <p>Explore the imported dataset records.</p>
                    </div>
                    <span className="dashboard-count">
                        {pagination?.total_rows || 0} Records
                    </span>
                </div>

                {rows.length === 0 ? (
                    <p>No imported records found.</p>
                ) : (
                    <div className="dataset-table-wrapper">
                        <table className="dataset-preview-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    {columns.map((column) => (
                                        <th key={column}>{column}</th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody>
                                {rows.map((row) => (
                                    <tr key={row.row_number}>
                                        <td>{row.row_number}</td>
                                        {columns.map((column) => (
                                            <td key={column}>
                                                {String(
                                                    row.row_data[column] ?? ""
                                                )}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {pagination && (
                    <div className="dataset-pagination">
                        <span>
                            Page {pagination.page} of {pagination.total_pages}
                        </span>

                        <div>
                            <button
                                onClick={() => setPage((current) => current - 1)}
                                disabled={page <= 1}
                            >
                                Previous
                            </button>

                            <button
                                onClick={() => setPage((current) => current + 1)}
                                disabled={page >= pagination.total_pages}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
};

export default DatasetDetails;
