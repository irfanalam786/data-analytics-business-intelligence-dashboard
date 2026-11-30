
const readline = require("readline");
const bcrypt = require("bcryptjs");
const pool = require("../config/db");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const ask = (question) => {
    return new Promise((resolve) => {
        rl.question(question, resolve);
    });
};

const createAdmin = async () => {
    try {
        const existingAdmin = await pool.query(
            "SELECT id FROM users WHERE role = 'admin' LIMIT 1"
        );

        if (existingAdmin.rowCount > 0) {
            console.log("An administrator account already exists.");
            return;
        }

        const name = (await ask("Admin name: ")).trim();
        const email = (await ask("Admin email: ")).trim().toLowerCase();
        const password = await ask("Admin password (minimum 8 characters): ");

        if (!name || !email || !password) {
            console.log("All fields are required.");
            return;
        }

        if (name.length > 100) {
            console.log("Name must not exceed 100 characters.");
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            console.log("Please enter a valid email address.");
            return;
        }

        if (password.length < 8) {
            console.log("Password must be at least 8 characters.");
            return;
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const result = await pool.query(
            `INSERT INTO users (name, email, password_hash, role)
             VALUES ($1, $2, $3, 'admin')
             RETURNING id, name, email, role`,
            [name, email, passwordHash]
        );

        console.log("\nAdministrator created successfully.");
        console.log(result.rows[0]);

    } catch (error) {
        if (error.code === "23505") {
            console.log("This email address is already registered.");
        } else {
            console.error("Admin creation failed:", error.message);
        }
    } finally {
        rl.close();
        await pool.end();
    }
};

createAdmin();
