const express = require("express");
const router = express.Router();
const db = require("../config/db");

// ======================
// GET ALL POLICIES
// ======================
router.get("/", (req, res) => {

    const sql = "SELECT * FROM policies";

    db.query(sql, (err, result) => {

        if (err) {
            console.log(err);
            return res.status(500).json({
                message: "Database Error"
            });
        }

        res.json(result);
    });
});

// ======================
// ADD POLICY
// ======================
router.post("/add-policy", (req, res) => {

    const {
        policy_name,
        policy_type,
        premium,
        coverage
    } = req.body;

    const sql = `
        INSERT INTO policies
        (policy_name, policy_type, premium, coverage)
        VALUES (?, ?, ?, ?)
    `;

    db.query(
        sql,
        [
            policy_name,
            policy_type,
            premium,
            coverage
        ],
        (err, result) => {

            if (err) {
                console.log(err);
                return res.status(500).json({
                    message: "Database Error"
                });
            }

            res.json({
                message: "Policy Added Successfully",
                policyId: result.insertId
            });
        }
    );
});

// ======================
// GET SINGLE POLICY
// ======================
router.get("/:id", (req, res) => {

    const id = req.params.id;

    db.query(
        "SELECT * FROM policies WHERE id=?",
        [id],
        (err, result) => {

            if (err) {
                console.log(err);
                return res.status(500).json({
                    message: "Database Error"
                });
            }

            res.json(result);
        }
    );
});

// ======================
// UPDATE POLICY
// ======================
router.put("/update-policy/:id", (req, res) => {

    const id = req.params.id;

    const {
        policy_name,
        policy_type,
        premium,
        coverage
    } = req.body;

    const sql = `
        UPDATE policies
        SET
        policy_name=?,
        policy_type=?,
        premium=?,
        coverage=?
        WHERE id=?
    `;

    db.query(
        sql,
        [
            policy_name,
            policy_type,
            premium,
            coverage,
            id
        ],
        (err, result) => {

            if (err) {
                console.log(err);
                return res.status(500).json({
                    message: "Database Error"
                });
            }

            res.json({
                message: "Policy Updated Successfully"
            });
        }
    );
});

// ======================
// DELETE POLICY
// ======================
router.delete("/delete-policy/:id", (req, res) => {

    const id = req.params.id;

    db.query(
        "DELETE FROM policies WHERE id=?",
        [id],
        (err, result) => {

            if (err) {
                console.log(err);
                return res.status(500).json({
                    message: "Database Error"
                });
            }

            res.json({
                message: "Policy Deleted Successfully"
            });
        }
    );
});

module.exports = router;