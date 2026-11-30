
const pool = require("../config/db");
const fs = require("fs");
const path = require("path");
const { parseDatasetFile } = require("../utils/fileParser");

// GET: Retrieve all datasets
const getAllDatasets = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                id,
                name,
                description,
                file_name,
                file_type,
                row_count,
                column_count,
                data_source_id,
                uploaded_by,
                created_at
             FROM datasets
             ORDER BY created_at DESC`
        );

        res.status(200).json({
            success: true,
            message: "Datasets retrieved successfully",
            count: result.rows.length,
            data: result.rows
        });
    } catch (error) {
        console.error("Get datasets error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve datasets"
        });
    }
};

// GET: Retrieve one dataset by ID
const getDatasetById = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `SELECT
                id,
                name,
                description,
                file_name,
                file_type,
                row_count,
                column_count,
                schema_info,
                data_source_id,
                uploaded_by,
                created_at
             FROM datasets
             WHERE id = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Dataset not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Dataset retrieved successfully",
            data: result.rows[0]
        });
    } catch (error) {
        console.error("Get dataset error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve dataset"
        });
    }
};

// POST: Create a dataset
const createDataset = async (req, res) => {
    try {
        const {
            name,
            description,
            file_name,
            file_path,
            file_type,
            row_count,
            column_count,
            schema_info,
            data_source_id
        } = req.body;

        if (!name || typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Dataset name is required"
            });
        }

        if (name.trim().length > 150) {
            return res.status(400).json({
                success: false,
                message: "Dataset name cannot exceed 150 characters"
            });
        }

        if (
            row_count !== undefined &&
            (!Number.isSafeInteger(row_count) || row_count < 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Row count must be a non-negative safe integer"
            });
        }

        if (
            column_count !== undefined &&
            (!Number.isInteger(column_count) || column_count < 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Column count must be a non-negative integer"
            });
        }

        if (
            schema_info !== undefined &&
            (schema_info === null ||
                typeof schema_info !== "object" ||
                Array.isArray(schema_info))
        ) {
            return res.status(400).json({
                success: false,
                message: "Schema info must be a JSON object"
            });
        }

        const result = await pool.query(
            `INSERT INTO datasets (
                name,
                description,
                file_name,
                file_path,
                file_type,
                row_count,
                column_count,
                schema_info,
                data_source_id,
                uploaded_by
            )
            VALUES (
                $1, $2, $3, $4, $5,
                $6, $7, $8::jsonb, $9, $10
            )
            RETURNING
                id,
                name,
                description,
                file_name,
                file_type,
                row_count,
                column_count,
                schema_info,
                data_source_id,
                uploaded_by,
                created_at`,
            [
                name.trim(),
                description ?? null,
                file_name ?? null,
                file_path ?? null,
                file_type ?? null,
                row_count ?? 0,
                column_count ?? 0,
                JSON.stringify(schema_info ?? {}),
                data_source_id ?? null,
                req.user.id
            ]
        );

        res.status(201).json({
            success: true,
            message: "Dataset created successfully",
            data: result.rows[0]
        });
    } catch (error) {
        console.error("Create dataset error:", error.message);

        if (error.code === "23503") {
            return res.status(400).json({
                success: false,
                message: "Invalid data source ID"
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to create dataset"
        });
    }
};

// PUT: Update a dataset
const updateDataset = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            name,
            description,
            file_name,
            file_path,
            file_type,
            row_count,
            column_count,
            schema_info,
            data_source_id
        } = req.body;

        if (Object.keys(req.body).length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one field is required for update"
            });
        }

        if (
            name !== undefined &&
            (typeof name !== "string" ||
                !name.trim() ||
                name.trim().length > 150)
        ) {
            return res.status(400).json({
                success: false,
                message: "Dataset name must contain 1 to 150 characters"
            });
        }

        if (
            row_count !== undefined &&
            (!Number.isSafeInteger(row_count) || row_count < 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Row count must be a non-negative safe integer"
            });
        }

        if (
            column_count !== undefined &&
            (!Number.isInteger(column_count) || column_count < 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Column count must be a non-negative integer"
            });
        }

        if (
            schema_info !== undefined &&
            (schema_info === null ||
                typeof schema_info !== "object" ||
                Array.isArray(schema_info))
        ) {
            return res.status(400).json({
                success: false,
                message: "Schema info must be a JSON object"
            });
        }

        const result = await pool.query(
            `UPDATE datasets
             SET
                name = COALESCE($1, name),
                description = CASE WHEN $2::boolean THEN $3::text ELSE description END,
                file_name = COALESCE($4, file_name),
                file_path = COALESCE($5, file_path),
                file_type = COALESCE($6, file_type),
                row_count = COALESCE($7, row_count),
                column_count = COALESCE($8, column_count),
                schema_info = COALESCE($9::jsonb, schema_info),
                data_source_id = CASE WHEN $10::boolean THEN $11::uuid ELSE data_source_id END
             WHERE id = $12
             RETURNING
                id,
                name,
                description,
                file_name,
                file_type,
                row_count,
                column_count,
                schema_info,
                data_source_id,
                uploaded_by,
                created_at`,
            [
                name === undefined ? null : name.trim(),
                description !== undefined,
                description ?? null,
                file_name ?? null,
                file_path ?? null,
                file_type ?? null,
                row_count ?? null,
                column_count ?? null,
                schema_info === undefined ? null : JSON.stringify(schema_info),
                data_source_id !== undefined,
                data_source_id ?? null,
                id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Dataset not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Dataset updated successfully",
            data: result.rows[0]
        });
    } catch (error) {
        console.error("Update dataset error:", error.message);

        if (error.code === "23503") {
            return res.status(400).json({
                success: false,
                message: "Invalid data source ID"
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to update dataset"
        });
    }
};

