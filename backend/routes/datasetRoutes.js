const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

const {
    getAllDatasets,
    getDatasetById,
    createDataset,
    updateDataset,
    deleteDataset,
    uploadDataset
} = require("../controllers/datasetController");

const { getDatasetRows } = require("../controllers/datasetRowController");

const { analyzeDataset } = require("../controllers/analyticsController");

// Require authentication for every dataset endpoint
router.use(protect);

// GET: Retrieve all datasets
router.get("/", getAllDatasets);

// POST: Upload and import CSV/Excel dataset
router.post("/upload", upload.single("file"), uploadDataset);

// GET: Retrieve one dataset
router.get("/:id", getDatasetById);

// GET: Analyse dataset and calculate grouped summaries
router.get("/:id/analyze", analyzeDataset);

// GET: Retrieve imported records for a dataset
router.get("/:id/rows", getDatasetRows);

// POST: Create dataset metadata
router.post("/", createDataset);

// PUT: Update a dataset
router.put("/:id", updateDataset);

// DELETE: Delete a dataset
router.delete("/:id", deleteDataset);

module.exports = router;