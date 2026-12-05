const express = require("express");
const { getActiveOffers } = require("../controllers/offerController");

const router = express.Router();

router.get("/", getActiveOffers);

module.exports = router;
