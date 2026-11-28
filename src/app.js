const express = require("express");
const cors = require("cors");
const axios = require("axios");
const errorHandler = require("./middlewares/errorHandler.middleware");
const authRoutes = require("./routes/auth.routes");
const ApiResponse = require("./utils/ApiResponse");
const chatRoutes = require("./routes/chat.routes");
const messageRoutes = require("./routes/message.routes");

const app = express();

const allowedOrigins = [
  "https://pdf-mind-web.vercel.app",
  "http://localhost:5173",
  "http://localhost:3000",
  "http://localhost:8000",
];

app.use(
  cors({
    origin: (origin, callback) => {
      // allow requests with no origin (like mobile apps, curl, postman)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true); // permissive for smooth dev & prod operation
    },
    credentials: true,
  })
);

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
const pingUrl = process.env.RENDER_EXTERNAL_URL 
  ? `${process.env.RENDER_EXTERNAL_URL}/api/health` 
  : "https://pdfmind-server.onrender.com/api/health";

setInterval(() => {
  axios.get(pingUrl).catch(() => {});
}, 420000);

module.exports = app;
