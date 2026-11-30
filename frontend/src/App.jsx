import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import DashboardLayout from "./layouts/DashboardLayout";
import Overview from "./pages/dashboard/Overview";
import Login from "./pages/Login";
import DashboardList from "./pages/dashboard/DashboardList";
import DatasetList from "./pages/dashboard/DatasetList";
import DatasetDetails from "./pages/dashboard/DatasetDetails";
import DataSourceList from "./pages/dashboard/DataSourceList";
import KpiList from "./pages/dashboard/KpiList";
import Reports from "./pages/dashboard/Reports";

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    <Route path="/login" element={<Login />} />

                    <Route element={<ProtectedRoute />}>
                        <Route path="/dashboard" element={<DashboardLayout />}>
                            <Route index element={<Overview />} />
                            <Route path="list" element={<DashboardList />} />
                            <Route path="datasets" element={<DatasetList />} />
                            <Route path="datasets/:id" element={<DatasetDetails />} />
                            <Route path="data-sources" element={<DataSourceList />} />
                            <Route path="kpis" element={<KpiList />} />
                            <Route path="reports" element={<Reports />} />
                        </Route>
                    </Route>

                    <Route path="/" element={<Navigate to="/dashboard" replace />} />
                    <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;