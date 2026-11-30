
const jwt = require("jsonwebtoken");
const pool = require("../config/db");

// Verify JWT and authenticate the user
const protect = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !/^Bearer\s+\S+$/i.test(authHeader)) {
            return res.status(401).json({
                success: false,
                message: "Authentication required. Please provide a valid token."
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Confirm the user still exists and is active
        const result = await pool.query(
            `SELECT id, name, email, role, is_active
             FROM users
             WHERE id = $1`,
            [decoded.id]
        );

        if (result.rowCount === 0 || !result.rows[0].is_active) {
            return res.status(401).json({
                success: false,
                message: "User account not found or inactive"
            });
        }

        req.user = result.rows[0];

        next();

    } catch (error) {
        if (
            error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError"
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired token"
            });
        }

        console.error("Authentication middleware error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Authentication failed"
        });
    }
};

// Restrict access to specific roles
const authorize = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission to access this resource"
            });
        }

        next();
    };
};

module.exports = {
    protect,
    authorize
};
