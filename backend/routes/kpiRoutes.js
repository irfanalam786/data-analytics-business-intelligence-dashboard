
const express = require("express");
const router = express.Router();

const {
    getAllKpis,
    getKpiById,
    createKpi,
    updateKpi,
    deleteKpi
} = require("../controllers/kpiController");

const { protect } = require("../middleware/authMiddleware");

router.use(protect);

// GET: Retrieve all KPIs
router.get("/", getAllKpis);

// GET: Retrieve a single KPI by ID
router.get("/:id", getKpiById);

// POST: Create a new KPI
router.post("/", createKpi);

// PUT: Update an existing KPI
router.put("/:id", updateKpi);

// DELETE: Remove an existing KPI
router.delete("/:id", deleteKpi);

module.exports = router;
