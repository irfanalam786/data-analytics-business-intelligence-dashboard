
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
    getAllDataSources,
    getDataSourceById,
    createDataSource,
    updateDataSource,
    deleteDataSource
} = require("../controllers/dataSourceController");

// Require authentication for every data source endpoint
router.use(protect);

// GET: Retrieve all data sources
router.get("/", getAllDataSources);

// GET: Retrieve a single data source
router.get("/:id", getDataSourceById);

// POST: Create a new data source
router.post("/", createDataSource);

// PUT: Update a data source
router.put("/:id", updateDataSource);

// DELETE: Remove a data source
router.delete("/:id", deleteDataSource);

module.exports = router;
