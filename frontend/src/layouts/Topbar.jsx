
import { useAuth } from "../context/AuthContext";

const Topbar = () => {
    const { user, logout } = useAuth();

    return (
        <header className="topbar">
            <div className="topbar-heading">
                <h1>Overview</h1>
                <p>Monitor your business performance</p>
            </div>

            <div className="topbar-actions">
                <div className="topbar-search">
                    <span>⌕</span>
                    <input
                        type="search"
                        placeholder="Search..."
                        aria-label="Search dashboard"
                    />
                </div>

                <div className="topbar-user">
                    <div className="user-avatar">
                        {user?.name?.charAt(0).toUpperCase() || "U"}
                    </div>

                    <div className="user-details">
                        <strong>{user?.name}</strong>
                        <span>{user?.role}</span>
                    </div>
                </div>

                <button
                    className="logout-button"
                    onClick={logout}
                    type="button"
                >
                    Logout
                </button>
            </div>
        </header>
    );
};

export default Topbar;
