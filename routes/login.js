const express = require("express");
const router = express.Router();
const mysql = require("mysql2");

// DB Connection (you can also move this to db.js if you want)
const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "insurance_new"
});

// LOGIN API
router.post("/", (req, res) => {

    const { email, password, role } = req.body;

    // validation
    if (!email || !password || !role) {
        return res.status(400).json({
            message: "All fields are required"
        });
    }

    const sql = `
        SELECT id, email, role 
        FROM users 
        WHERE email = ? AND password = ? AND role = ?
    `;

    db.query(sql, [email, password, role], (err, result) => {

        if (err) {
            console.log(err);
            return res.status(500).json({
                message: "Database error"
            });
        }

        if (result.length > 0) {

            const user = result[0];

            return res.json({
                message: "Login Successful",
                user: {
                    id: user.id,
                    email: user.email,
                    role: user.role
                }
            });

        } else {
            return res.status(401).json({
                message: "Invalid email, password or role"
            });
        }
    });
});

module.exports = router;