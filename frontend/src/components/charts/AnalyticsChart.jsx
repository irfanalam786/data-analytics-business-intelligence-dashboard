import { Bar, Line, Pie, Doughnut } from "react-chartjs-2";
import ChartJS from "./ChartSetup";

const AnalyticsChart = ({ title, type, data }) => {
    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: type === "pie" || type === "doughnut",
                position: "bottom",
            },
            title: {
                display: Boolean(title),
                text: title,
                font: {
                    size: 15,
                    weight: "600",
                },
            },
        },
        scales:
            type === "pie" || type === "doughnut"
                ? {}
                : {
                      y: {
                          beginAtZero: true,
                      },
                  },
    };

    const chartComponents = {
        bar: Bar,
        line: Line,
        pie: Pie,
        doughnut: Doughnut,
    };

    const ChartComponent = chartComponents[type];

    if (!ChartComponent) {
        return <p>Unsupported chart type: {type}</p>;
    }

    if (!data || !data.labels || !data.datasets) {
        return <p>No chart data available.</p>;
    }

    return (
        <div className="analytics-chart">
            <ChartComponent data={data} options={options} />
        </div>
    );
};

export default AnalyticsChart;