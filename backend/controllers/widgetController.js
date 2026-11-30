
const pool = require("../config/db");

const ALLOWED_WIDGET_TYPES = [
    "kpi",
    "bar",
    "line",
    "pie",
    "doughnut",
    "table"
];

// Check whether the user can access a dashboard
const checkDashboardAccess = async (dashboardId, user) => {
    const result = await pool.query(
        `SELECT id
         FROM dashboards
         WHERE id = $1
           AND (
                created_by = $2
                OR is_public = TRUE
                OR $3 = 'admin'
           )`,
        [dashboardId, user.id, user.role]
    );

    return result.rowCount > 0;
};

// Check whether the user can modify a dashboard
const checkDashboardOwnership = async (dashboardId, user) => {
    const result = await pool.query(
        `SELECT id
         FROM dashboards
         WHERE id = $1
           AND (created_by = $2 OR $3 = 'admin')`,
        [dashboardId, user.id, user.role]
    );

    return result.rowCount > 0;
};

// Get all widgets belonging to a dashboard
const getDashboardWidgets = async (req, res) => {
    try {
        const { dashboardId } = req.params;

        const hasAccess = await checkDashboardAccess(dashboardId, req.user);

        if (!hasAccess) {
            return res.status(404).json({
                success: false,
                message: "Dashboard not found or you do not have permission to access it"
            });
        }

        const result = await pool.query(
            `SELECT
                w.id,
                w.dashboard_id,
                w.dataset_id,
                w.title,
                w.widget_type,
                w.configuration,
                w.position,
                w.created_at,
                d.name AS dataset_name
             FROM dashboard_widgets w
             LEFT JOIN datasets d ON w.dataset_id = d.id
             WHERE w.dashboard_id = $1
             ORDER BY w.position ASC, w.created_at ASC`,
            [dashboardId]
        );

        res.status(200).json({
            success: true,
            message: "Dashboard widgets retrieved successfully",
            count: result.rowCount,
            data: result.rows
        });

    } catch (error) {
        console.error("Get dashboard widgets error:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to retrieve dashboard widgets"
        });
    }
};

// Add a widget to a dashboard
const createDashboardWidget = async (req, res) => {
    try {
        const { dashboardId } = req.params;
        const {
            dataset_id,
            title,
            widget_type,
            configuration,
            position
        } = req.body;

        const hasAccess = await checkDashboardOwnership(dashboardId, req.user);

        if (!hasAccess) {
            return res.status(404).json({
                success: false,
                message: "Dashboard not found or you do not have permission to modify it"
            });
        }

        if (typeof title !== "string" || !title.trim() || title.trim().length > 150) {
            return res.status(400).json({
                success: false,
                message: "Widget title is required and must not exceed 150 characters"
            });
        }

        if (!ALLOWED_WIDGET_TYPES.includes(widget_type)) {
            return res.status(400).json({
                success: false,
                message: "Invalid widget type"
            });
        }

        if (
            configuration !== undefined &&
            (configuration === null || typeof configuration !== "object" || Array.isArray(configuration))
        ) {
            return res.status(400).json({
                success: false,
                message: "Configuration must be a JSON object"
            });
        }

        if (
            dataset_id !== undefined &&
            dataset_id !== null &&
            (typeof dataset_id !== "string" ||
                !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(dataset_id))
        ) {
            return res.status(400).json({
                success: false,
                message: "dataset_id must be a valid UUID or null"
            });
        }

        if (position !== undefined && (!Number.isInteger(position) || position < 0)) {
            return res.status(400).json({
                success: false,
                message: "Position must be a non-negative integer"
            });
        }

        const result = await pool.query(
            `INSERT INTO dashboard_widgets
                (dashboard_id, dataset_id, title, widget_type, configuration, position)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [
                dashboardId,
                dataset_id ?? null,
                title.trim(),
                widget_type,
                JSON.stringify(configuration ?? {}),
                position ?? 0
            ]
        );

        res.status(201).json({
            success: true,
            message: "Dashboard widget created successfully",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Create dashboard widget error:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to create dashboard widget"
        });
    }
};

// Update an existing widget
const updateDashboardWidget = async (req, res) => {
    try {
        const { dashboardId, widgetId } = req.params;
        const {
            dataset_id,
            title,
            widget_type,
            configuration,
            position
        } = req.body;

        const hasAccess = await checkDashboardOwnership(dashboardId, req.user);

        if (!hasAccess) {
            return res.status(404).json({
                success: false,
                message: "Dashboard not found or you do not have permission to modify it"
            });
        }

        const updates = [];
        const values = [];
        let index = 1;

        if (title !== undefined) {
            if (typeof title !== "string" || !title.trim() || title.trim().length > 150) {
                return res.status(400).json({
                    success: false,
                    message: "Widget title must be a non-empty string of at most 150 characters"
                });
            }
            updates.push(`title = $${index++}`);
            values.push(title.trim());
        }

        if (widget_type !== undefined) {
            if (!ALLOWED_WIDGET_TYPES.includes(widget_type)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid widget type"
                });
            }
            updates.push(`widget_type = $${index++}`);
            values.push(widget_type);
        }

        if (configuration !== undefined) {
            if (configuration === null || typeof configuration !== "object" || Array.isArray(configuration)) {
                return res.status(400).json({
                    success: false,
                    message: "Configuration must be a JSON object"
                });
            }
            updates.push(`configuration = $${index++}`);
            values.push(JSON.stringify(configuration));
        }

        if (dataset_id !== undefined) {
            if (
                dataset_id !== null &&
                (typeof dataset_id !== "string" ||
                    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(dataset_id))
            ) {
                return res.status(400).json({
                    success: false,
                    message: "dataset_id must be a valid UUID or null"
                });
            }
            updates.push(`dataset_id = $${index++}`);
            values.push(dataset_id);
        }

        if (position !== undefined) {
            if (!Number.isInteger(position) || position < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Position must be a non-negative integer"
                });
            }
            updates.push(`position = $${index++}`);
            values.push(position);
        }

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Provide at least one field to update"
            });
        }

        values.push(widgetId, dashboardId);

        const result = await pool.query(
            `UPDATE dashboard_widgets
             SET ${updates.join(", ")}
             WHERE id = $${index++}
               AND dashboard_id = $${index}
             RETURNING *`,
            values
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Widget not found in this dashboard"
            });
        }

        res.status(200).json({
            success: true,
            message: "Dashboard widget updated successfully",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Update dashboard widget error:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to update dashboard widget"
        });
    }
};

// Delete a widget
const deleteDashboardWidget = async (req, res) => {
    try {
        const { dashboardId, widgetId } = req.params;

        const hasAccess = await checkDashboardOwnership(dashboardId, req.user);

        if (!hasAccess) {
            return res.status(404).json({
                success: false,
                message: "Dashboard not found or you do not have permission to modify it"
            });
        }

        const result = await pool.query(
            `DELETE FROM dashboard_widgets
             WHERE id = $1 AND dashboard_id = $2
             RETURNING id, title`,
            [widgetId, dashboardId]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Widget not found in this dashboard"
            });
        }

        res.status(200).json({
            success: true,
            message: "Dashboard widget deleted successfully",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Delete dashboard widget error:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to delete dashboard widget"
        });
    }
};

module.exports = {
    getDashboardWidgets,
    createDashboardWidget,
    updateDashboardWidget,
    deleteDashboardWidget
};
