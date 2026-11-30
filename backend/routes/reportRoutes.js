
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
    getAllReports,
    generateReport,
    downloadReport,
    deleteReport
} = require("../controllers/reportController");

router.use(protect);

router.get("/", getAllReports);
router.post("/generate", generateReport);
router.get("/:id/download", downloadReport);
router.delete("/:id", deleteReport);

module.exports = router;
