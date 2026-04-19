const express = require("express");
const cors = require("cors");
const errorHandler = require("./middlewares/errorHandler.middleware");
const authRoutes = require("./routes/auth.routes");
const ApiResponse = require("./utils/ApiResponse");
const chatRoutes = require("./routes/chat.routes");
const messageRoutes = require("./routes/message.routes");

const app = express();

app.use(cors({ origin: "https://pdf-mind-web.vercel.app", credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/chats", chatRoutes);
app.use("/api/chats/:chatId/messages", messageRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json(new ApiResponse(200, "Server is running"));
});

// 404 handler — must be before errorHandler
app.use((req, res, next) => {
  const ApiError = require("./utils/ApiError");
  next(new ApiError(404, `Route ${req.originalUrl} not found`));
});

// Global error handler — must be last
app.use(errorHandler);

// Keep Render alive on production
if (1 == 1) {
  setInterval(() => {
    axios.get("https://hunggrill-backend.onrender.com/").catch(() => {});
  }, 420000);
} else {
  console.log("Not keeping server alive in non-production environment");
}

module.exports = app;
