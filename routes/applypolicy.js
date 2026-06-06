const express = require("express");
const router = express.Router();

router.post("/", (req, res) => {

    const { customerName, policyName } = req.body;

    res.json({
        message: "Policy Applied Successfully",
        customerName,
        policyName
    });

});

module.exports = router;