const express = require("express");
const protect = require("../middlewares/auth.middleware");
const upload = require("../middlewares/upload.middleware");
const { uploadPDF, getUserChats, getChatMessages, deleteChat } = require("../controllers/chat.controller");

const router = express.Router();

router.use(protect); // all chat routes are protected

router.post("/upload", upload.single("pdf"), uploadPDF);
router.get("/", getUserChats);
router.get("/:chatId", getChatMessages);
router.delete("/:chatId", deleteChat);

module.exports = router;