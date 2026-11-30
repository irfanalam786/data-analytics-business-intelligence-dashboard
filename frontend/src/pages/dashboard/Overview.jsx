import OverviewStats from "../../components/dashboard/OverviewStats";
import SalesAnalytics from "../../components/charts/SalesAnalytics";

const Overview = () => {
    return (
        <div className="overview-page">
            <div className="page-heading">
                <div>
                    <h2>Business Overview</h2>
                    <p>
                        Get a clear view of your business data and analytics.
                    </p>
                </div>
            </div>

            <OverviewStats />

            <SalesAnalytics />
        </div>
    );
};

export default Overview;