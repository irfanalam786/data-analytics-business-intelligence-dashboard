const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
    getDashboardWidgets,
    createDashboardWidget
} = require("../controllers/widgetController");

// Require authentication
router.use(protect);

// GET /api/dashboard/:dashboardId/widgets
router.get("/:dashboardId/widgets", getDashboardWidgets);

// POST /api/dashboard/:dashboardId/widgets
router.post("/:dashboardId/widgets", createDashboardWidget);

module.exports = router;