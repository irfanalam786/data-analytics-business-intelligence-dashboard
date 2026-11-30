
const pool = require("../config/db");
const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");
const ExcelJS = require("exceljs");

const REPORT_DIR = path.join(__dirname, "../reports/generated");

const getAllReports = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                r.id,
                r.name,
                r.report_type,
                r.dashboard_id,
                r.generated_by,
                r.generated_at,
                d.name AS dashboard_name
             FROM reports r
             LEFT JOIN dashboards d ON d.id = r.dashboard_id
             WHERE (
                 r.generated_by = $1
                 OR $2 = 'admin'
             )
             ORDER BY r.generated_at DESC`,
            [req.user.id, req.user.role]
        );

        res.status(200).json({
            success: true,
            count: result.rowCount,
            data: result.rows
        });
    } catch (error) {
        console.error("Get reports error:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to retrieve reports"
        });
    }
};

const generateReport = async (req, res) => {
    let filePath;

    try {
        const { name, report_type, dashboard_id } = req.body;

        const allowedTypes = ["pdf", "csv", "excel"];

        if (!name || typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Report name is required"
            });
        }

        if (name.trim().length > 150) {
            return res.status(400).json({
                success: false,
                message: "Report name cannot exceed 150 characters"
            });
        }

        if (!allowedTypes.includes(report_type)) {
            return res.status(400).json({
                success: false,
                message: "Report type must be pdf, csv, or excel"
            });
        }

        let dashboard = null;
        let reportData = [];

        if (dashboard_id) {
            const dashboardResult = await pool.query(
                `SELECT id, name, description
                 FROM dashboards
                 WHERE id = $1
                 AND (
                     created_by = $2
                     OR is_public = TRUE
                     OR $3 = 'admin'
                 )`,
                [dashboard_id, req.user.id, req.user.role]
            );

            if (dashboardResult.rowCount === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Dashboard not found or access denied"
                });
            }

            dashboard = dashboardResult.rows[0];

            const widgetsResult = await pool.query(
                `SELECT
                    w.id,
                    w.title,
                    w.widget_type,
                    w.configuration,
                    ds.name AS dataset_name
                 FROM dashboard_widgets w
                 LEFT JOIN datasets ds ON ds.id = w.dataset_id
                 WHERE w.dashboard_id = $1
                 ORDER BY w.position ASC`,
                [dashboard_id]
            );

            reportData = widgetsResult.rows;
        }

        fs.mkdirSync(REPORT_DIR, { recursive: true });

        const safeName = name.trim()
            .replace(/[^a-zA-Z0-9_-]/g, "_")
            .slice(0, 80);

        const fileName =
            `${Date.now()}_${safeName}.${report_type === "excel" ? "xlsx" : report_type}`;

        filePath = path.join(REPORT_DIR, fileName);

        if (report_type === "csv") {
            const rows = [
                ["Report Name", name.trim()],
                ["Generated At", new Date().toISOString()],
                ["Dashboard", dashboard?.name || "All dashboards"],
                [],
                ["Widget Title", "Widget Type", "Dataset", "Configuration"]
            ];

            for (const item of reportData) {
                rows.push([
                    item.title,
                    item.widget_type,
                    item.dataset_name || "",
                    JSON.stringify(item.configuration || {})
                ]);
            }

            const csvEscape = (value) =>
                `"${String(value ?? "").replace(/"/g, '""')}"`;

            const csvContent = rows
                .map((row) => row.map(csvEscape).join(","))
                .join("\n");

            fs.writeFileSync(filePath, "\uFEFF" + csvContent, "utf8");
        }

        if (report_type === "excel") {
            const workbook = new ExcelJS.Workbook();
            const sheet = workbook.addWorksheet("Report");

            sheet.addRow(["Report Name", name.trim()]);
            sheet.addRow(["Generated At", new Date().toISOString()]);
            sheet.addRow(["Dashboard", dashboard?.name || "All dashboards"]);
            sheet.addRow([]);

            sheet.addRow([
                "Widget Title",
                "Widget Type",
                "Dataset",
                "Configuration"
            ]);

            for (const item of reportData) {
                sheet.addRow([
                    item.title,
                    item.widget_type,
                    item.dataset_name || "",
                    JSON.stringify(item.configuration || {})
                ]);
            }

            sheet.columns.forEach((column) => {
                column.width = 25;
            });

            sheet.getRow(5).font = { bold: true };

            await workbook.xlsx.writeFile(filePath);
        }

        if (report_type === "pdf") {
            await new Promise((resolve, reject) => {
                const doc = new PDFDocument({ margin: 50 });
                const stream = fs.createWriteStream(filePath);

                stream.on("finish", resolve);
                stream.on("error", reject);
                doc.on("error", reject);

                doc.pipe(stream);

                doc.fontSize(20).text(name.trim(), { underline: true });
                doc.moveDown();
                doc.fontSize(10).text(
                    `Generated: ${new Date().toLocaleString()}`
                );
                doc.text(`Dashboard: ${dashboard?.name || "All dashboards"}`);
                doc.moveDown();

                if (reportData.length === 0) {
                    doc.fontSize(12).text(
                        "No dashboard widgets were available for this report."
                    );
                } else {
                    for (const item of reportData) {
                        doc.fontSize(13).text(item.title || "Untitled Widget");
                        doc.fontSize(10).text(`Type: ${item.widget_type}`);
                        doc.text(`Dataset: ${item.dataset_name || "Not linked"}`);
                        doc.text(
                            `Configuration: ${JSON.stringify(item.configuration || {})}`
                        );
                        doc.moveDown();
                    }
                }

                doc.end();
            });
        }

        const databasePath = path.relative(
            path.join(__dirname, ".."),
            filePath
        );

        const result = await pool.query(
            `INSERT INTO reports
                (name, report_type, file_path, dashboard_id, generated_by)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, name, report_type, dashboard_id, generated_by, generated_at`,
            [
                name.trim(),
                report_type,
                databasePath,
                dashboard_id || null,
                req.user.id
            ]
        );

        res.status(201).json({
            success: true,
            message: "Report generated successfully",
            data: result.rows[0]
        });

    } catch (error) {
        if (filePath && fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        console.error("Report generation error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to generate report"
        });
    }
};

