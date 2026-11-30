const express = require("express");
const cors = require("cors");
require("dotenv").config();

const pool = require("./config/db");
const dashboardRoutes = require("./routes/dashboardRoutes");
const kpiRoutes = require("./routes/kpiRoutes");
const authRoutes = require("./routes/authRoutes");
const { protect, authorize } = require("./middleware/authMiddleware");
const dataSourceRoutes = require("./routes/dataSourceRoutes");
const datasetRoutes = require("./routes/datasetRoutes");
const reportRoutes = require("./routes/reportRoutes");
const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/kpis", kpiRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/data-sources", dataSourceRoutes);
app.use("/api/datasets", datasetRoutes);
app.use("/api/reports", reportRoutes);
// Protected authentication test endpoint
app.get("/api/auth/me", protect, (req, res) => {
    res.status(200).json({
        success: true,
        message: "Authenticated user retrieved successfully",
        data: req.user
    });
});

// Admin-only test endpoint
app.get("/api/auth/admin-test", protect, authorize("admin"), (req, res) => {
    res.status(200).json({
        success: true,
        message: "Admin access granted",
        data: req.user
    });
});

// Health check API
app.get("/api/health", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT current_database(), current_user"
        );

        res.status(200).json({
            success: true,
            message: "Business Intelligence Dashboard API is running",
            database: result.rows[0].current_database,
            user: result.rows[0].current_user
        });

    } catch (error) {
        console.error("Health check failed:", error.message);

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
