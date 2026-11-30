
const pool = require("../config/db");

// GET: Retrieve all KPI definitions
const getAllKpis = async (req, res) => {
    try {
        const query = `
            SELECT
                id,
                name,
                description,
                formula,
                target_value,
                unit,
                dataset_id,
                created_at,
                updated_at
            FROM kpi_definitions
            ORDER BY created_at DESC
        `;

        const result = await pool.query(query);

        res.status(200).json({
            success: true,
            message: "KPI definitions retrieved successfully",
            count: result.rowCount,
            data: result.rows
        });

    } catch (error) {
        console.error("KPI retrieval error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve KPI definitions"
        });
    }
};


// GET: Retrieve a single KPI by ID
const getKpiById = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `SELECT * FROM kpi_definitions WHERE id = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "KPI not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "KPI retrieved successfully",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("KPI retrieval error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve KPI"
        });
    }
};


// PUT: Update an existing KPI
const updateKpi = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            name,
            description,
            formula,
            target_value,
            unit,
            dataset_id
        } = req.body;

        if (
            name !== undefined &&
            (typeof name !== "string" || !name.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "KPI name cannot be empty"
            });
        }

        let targetValue = target_value;

        if (target_value !== undefined && target_value !== null) {
            targetValue = Number(target_value);

            if (!Number.isFinite(targetValue)) {
                return res.status(400).json({
                    success: false,
                    message: "Target value must be a valid number"
                });
            }
        }

        const query = `
            UPDATE kpi_definitions
            SET
                name = COALESCE($1, name),
                description = COALESCE($2, description),
                formula = COALESCE($3, formula),
                target_value = COALESCE($4, target_value),
                unit = COALESCE($5, unit),
                dataset_id = COALESCE($6, dataset_id),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $7
            RETURNING *
        `;

        const values = [
            name === undefined ? null : name.trim(),
            description === undefined ? null : description,
            formula === undefined ? null : formula,
            targetValue === undefined ? null : targetValue,
            unit === undefined ? null : unit,
            dataset_id === undefined ? null : dataset_id,
            id
        ];

        const result = await pool.query(query, values);

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "KPI not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "KPI updated successfully",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("KPI update error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to update KPI"
        });
    }
};

// POST: Create a new KPI definition
const createKpi = async (req, res) => {
    try {
        const {
            name,
            description,
            formula,
            target_value,
            unit,
            dataset_id
        } = req.body;

        // Validate required field
        if (!name || typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "KPI name is required"
            });
        }

        // Validate target value when provided
        let targetValue = null;

        if (target_value !== undefined && target_value !== null && target_value !== "") {
            targetValue = Number(target_value);

            if (!Number.isFinite(targetValue)) {
                return res.status(400).json({
                    success: false,
                    message: "Target value must be a valid number"
                });
            }
        }

        const query = `
            INSERT INTO kpi_definitions
                (name, description, formula, target_value, unit, dataset_id)
            VALUES
                ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `;

        const values = [
            name.trim(),
            description || null,
            formula || null,
            targetValue,
            unit || null,
            dataset_id || null
        ];

        const result = await pool.query(query, values);

        res.status(201).json({
            success: true,
            message: "KPI created successfully",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("KPI creation error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to create KPI"
        });
    }
};

// DELETE: Remove an existing KPI
const deleteKpi = async (req, res) => {
    try {
        const { id } = req.params;

        const query = `
            DELETE FROM kpi_definitions
            WHERE id = $1
            RETURNING *
        `;

        const result = await pool.query(query, [id]);

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "KPI not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "KPI deleted successfully",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("KPI deletion error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to delete KPI"
        });
    }
};

module.exports = {
    getAllKpis,
    getKpiById,
    createKpi,
    updateKpi,
    deleteKpi
};
