const express = require("express");
const router = express.Router();

router.get("/", (req, res) => {

    res.json({

        payments: [
            {
                customer: "Ravi",
                amount: 5000
            }
        ]

    });

});

module.exports = router;