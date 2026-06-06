const express = require("express");
const router = express.Router();

router.put("/:id", (req, res) => {

    res.json({
        message: "Policy Updated Successfully",
        id: req.params.id
    });

});

module.exports = router;