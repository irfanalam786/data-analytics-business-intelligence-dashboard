
import { NavLink } from "react-router-dom";

const navigation = [
    { name: "Overview", path: "/dashboard", icon: "▦" },
    { name: "Dashboards", path: "/dashboard/list", icon: "▤" },
    { name: "Datasets", path: "/dashboard/datasets", icon: "▥" },
    { name: "Data Sources", path: "/dashboard/data-sources", icon: "⇄" },
    { name: "KPI Management", path: "/dashboard/kpis", icon: "◈" },
    { name: "Reports", path: "/dashboard/reports", icon: "▧" },
];

const Sidebar = () => {
    return (
        <aside className="sidebar">
            <div className="sidebar-brand">
                <div className="brand-icon">BI</div>
                <div>
                    <h2>InsightPro</h2>
                    <span>Analytics Platform</span>
                </div>
            </div>

            <div className="sidebar-section">
                <p className="sidebar-label">WORKSPACE</p>

                <nav className="sidebar-navigation">
                    {navigation.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === "/dashboard"}
                            className={({ isActive }) =>
                                `sidebar-link ${isActive ? "active" : ""}`
                            }
                        >
                            <span className="sidebar-icon">{item.icon}</span>
                            <span>{item.name}</span>
                        </NavLink>
                    ))}
                </nav>
            </div>

            <div className="sidebar-footer">
                <div className="sidebar-status">
                    <span className="status-dot"></span>
                    System Operational
                </div>
                <p>InsightPro BI v1.0</p>
            </div>
        </aside>
    );
};

export default Sidebar;
