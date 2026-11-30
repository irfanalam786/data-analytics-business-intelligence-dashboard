
import { useEffect, useState } from "react";
import api from "../../services/api";

const statistics = [
    { key: "total_users", label: "Total Users", icon: "♙" },
    { key: "total_datasets", label: "Total Datasets", icon: "▤" },
    { key: "total_dashboards", label: "Total Dashboards", icon: "▦" },
    { key: "total_data_sources", label: "Data Sources", icon: "⇄" },
    { key: "total_kpis", label: "Total KPIs", icon: "◈" },
    { key: "total_reports", label: "Total Reports", icon: "▧" },
];

const OverviewStats = () => {
    const [overview, setOverview] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchOverview = async () => {
            try {
                const response = await api("/dashboard/overview");
                setOverview(response.data);
            } catch (err) {
                setError(err.message || "Failed to load dashboard statistics");
            } finally {
                setLoading(false);
            }
        };

        fetchOverview();
    }, []);

    if (loading) {
        return <p className="stats-message">Loading dashboard statistics...</p>;
    }

    if (error) {
        return <p className="stats-error">{error}</p>;
    }

    return (
        <section className="overview-stats">
            {statistics.map((item) => (
                <article className="stat-card" key={item.key}>
                    <div className="stat-card-top">
                        <span className="stat-label">{item.label}</span>
                        <span className="stat-icon">{item.icon}</span>
                    </div>

                    <div className="stat-value">
                        {(overview?.[item.key] ?? 0).toLocaleString()}
                    </div>

                    <span className="stat-description">
                        Current database count
                    </span>
                </article>
            ))}
        </section>
    );
};

export default OverviewStats;
