const fs = require("fs");
const path = require("path");
const { parse } = require("csv-parse/sync");
const ExcelJS = require("exceljs");

const parseCSV = (filePath) => {
    const content = fs.readFileSync(filePath, "utf8");

    const records = parse(content, {
        bom: true,
        skip_empty_lines: true,
        relax_column_count: false,
        trim: true
    });

    if (records.length < 2) {
        throw new Error("CSV must contain headers and at least one data row");
    }

    const headers = records[0].map((header) => String(header).trim());

    if (headers.some((header) => !header)) {
        throw new Error("CSV contains an empty column header");
    }

    if (new Set(headers).size !== headers.length) {
        throw new Error("CSV contains duplicate column headers");
    }

    const rows = records.slice(1).map((row) => {
        const record = {};

        headers.forEach((header, index) => {
            record[header] = row[index];
        });

        return record;
    });

    return {
        headers,
        rowCount: rows.length,
        columnCount: headers.length,
        rows,
        preview: rows.slice(0, 10)
    };
};

const parseExcel = async (filePath) => {
    const workbook = new ExcelJS.Workbook();

    await workbook.xlsx.readFile(filePath);

    const worksheet = workbook.worksheets[0];

    if (!worksheet || worksheet.rowCount < 2) {
        throw new Error("Excel file must contain headers and at least one data row");
    }

    const headerRow = worksheet.getRow(1);
    const headers = [];

    headerRow.eachCell({ includeEmpty: true }, (cell, columnNumber) => {
        headers[columnNumber - 1] = String(cell.value ?? "").trim();
    });

    if (
        headers.length === 0 ||
        headers.some((header) => !header)
    ) {
        throw new Error("Excel file contains an empty column header");
    }

    if (new Set(headers).size !== headers.length) {
        throw new Error("Excel file contains duplicate column headers");
    }

    const rows = [];

    worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
        if (rowNumber === 1) return;

        const record = {};

        headers.forEach((header, index) => {
            const cell = row.getCell(index + 1);
            let value = cell.value;

            if (value && typeof value === "object") {
                if ("result" in value) {
                    value = value.result;
                } else if (Array.isArray(value.richText)) {
                    value = value.richText.map((part) => part.text).join("");
                } else if (value.text !== undefined) {
                    value = value.text;
                }
            }

            record[header] = value ?? null;
        });

        if (Object.values(record).some((value) => value !== null && value !== "")) {
            rows.push(record);
        }
    });

    if (rows.length === 0) {
        throw new Error("Excel file contains no data rows");
    }

    return {
        headers,
        rowCount: rows.length,
        columnCount: headers.length,
        rows,
        preview: rows.slice(0, 10)
    };
};

const parseDatasetFile = async (filePath) => {
    const extension = path.extname(filePath).toLowerCase();

    if (extension === ".csv") {
        return parseCSV(filePath);
    }

    if (extension === ".xlsx") {
        return await parseExcel(filePath);
    }

    throw new Error("Unsupported file format. Only CSV and XLSX are supported.");
};

module.exports = { parseDatasetFile };