
import { useEffect, useState } from "react";
import api from "../../services/api";

const Reports = () => {
    const [reports, setReports] = useState([]);
    const [dashboards, setDashboards] = useState([]);
    const [name, setName] = useState("");
    const [reportType, setReportType] = useState("pdf");
    const [dashboardId, setDashboardId] = useState("");
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const fetchData = async () => {
        try {
            const [reportResponse, dashboardResponse] = await Promise.all([
                api("/reports"),
                api("/dashboard"),
            ]);

            setReports(reportResponse.data || []);
            setDashboards(dashboardResponse.data || []);
            setError("");
        } catch (err) {
            setError(err.message || "Failed to load reports");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleGenerate = async (event) => {
        event.preventDefault();

        setGenerating(true);
        setError("");
        setSuccess("");

        try {
            const payload = {
                name: name.trim(),
                report_type: reportType,
            };

            if (dashboardId) {
                payload.dashboard_id = dashboardId;
            }

            const response = await api("/reports/generate", {
                method: "POST",
                body: JSON.stringify(payload),
            });

            setReports((current) => [response.data, ...current]);
            setName("");
            setDashboardId("");
            setSuccess("Report generated successfully!");
        } catch (err) {
            setError(err.message || "Failed to generate report");
        } finally {
            setGenerating(false);
        }
    };

    const handleDownload = async (report) => {
        setError("");
        setSuccess("");

        try {
            const token = localStorage.getItem("token");

            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/reports/${report.id}/download`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            if (!response.ok) {
                const result = await response.json();
                throw new Error(result.message || "Download failed");
            }

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = url;
            link.download = `${report.name}.${report.report_type === "excel" ? "xlsx" : report.report_type}`;

            document.body.appendChild(link);
            link.click();
            link.remove();

            window.URL.revokeObjectURL(url);
            setSuccess("Report downloaded successfully!");
        } catch (err) {
            setError(err.message || "Failed to download report");
        }
    };

    const handleDelete = async (report) => {
        if (!window.confirm(`Delete report "${report.name}"?`)) {
            return;
        }

        setError("");
        setSuccess("");

        try {
            await api(`/reports/${report.id}`, {
                method: "DELETE",
            });

            setReports((current) =>
                current.filter((item) => item.id !== report.id)
            );

            setSuccess("Report deleted successfully!");
        } catch (err) {
            setError(err.message || "Failed to delete report");
        }
    };

    return (
        <section className="dataset-list-page">
            <div className="page-heading">
                <div>
                    <h2>Reports Management</h2>
                    <p>Generate, download, and manage business reports.</p>
                </div>

                <span className="dashboard-count">
                    {reports.length} Reports
                </span>
            </div>

            <form
                className="dashboard-create-form"
                onSubmit={handleGenerate}
            >
                <h3>Generate New Report</h3>

                <label htmlFor="report-name">Report Name</label>
                <input
                    id="report-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Example: Monthly Sales Report"
                    maxLength={150}
                    required
                />

                <label htmlFor="report-type">Report Format</label>
                <select
                    id="report-type"
                    value={reportType}
                    onChange={(event) => setReportType(event.target.value)}
                >
                    <option value="pdf">PDF</option>
                    <option value="csv">CSV</option>
                    <option value="excel">Excel</option>
                </select>

                <label htmlFor="report-dashboard">Select Dashboard</label>
                <select
                    id="report-dashboard"
                    value={dashboardId}
                    onChange={(event) => setDashboardId(event.target.value)}
                >
                    <option value="">No dashboard selected</option>

                    {dashboards.map((dashboard) => (
                        <option key={dashboard.id} value={dashboard.id}>
                            {dashboard.name}
                        </option>
                    ))}
                </select>

                <p className="stats-message">
                    Reports include dashboard widget metadata and
                    configuration.
                </p>

                {error && <p className="stats-error">{error}</p>}
                {success && <p className="stats-message">{success}</p>}

                <button type="submit" disabled={generating}>
                    {generating ? "Generating..." : "Generate Report"}
                </button>
            </form>

            <div className="page-heading">
                <div>
                    <h3>Generated Reports</h3>
                    <p>View and download your report history.</p>
                </div>
            </div>

            {loading ? (
                <p>Loading reports...</p>
            ) : reports.length === 0 ? (
                <div className="empty-state">
                    <h3>No reports found</h3>
                    <p>Generate your first report above.</p>
                </div>
            ) : (
                <div className="dashboard-list-grid">
                    {reports.map((report) => (
                        <article
                            className="dashboard-list-card"
                            key={report.id}
                        >
                            <div className="dashboard-card-icon">▧</div>

                            <div className="dashboard-card-content">
                                <h3>{report.name}</h3>

                                <div className="dashboard-card-meta">
                                    <span>
                                        Format: {report.report_type.toUpperCase()}
                                    </span>
                                    <span>
                                        Generated:{" "}
                                        {new Date(
                                            report.generated_at
                                        ).toLocaleString()}
                                    </span>
                                </div>

                                <p>
                                    Dashboard:{" "}
                                    {report.dashboard_name || "Not linked"}
                                </p>

                                <div className="dashboard-card-actions">
                                    <button
                                        type="button"
                                        onClick={() => handleDownload(report)}
                                    >
                                        Download
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handleDelete(report)}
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

export default Reports;