const downloadReport = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, name, report_type, file_path
             FROM reports
             WHERE id = $1
             AND (
                 generated_by = $2
                 OR $3 = 'admin'
             )`,
            [req.params.id, req.user.id, req.user.role]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Report not found or access denied"
            });
        }

        const report = result.rows[0];
        const absolutePath = path.resolve(
            __dirname,
            "..",
            report.file_path
        );

        if (
            !absolutePath.startsWith(REPORT_DIR + path.sep) ||
            !fs.existsSync(absolutePath)
        ) {
            return res.status(404).json({
                success: false,
                message: "Report file not found"
            });
        }

        const extension =
            report.report_type === "excel" ? "xlsx" : report.report_type;

        const contentTypes = {
            pdf: "application/pdf",
            csv: "text/csv",
            excel: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        };

        res.download(
            absolutePath,
            `${report.name}.${extension}`,
            { headers: { "Content-Type": contentTypes[report.report_type] } }
        );

    } catch (error) {
        console.error("Report download error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to download report"
        });
    }
};

const deleteReport = async (req, res) => {
    try {
        const result = await pool.query(
            `DELETE FROM reports
             WHERE id = $1
             AND (
                 generated_by = $2
                 OR $3 = 'admin'
             )
             RETURNING id, name, file_path`,
            [req.params.id, req.user.id, req.user.role]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Report not found or access denied"
            });
        }

        const absolutePath = path.resolve(
            __dirname,
            "..",
            result.rows[0].file_path || ""
        );

        if (
            result.rows[0].file_path &&
            absolutePath.startsWith(REPORT_DIR + path.sep) &&
            fs.existsSync(absolutePath)
        ) {
            fs.unlinkSync(absolutePath);
        }

        res.status(200).json({
            success: true,
            message: "Report deleted successfully",
            data: {
                id: result.rows[0].id,
                name: result.rows[0].name
            }
        });

    } catch (error) {
        console.error("Report deletion error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to delete report"
        });
    }
};

module.exports = {
    getAllReports,
    generateReport,
    downloadReport,
    deleteReport
};
