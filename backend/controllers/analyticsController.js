
const pool = require("../config/db");

// GET: Analyse a dataset with optional date filtering
const analyzeDataset = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            numericColumn,
            groupBy,
            startDate,
            endDate
        } = req.query;

        // Validate requested columns
        if (
            typeof numericColumn !== "string" ||
            typeof groupBy !== "string" ||
            !numericColumn.trim() ||
            !groupBy.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "numericColumn and groupBy query parameters are required"
            });
        }

        if (
            numericColumn.length > 150 ||
            groupBy.length > 150 ||
            numericColumn === groupBy
        ) {
            return res.status(400).json({
                success: false,
                message: "Provide two different valid column names"
            });
        }

        // Validate date format
        const isValidDate = (date) => {
            if (typeof date !== "string" ||
                !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
                return false;
            }

            const parsed = new Date(`${date}T00:00:00Z`);

            return !Number.isNaN(parsed.getTime()) &&
                parsed.toISOString().slice(0, 10) === date;
        };

        if (
            (startDate && !isValidDate(startDate)) ||
            (endDate && !isValidDate(endDate))
        ) {
            return res.status(400).json({
                success: false,
                message: "Dates must use valid YYYY-MM-DD format"
            });
        }

        if (startDate && endDate && startDate > endDate) {
            return res.status(400).json({
                success: false,
                message: "startDate cannot be later than endDate"
            });
        }

        // Check whether dataset exists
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

        // Confirm dataset has imported records
        const columnResult = await pool.query(
            `SELECT row_data
             FROM dataset_rows
             WHERE dataset_id = $1
             LIMIT 1`,
            [id]
        );

        if (columnResult.rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Dataset contains no imported records"
            });
        }

        const availableColumns = Object.keys(columnResult.rows[0].row_data);

        if (
            !availableColumns.includes(numericColumn) ||
            !availableColumns.includes(groupBy)
        ) {
            return res.status(400).json({
                success: false,
                message: "One or both requested columns do not exist",
                available_columns: availableColumns
            });
        }

        // Validate date column when date filtering is requested
        const dateColumn = "Date";

        if (
            (startDate || endDate) &&
            !availableColumns.includes(dateColumn)
        ) {
            return res.status(400).json({
                success: false,
                message: "Dataset does not contain a Date column"
            });
        }

        // Shared date filter for both analysis queries
        const filters = ["dataset_id = $1"];
        const values = [id];

        if (startDate) {
            values.push(startDate);
            filters.push(
                `(row_data ->> '${dateColumn}') >= $${values.length}`
            );
        }

        if (endDate) {
            values.push(endDate);
            filters.push(
                `(row_data ->> '${dateColumn}') <= $${values.length}`
            );
        }

        const whereClause = filters.join(" AND ");

        // Calculate numeric summary
        const summaryResult = await pool.query(
            `SELECT
                COUNT(*)::int AS total_records,
                COUNT(
                    CASE
                        WHEN (row_data ->> $${values.length + 1})
                            ~ '^-?[0-9]+([.][0-9]+)?$'
                        THEN 1
                    END
                )::int AS numeric_records,
                COALESCE(
                    SUM(
                        CASE
                            WHEN (row_data ->> $${values.length + 1})
                                ~ '^-?[0-9]+([.][0-9]+)?$'
                            THEN (row_data ->> $${values.length + 1})::numeric
                        END
                    ), 0
                ) AS total,
                AVG(
                    CASE
                        WHEN (row_data ->> $${values.length + 1})
                            ~ '^-?[0-9]+([.][0-9]+)?$'
                        THEN (row_data ->> $${values.length + 1})::numeric
                    END
                ) AS average,
                MIN(
                    CASE
                        WHEN (row_data ->> $${values.length + 1})
                            ~ '^-?[0-9]+([.][0-9]+)?$'
                        THEN (row_data ->> $${values.length + 1})::numeric
                    END
                ) AS minimum,
                MAX(
                    CASE
                        WHEN (row_data ->> $${values.length + 1})
                            ~ '^-?[0-9]+([.][0-9]+)?$'
                        THEN (row_data ->> $${values.length + 1})::numeric
                    END
                ) AS maximum
             FROM dataset_rows
             WHERE ${whereClause}`,
            [...values, numericColumn]
        );

        // Calculate grouped totals
        const groupedResult = await pool.query(
            `SELECT
                row_data ->> $${values.length + 1} AS group_value,
                COUNT(*)::int AS record_count,
                COALESCE(
                    SUM(
                        CASE
                            WHEN (row_data ->> $${values.length + 2})
                                ~ '^-?[0-9]+([.][0-9]+)?$'
                            THEN (row_data ->> $${values.length + 2})::numeric
                        END
                    ), 0
                ) AS total_value
             FROM dataset_rows
             WHERE ${whereClause}
             GROUP BY row_data ->> $${values.length + 1}
             ORDER BY total_value DESC`,
            [...values, groupBy, numericColumn]
        );

        const summary = summaryResult.rows[0];

        res.status(200).json({
            success: true,
            message: "Dataset analysis completed successfully",
            dataset: datasetResult.rows[0],
            analysis: {
                numeric_column: numericColumn,
                group_by: groupBy,
                date_filter: {
                    column: (startDate || endDate) ? dateColumn : null,
                    start_date: startDate || null,
                    end_date: endDate || null
                },
                summary: {
                    total_records: summary.total_records,
                    numeric_records: summary.numeric_records,
                    total: Number(summary.total),
                    average: summary.average === null
                        ? null
                        : Number(summary.average),
                    minimum: summary.minimum === null
                        ? null
                        : Number(summary.minimum),
                    maximum: summary.maximum === null
                        ? null
                        : Number(summary.maximum)
                },
                grouped_data: groupedResult.rows.map((row) => ({
                    group_value: row.group_value,
                    record_count: row.record_count,
                    total_value: Number(row.total_value)
                }))
            }
        });

    } catch (error) {
        console.error("Dataset analysis error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to analyse dataset"
        });
    }
};

module.exports = {
    analyzeDataset
};
