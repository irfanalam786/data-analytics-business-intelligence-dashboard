const pool = require("../config/db");

// GET: Retrieve imported rows for a dataset
const getDatasetRows = async (req, res) => {
    try {
        const { id } = req.params;

        // Pagination parameters
        const page = Number.parseInt(req.query.page, 10) || 1;
        const limit = Number.parseInt(req.query.limit, 10) || 100;

        if (
            !Number.isSafeInteger(page) ||
            !Number.isSafeInteger(limit) ||
            page < 1 ||
            limit < 1 ||
            limit > 500
        ) {
            return res.status(400).json({
                success: false,
                message: "Page must be positive and limit must be between 1 and 500"
            });
        }

        const offset = (page - 1) * limit;

        // Check whether the dataset exists
        const datasetResult = await pool.query(
            `SELECT id, name, row_count, column_count
             FROM datasets
             WHERE id = $1`,
            [id]
        );

        if (datasetResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Dataset not found"
            });
        }

        // Retrieve imported records
        const rowsResult = await pool.query(
            `SELECT row_number, row_data
             FROM dataset_rows
             WHERE dataset_id = $1
             ORDER BY row_number ASC
             LIMIT $2 OFFSET $3`,
            [id, limit, offset]
        );

        const totalRows = Number(datasetResult.rows[0].row_count);

        res.status(200).json({
            success: true,
            message: "Dataset records retrieved successfully",
            dataset: datasetResult.rows[0],
            pagination: {
                page,
                limit,
                total_rows: totalRows,
                total_pages: Math.ceil(totalRows / limit)
            },
            count: rowsResult.rows.length,
            data: rowsResult.rows
        });

    } catch (error) {
        console.error("Get dataset rows error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve dataset records"
        });
    }
};

module.exports = {
    getDatasetRows
};