
const pool = require("../config/db");

// GET: Retrieve all data sources
const getAllDataSources = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, name, source_type, description, status,
                    created_by, created_at
             FROM data_sources
             ORDER BY created_at DESC`
        );

        res.status(200).json({
            success: true,
            message: "Data sources retrieved successfully",
            count: result.rowCount,
            data: result.rows
        });

    } catch (error) {
        console.error("Get data sources error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve data sources"
        });
    }
};

// GET: Retrieve a single data source
const getDataSourceById = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `SELECT id, name, source_type, description, status,
                    created_by, created_at
             FROM data_sources
             WHERE id = $1`,
            [id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Data source not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Data source retrieved successfully",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Get data source error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve data source"
        });
    }
};

// POST: Create a data source
const createDataSource = async (req, res) => {
    try {
        const {
            name,
            source_type,
            description,
            connection_details
        } = req.body;

        const allowedTypes = ["csv", "excel", "api", "database"];

        if (!name || typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Data source name is required"
            });
        }

        if (name.trim().length > 150) {
            return res.status(400).json({
                success: false,
                message: "Name must not exceed 150 characters"
            });
        }

        if (!allowedTypes.includes(source_type)) {
            return res.status(400).json({
                success: false,
                message: "Invalid source type"
            });
        }

        if (
            description !== undefined &&
            description !== null &&
            typeof description !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Description must be a string"
            });
        }

        if (
            connection_details !== undefined &&
            (
                connection_details === null ||
                typeof connection_details !== "object" ||
                Array.isArray(connection_details)
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Connection details must be a JSON object"
            });
        }

        const result = await pool.query(
            `INSERT INTO data_sources
                (name, source_type, description, connection_details, created_by)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, name, source_type, description, status,
                       created_by, created_at`,
            [
                name.trim(),
                source_type,
                description || null,
                JSON.stringify(connection_details || {}),
                req.user.id
            ]
        );

        res.status(201).json({
            success: true,
            message: "Data source created successfully",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Create data source error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to create data source"
        });
    }
};

// PUT: Update a data source
const updateDataSource = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            name,
            source_type,
            description,
            connection_details,
            status
        } = req.body;

        const allowedTypes = ["csv", "excel", "api", "database"];
        const allowedStatuses = ["active", "inactive", "failed"];

        if (name !== undefined &&
            (typeof name !== "string" ||
             !name.trim() ||
             name.trim().length > 150)) {
            return res.status(400).json({
                success: false,
                message: "Invalid data source name"
            });
        }

        if (source_type !== undefined &&
            !allowedTypes.includes(source_type)) {
            return res.status(400).json({
                success: false,
                message: "Invalid source type"
            });
        }

        if (status !== undefined &&
            !allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid data source status"
            });
        }

        if (description !== undefined &&
            description !== null &&
            typeof description !== "string") {
            return res.status(400).json({
                success: false,
                message: "Description must be a string"
            });
        }

        if (connection_details !== undefined &&
            (
                connection_details === null ||
                typeof connection_details !== "object" ||
                Array.isArray(connection_details)
            )) {
            return res.status(400).json({
                success: false,
                message: "Connection details must be a JSON object"
            });
        }

        const result = await pool.query(
            `UPDATE data_sources
             SET name = COALESCE($1, name),
                 source_type = COALESCE($2, source_type),
                 description = CASE
                    WHEN $3::boolean THEN $4::text
                    ELSE description
                 END,
                 connection_details = COALESCE($5::jsonb, connection_details),
                 status = COALESCE($6, status)
             WHERE id = $7
             RETURNING id, name, source_type, description, status,
                       created_by, created_at`,
            [
                name === undefined ? null : name.trim(),
                source_type ?? null,
                description !== undefined,
                description ?? null,
                connection_details === undefined
                    ? null
                    : JSON.stringify(connection_details),
                status ?? null,
                id
            ]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Data source not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Data source updated successfully",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Update data source error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to update data source"
        });
    }
};

// DELETE: Remove a data source
const deleteDataSource = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `DELETE FROM data_sources
             WHERE id = $1
             RETURNING id, name, source_type`,
            [id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Data source not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Data source deleted successfully",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Delete data source error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to delete data source"
        });
    }
};

module.exports = {
    getAllDataSources,
    getDataSourceById,
    createDataSource,
    updateDataSource,
    deleteDataSource
};
