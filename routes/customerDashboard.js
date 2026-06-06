const express = require("express");
const router = express.Router();

router.get("/", (req, res) => {

    res.json({
        message: "Welcome Customer Dashboard"
    });

});

module.exports = router;