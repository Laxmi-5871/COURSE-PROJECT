const express = require("express");

const router = express.Router();

router.get("/", (req, res) => {

    res.json({
        message: "Insurance Policy Management System"
    });

});

module.exports = router;