// DELETE: Delete a dataset
const deleteDataset = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `DELETE FROM datasets
             WHERE id = $1
             RETURNING id, name`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Dataset not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Dataset deleted successfully",
            data: result.rows[0]
        });
    } catch (error) {
        console.error("Delete dataset error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to delete dataset"
        });
    }
};
// POST: Upload and import CSV/Excel dataset
// POST: Upload and import CSV/Excel dataset
const uploadDataset = async (req, res) => {
    let uploadedFilePath = null;
    let client = null;
    let transactionStarted = false;

    const removeUploadedFile = () => {
        if (uploadedFilePath && fs.existsSync(uploadedFilePath)) {
            try {
                fs.unlinkSync(uploadedFilePath);
            } catch (fileError) {
                console.error("File cleanup error:", fileError.message);
            }
        }
    };

    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload a CSV or XLSX file"
            });
        }

        uploadedFilePath = req.file.path;

        const { name, description, data_source_id } = req.body;

        if (!name || typeof name !== "string" || !name.trim()) {
            removeUploadedFile();

            return res.status(400).json({
                success: false,
                message: "Dataset name is required"
            });
        }

        if (name.trim().length > 150) {
            removeUploadedFile();

            return res.status(400).json({
                success: false,
                message: "Dataset name cannot exceed 150 characters"
            });
        }

        // Parse all records from the uploaded file
        const parsedData = await parseDatasetFile(uploadedFilePath);

        const extension = path.extname(req.file.originalname)
            .toLowerCase()
            .replace(".", "");

        const schemaInfo = {
            columns: parsedData.headers,
            preview: parsedData.preview
        };

        // Get a dedicated PostgreSQL connection
        client = await pool.connect();

        // Start database transaction
        await client.query("BEGIN");
        transactionStarted = true;

        // Insert dataset metadata
        const datasetResult = await client.query(
            `INSERT INTO datasets (
                name,
                description,
                file_name,
                file_path,
                file_type,
                row_count,
                column_count,
                schema_info,
                data_source_id,
                uploaded_by
            )
            VALUES (
                $1, $2, $3, $4, $5,
                $6, $7, $8::jsonb, $9, $10
            )
            RETURNING
                id,
                name,
                description,
                file_name,
                file_type,
                row_count,
                column_count,
                schema_info,
                data_source_id,
                uploaded_by,
                created_at`,
            [
                name.trim(),
                description || null,
                req.file.originalname,
                path.relative(
                    path.join(__dirname, ".."),
                    uploadedFilePath
                ),
                extension,
                parsedData.rowCount,
                parsedData.columnCount,
                JSON.stringify(schemaInfo),
                data_source_id || null,
                req.user.id
            ]
        );

        const dataset = datasetResult.rows[0];

        // Insert all imported records in batches of 500
        const batchSize = 500;

        for (let i = 0; i < parsedData.rows.length; i += batchSize) {
            const batch = parsedData.rows.slice(i, i + batchSize);

            const values = [];
            const placeholders = [];

            batch.forEach((row, index) => {
                const rowNumber = i + index + 1;
                const parameterPosition = index * 3;

                placeholders.push(
                    `($${parameterPosition + 1}, $${parameterPosition + 2}, $${parameterPosition + 3}::jsonb)`
                );

                values.push(
                    dataset.id,
                    rowNumber,
                    JSON.stringify(row)
                );
            });

            await client.query(
                `INSERT INTO dataset_rows (
                    dataset_id,
                    row_number,
                    row_data
                )
                VALUES ${placeholders.join(", ")}`,
                values
            );
        }

        // Commit metadata and imported records together
        await client.query("COMMIT");
        transactionStarted = false;

        res.status(201).json({
            success: true,
            message: "Dataset uploaded and all records imported successfully",
            data: dataset,
            import_summary: {
                total_rows_imported: parsedData.rowCount,
                total_columns: parsedData.columnCount,
                preview_rows: parsedData.preview.length
            }
        });

    } catch (error) {
        console.error("Dataset upload error:", error.message);

        // Roll back metadata and rows if anything fails
        if (client && transactionStarted) {
            try {
                await client.query("ROLLBACK");
            } catch (rollbackError) {
                console.error("Rollback error:", rollbackError.message);
            }
        }

        // Remove uploaded file if import failed
        removeUploadedFile();

        if (error.code === "23503") {
            return res.status(400).json({
                success: false,
                message: "Invalid data source ID"
            });
        }

        res.status(error.code ? 500 : 400).json({
            success: false,
            message: error.message || "Dataset upload failed"
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};

module.exports = {
    getAllDatasets,
    getDatasetById,
    createDataset,
    updateDataset,
    deleteDataset,
    uploadDataset
};