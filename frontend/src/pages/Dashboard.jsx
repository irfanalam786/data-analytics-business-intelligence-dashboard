
import { useAuth } from "../context/AuthContext";

const Dashboard = () => {
    const { user, logout } = useAuth();

    return (
        <div className="dashboard-container">
            <header className="dashboard-header">
                <h1>Business Intelligence Dashboard</h1>

                <button onClick={logout}>
                    Logout
                </button>
            </header>

            <main className="dashboard-content">
                <h2>Welcome, {user?.name}!</h2>

                <p>You are successfully logged in.</p>

                <p>
                    <strong>Email:</strong> {user?.email}
                </p>

                <p>
                    <strong>Role:</strong> {user?.role}
                </p>
            </main>
        </div>
    );
};

export default Dashboard;
