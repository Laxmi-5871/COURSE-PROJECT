const express = require("express");

const router = express.Router();

const db = require("../config/db");


// ADD POLICY

router.post("/", (req, res) => {

    const {

        policy_name,
        premium

    } = req.body;

    const sql =

    `
    INSERT INTO policies
    (policy_name, premium)

    VALUES (?, ?)
    `;

    db.query(

        sql,

        [policy_name, premium],

        (err, result) => {

            if(err){

                return res.json({
                    message: "Database Error"
                });

            }

            res.json({
                message: "Policy Added Successfully"
            });

        }

    );

});


// GET ALL POLICIES

router.get("/", (req, res) => {

    db.query(

        "SELECT * FROM policies",

        (err, result) => {

            if(err){

                return res.json({
                    message: "Database Error"
                });

            }

            res.json(result);

        }

    );

});

module.exports = router;