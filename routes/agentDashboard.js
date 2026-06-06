const express = require("express");

const router = express.Router();

router.get("/", (req, res) => {

    res.json({

        message: "Agent Dashboard",

        features: [

            "Add Insurance Policy",
            "Update Insurance Policy",
            "Manage Customer Claims",
            "Manage Payment Records"

        ],

        claims: [

            {
                customer: "Ravi",
                status: "Approved"
            },

            {
                customer: "Krish",
                status: "Pending"
            }

        ],

        payments: [

            {
                customer: "Ravi",
                amount: 5000
            },

            {
                customer: "Krish",
                amount: 7000
            }

        ]

    });

});

module.exports = router;