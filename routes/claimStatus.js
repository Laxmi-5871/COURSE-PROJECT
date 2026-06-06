const express = require("express");
const router = express.Router();

router.get("/:id", (req, res) => {

    res.json({
        customerId: req.params.id,
        claimStatus: "Approved"
    });

});

module.exports = router;