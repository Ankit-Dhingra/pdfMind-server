const express = require("express");
const protect = require("../middlewares/auth.middleware");
const { askQuestion } = require("../controllers/message.controller");

const router = express.Router({ mergeParams: true });

router.use(protect);
router.post("/ask", askQuestion);

module.exports = router;