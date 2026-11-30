import { useEffect, useState } from "react";
import api from "../../services/api";
import AnalyticsChart from "./AnalyticsChart";

const DATASET_ID = "5ffc7c30-c9d9-47ee-868a-580bac96b459";

const SalesAnalytics = () => {
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchSalesAnalytics = async () => {
            try {
                const response = await api(
                    `/datasets/${DATASET_ID}/analyze?numericColumn=Sales&groupBy=Region`
                );

                setAnalytics(response.analysis);
            } catch (err) {
                setError(err.message || "Unable to load sales analytics");
            } finally {
                setLoading(false);
            }
        };

        fetchSalesAnalytics();
    }, []);

    if (loading) {
        return <p>Loading sales analytics...</p>;
    }

    if (error) {
        return <p className="stats-error">{error}</p>;
    }

    if (!analytics || analytics.grouped_data.length === 0) {
        return <p>No sales analytics data available.</p>;
    }

    const chartData = {
        labels: analytics.grouped_data.map(
            (item) => item.group_value
        ),
        datasets: [
            {
                label: "Sales by Region",
                data: analytics.grouped_data.map(
                    (item) => item.total_value
                ),
                backgroundColor: [
                    "#6366f1",
                    "#06b6d4",
                    "#10b981",
                    "#f59e0b",
                    "#ec4899",
                ],
                borderWidth: 1,
            },
        ],
    };

    return (
        <section className="sales-analytics">
            <div className="page-heading">
                <div>
                    <h2>Sales Analytics</h2>
                    <p>Sales performance across different regions</p>
                </div>
            </div>

            <div className="analytics-summary">
                <article className="stat-card">
                    <span className="stat-label">Total Sales</span>
                    <div className="stat-value">
                        ₹{analytics.summary.total.toLocaleString("en-IN")}
                    </div>
                </article>

                <article className="stat-card">
                    <span className="stat-label">Average Sales</span>
                    <div className="stat-value">
                        ₹{analytics.summary.average?.toLocaleString("en-IN")}
                    </div>
                </article>

                <article className="stat-card">
                    <span className="stat-label">Total Records</span>
                    <div className="stat-value">
                        {analytics.summary.total_records}
                    </div>
                </article>
            </div>

            <div className="analytics-grid">
                <div className="chart-card">
                    <AnalyticsChart
                        title="Sales by Region"
                        type="bar"
                        data={chartData}
                    />
                </div>

                <div className="chart-card">
                    <AnalyticsChart
                        title="Regional Sales Distribution"
                        type="pie"
                        data={chartData}
                    />
                </div>
            </div>
        </section>
    );
};

export default SalesAnalytics;