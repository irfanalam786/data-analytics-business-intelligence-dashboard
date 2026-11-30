
const express = require("express");
const router = express.Router();

const {
    getDashboardOverview,
    getDashboardById,
    getAllDashboards,
    getDashboardAnalytics,
    createDashboard,
    updateDashboard,
    deleteDashboard
} = require("../controllers/dashboardController");
const {
    getDashboardWidgets,
    createDashboardWidget,
    updateDashboardWidget,
    deleteDashboardWidget
} = require("../controllers/widgetController");

const { protect } = require("../middleware/authMiddleware");

// Require authentication for every dashboard endpoint
router.use(protect);

// Dashboard widget endpoints
router.get("/:dashboardId/widgets", getDashboardWidgets);
router.post("/:dashboardId/widgets", createDashboardWidget);

// GET /api/dashboard/overview
router.get("/overview", getDashboardOverview);

// GET /api/dashboard
router.get("/", getAllDashboards);

// POST /api/dashboard
router.post("/", createDashboard);

// PUT /api/dashboard/:dashboardId/widgets/:widgetId
router.put("/:dashboardId/widgets/:widgetId", updateDashboardWidget);

// DELETE /api/dashboard/:dashboardId/widgets/:widgetId
router.delete("/:dashboardId/widgets/:widgetId", deleteDashboardWidget);

router.get("/:id/analytics", getDashboardAnalytics);

// GET /api/dashboard/:id
router.get("/:id", getDashboardById);

// PUT /api/dashboard/:id
router.put("/:id", updateDashboard);

// DELETE /api/dashboard/:id
router.delete("/:id", deleteDashboard);

module.exports = router;
