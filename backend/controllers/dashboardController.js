
const pool = require("../config/db");

// Get dashboard overview statistics
const getDashboardOverview = async (req, res) => {
    try {
        const query = `
            SELECT
                (SELECT COUNT(*) FROM users)::int AS total_users,
                (SELECT COUNT(*) FROM datasets)::int AS total_datasets,
                (SELECT COUNT(*) FROM dashboards)::int AS total_dashboards,
                (SELECT COUNT(*) FROM data_sources)::int AS total_data_sources,
                (SELECT COUNT(*) FROM kpi_definitions)::int AS total_kpis,
                (SELECT COUNT(*) FROM reports)::int AS total_reports
        `;

        const result = await pool.query(query);

        res.status(200).json({
            success: true,
            message: "Dashboard overview retrieved successfully",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Dashboard overview error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve dashboard overview"
        });
    }
};

// Get all dashboards accessible to the logged-in user
const getAllDashboards = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                id,
                name,
                description,
                layout_config,
                is_default,
                is_public,
                created_by,
                created_at,
                updated_at
             FROM dashboards
             WHERE (
                 created_by = $1
                 OR is_public = TRUE
                 OR $2 = 'admin'
             )
             ORDER BY created_at DESC`,
            [req.user.id, req.user.role]
        );

        res.status(200).json({
            success: true,
            message: "Dashboards retrieved successfully",
            count: result.rows.length,
            data: result.rows
        });

    } catch (error) {
        console.error("Get dashboards error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve dashboards"
        });
    }
};

// Get dashboard details and widgets
const getDashboardById = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const userRole = req.user.role;

        const dashboardQuery = `
            SELECT
                id,
                name,
                description,
                layout_config,
                is_default,
                is_public,
                created_by,
                created_at,
                updated_at
            FROM dashboards
            WHERE id = $1
              AND (
                  created_by = $2
                  OR is_public = TRUE
                  OR $3 = 'admin'
              )
        `;

        const dashboardResult = await pool.query(
            dashboardQuery,
            [id, userId, userRole]
        );

        if (dashboardResult.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Dashboard not found or you do not have permission to access it"
            });
        }

        const dashboard = dashboardResult.rows[0];

        const widgetsQuery = `
            SELECT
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
            LEFT JOIN datasets d
                ON w.dataset_id = d.id
            WHERE w.dashboard_id = $1
            ORDER BY w.position ASC, w.created_at ASC
        `;

        const widgetsResult = await pool.query(
            widgetsQuery,
            [id]
        );

        res.status(200).json({
            success: true,
            message: "Dashboard retrieved successfully",
            data: {
                ...dashboard,
                widgets: widgetsResult.rows
            }
        });

    } catch (error) {
        console.error("Get dashboard error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve dashboard"
        });
    }
};


// Create a new dashboard
const createDashboard = async (req, res) => {
    try {
        const {
            name,
            description,
            layout_config,
            is_default,
            is_public
        } = req.body;

        // Validate dashboard name
        if (
            typeof name !== "string" ||
            !name.trim() ||
            name.trim().length > 150
        ) {
            return res.status(400).json({
                success: false,
                message: "Dashboard name is required and must not exceed 150 characters"
            });
        }

        // Validate optional fields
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
            layout_config !== undefined &&
            (
                layout_config === null ||
                typeof layout_config !== "object" ||
                Array.isArray(layout_config)
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "layout_config must be a JSON object"
            });
        }

        if (
            is_default !== undefined &&
            typeof is_default !== "boolean"
        ) {
            return res.status(400).json({
                success: false,
                message: "is_default must be a boolean"
            });
        }

        if (
            is_public !== undefined &&
            typeof is_public !== "boolean"
        ) {
            return res.status(400).json({
                success: false,
                message: "is_public must be a boolean"
            });
        }

        const result = await pool.query(
            `INSERT INTO dashboards
                (name, description, layout_config, is_default, is_public, created_by)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING
                id, name, description, layout_config,
                is_default, is_public, created_by,
                created_at, updated_at`,
            [
                name.trim(),
                description || null,
                JSON.stringify(layout_config || {}),
                is_default ?? false,
                is_public ?? false,
                req.user.id
            ]
        );

        res.status(201).json({
            success: true,
            message: "Dashboard created successfully",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Create dashboard error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to create dashboard"
        });
    }
};


// Update an existing dashboard
const updateDashboard = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            name,
            description,
            layout_config,
            is_default,
            is_public
        } = req.body;

        // Validate dashboard name if provided
        if (
            name !== undefined &&
            (
                typeof name !== "string" ||
                !name.trim() ||
                name.trim().length > 150
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Dashboard name must not be empty and must not exceed 150 characters"
            });
        }

        // Validate description
        if (
            description !== undefined &&
            description !== null &&
            typeof description !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Description must be a string or null"
            });
        }

        // Validate layout configuration
        if (
            layout_config !== undefined &&
            (
                layout_config === null ||
                typeof layout_config !== "object" ||
                Array.isArray(layout_config)
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "layout_config must be a JSON object"
            });
        }

        // Validate boolean fields
        if (
            is_default !== undefined &&
            typeof is_default !== "boolean"
        ) {
            return res.status(400).json({
                success: false,
                message: "is_default must be a boolean"
            });
        }

        if (
            is_public !== undefined &&
            typeof is_public !== "boolean"
        ) {
            return res.status(400).json({
                success: false,
                message: "is_public must be a boolean"
            });
        }

        // Require at least one field to update
        if (
            name === undefined &&
            description === undefined &&
            layout_config === undefined &&
            is_default === undefined &&
            is_public === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "Provide at least one field to update"
            });
        }

        const result = await pool.query(
            `UPDATE dashboards
             SET
                name = COALESCE($1, name),
                description = CASE
                    WHEN $2 THEN $3
                    ELSE description
                END,
                layout_config = CASE
                    WHEN $4 THEN $5::jsonb
                    ELSE layout_config
                END,
                is_default = COALESCE($6, is_default),
                is_public = COALESCE($7, is_public),
                updated_at = CURRENT_TIMESTAMP
             WHERE id = $8
               AND (
                    created_by = $9
                    OR $10 = 'admin'
               )
             RETURNING
                id, name, description, layout_config,
                is_default, is_public, created_by,
                created_at, updated_at`,
            [
                name !== undefined ? name.trim() : null,
                description !== undefined,
                description ?? null,
                layout_config !== undefined,
                layout_config !== undefined
                    ? JSON.stringify(layout_config)
                    : null,
                is_default ?? null,
                is_public ?? null,
                id,
                req.user.id,
                req.user.role
            ]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Dashboard not found or you do not have permission to update it"
            });
        }

        res.status(200).json({
            success: true,
            message: "Dashboard updated successfully",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Update dashboard error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to update dashboard"
        });
    }
};

// Delete an existing dashboard
const deleteDashboard = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `DELETE FROM dashboards
             WHERE id = $1
               AND (
                    created_by = $2
                    OR $3 = 'admin'
               )
             RETURNING id, name`,
            [
                id,
                req.user.id,
                req.user.role
            ]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Dashboard not found or you do not have permission to delete it"
            });
        }

        res.status(200).json({
            success: true,
            message: "Dashboard deleted successfully",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Delete dashboard error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to delete dashboard"
        });
    }
};

// GET: Retrieve analytics summary for all widgets in a dashboard
const getDashboardAnalytics = async (req, res) => {
    try {
        const { id } = req.params;
        const user = req.user;

        // Check dashboard access
        const dashboardResult = await pool.query(
            `SELECT id, name, description, created_by, is_public
             FROM dashboards
             WHERE id = $1
             AND (
                 created_by = $2
                 OR is_public = TRUE
                 OR $3 = 'admin'
             )`,
            [id, user.id, user.role]
        );

        if (dashboardResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Dashboard not found or you do not have permission to access it"
            });
        }

        // Retrieve dashboard widgets and their datasets
        const widgetsResult = await pool.query(
            `SELECT
                w.id,
                w.title,
                w.widget_type,
                w.configuration,
                w.position,
                w.dataset_id,
                d.name AS dataset_name
             FROM dashboard_widgets w
             LEFT JOIN datasets d ON w.dataset_id = d.id
             WHERE w.dashboard_id = $1
             ORDER BY w.position ASC, w.created_at ASC`,
            [id]
        );

        const analytics = [];

        for (const widget of widgetsResult.rows) {
            const config = widget.configuration || {};
            const numericColumn = config.numericColumn;
            const groupBy = config.groupBy;
            const startDate = config.startDate;
            const endDate = config.endDate;

            // Widgets without a dataset or analysis configuration
            if (
                !widget.dataset_id ||
                typeof numericColumn !== "string" ||
                typeof groupBy !== "string" ||
                !numericColumn.trim() ||
                !groupBy.trim() ||
                numericColumn.length > 150 ||
                groupBy.length > 150 ||
                numericColumn === groupBy
            ) {
                analytics.push({
                    widget_id: widget.id,
                    title: widget.title,
                    widget_type: widget.widget_type,
                    dataset_name: widget.dataset_name,
                    analysis: null,
                    message: "Widget requires a dataset, numericColumn and groupBy configuration"
                });

                continue;
            }

            // Validate optional dates
            const isValidDate = (date) => {
                if (
                    typeof date !== "string" ||
                    !/^\d{4}-\d{2}-\d{2}$/.test(date)
                ) {
                    return false;
                }

                const parsed = new Date(`${date}T00:00:00Z`);

                return !Number.isNaN(parsed.getTime()) &&
                    parsed.toISOString().slice(0, 10) === date;
            };

            if (
                (startDate && !isValidDate(startDate)) ||
                (endDate && !isValidDate(endDate)) ||
                (startDate && endDate && startDate > endDate)
            ) {
                analytics.push({
                    widget_id: widget.id,
                    title: widget.title,
                    widget_type: widget.widget_type,
                    dataset_name: widget.dataset_name,
                    analysis: null,
                    message: "Widget contains an invalid date filter"
                });

                continue;
            }

            // Check dataset columns
            const columnResult = await pool.query(
                `SELECT row_data
                 FROM dataset_rows
                 WHERE dataset_id = $1
                 LIMIT 1`,
                [widget.dataset_id]
            );

            if (columnResult.rows.length === 0) {
                analytics.push({
                    widget_id: widget.id,
                    title: widget.title,
                    widget_type: widget.widget_type,
                    dataset_name: widget.dataset_name,
                    analysis: null,
                    message: "Dataset contains no imported records"
                });

                continue;
            }

            const availableColumns = Object.keys(
                columnResult.rows[0].row_data
            );

            if (
                !availableColumns.includes(numericColumn) ||
                !availableColumns.includes(groupBy)
            ) {
                analytics.push({
                    widget_id: widget.id,
                    title: widget.title,
                    widget_type: widget.widget_type,
                    dataset_name: widget.dataset_name,
                    analysis: null,
                    message: "Configured columns do not exist in the dataset",
                    available_columns: availableColumns
                });

                continue;
            }

            if (
                (startDate || endDate) &&
                !availableColumns.includes("Date")
            ) {
                analytics.push({
                    widget_id: widget.id,
                    title: widget.title,
                    widget_type: widget.widget_type,
                    dataset_name: widget.dataset_name,
                    analysis: null,
                    message: "Dataset does not contain a Date column"
                });

                continue;
            }

            // Build optional date filters
            const filters = ["dataset_id = $1"];
            const values = [widget.dataset_id];

            if (startDate) {
                values.push(startDate);
                filters.push(
                    `(row_data ->> 'Date') >= $${values.length}`
                );
            }

            if (endDate) {
                values.push(endDate);
                filters.push(
                    `(row_data ->> 'Date') <= $${values.length}`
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

            analytics.push({
                widget_id: widget.id,
                title: widget.title,
                widget_type: widget.widget_type,
                dataset_name: widget.dataset_name,
                analysis: {
                    numeric_column: numericColumn,
                    group_by: groupBy,
                    date_filter: {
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
        }

        res.status(200).json({
            success: true,
            message: "Dashboard analytics retrieved successfully",
            dashboard: dashboardResult.rows[0],
            widget_count: widgetsResult.rows.length,
            analytics
        });

    } catch (error) {
        console.error("Dashboard analytics error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve dashboard analytics"
        });
    }
};

module.exports = {
    getDashboardOverview,
    getAllDashboards,
    getDashboardById,
    getDashboardAnalytics,
    createDashboard,
    updateDashboard,
    deleteDashboard
};