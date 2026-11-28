const express = require("express");
const { register, login, guestLogin, getMe } = require("../controllers/auth.controller");
const protect = require("../middlewares/auth.middleware");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/guest", guestLogin);
router.get("/me", protect, getMe);

module.exports = router;
