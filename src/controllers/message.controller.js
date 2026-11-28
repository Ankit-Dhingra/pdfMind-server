const Message = require("../models/message.model");
const Chat = require("../models/chat.model");
const { getEmbedding } = require("../services/embedding.service");
const { querySimilar } = require("../services/pinecone.service");
const { chatStream } = require("../services/groq.service");
const { buildPrompt } = require("../utils/promptBuilder");
const ApiError = require("../utils/ApiError");

const askQuestion = async (req, res, next) => {
  try {
    const { chatId } = req.params;
    const { question } = req.body;

    if (!question || !question.trim()) {
      return next(new ApiError(400, "Question is required"));
    }

    // Verify chat belongs to user
    const chat = await Chat.findOne({ _id: chatId, userId: req.user._id });
    if (!chat) return next(new ApiError(404, "Chat not found"));

    // Guest rate limit: Guests can ask at most 2 questions
    if (req.user.isGuest) {
      const userQuestionsCount = await Message.countDocuments({ chatId, role: "user" });
      if (userQuestionsCount >= 2) {
        return next(
          new ApiError(
            403,
            "Demo limit reached: Guests are limited to 2 questions. Please sign in or create a free account to continue chatting!"
          )
        );
      }
    }

    // 1. Embed the question
    const questionEmbedding = await getEmbedding(question);

    // 2. Query Pinecone — strict filter by chatId
    const similarChunks = await querySimilar(questionEmbedding, chatId, 5);

    // 3. Fetch last 6 messages for memory
    const chatHistory = await Message.find({ chatId })
      .sort({ createdAt: -1 })
      .limit(6)
      .lean();
    chatHistory.reverse();

    // 4. Build prompt
    const { systemPrompt, historyMessages, userPrompt } = buildPrompt(
      similarChunks || [],
      question,
      chatHistory,
    );

    // 5. Save user message to DB
    await Message.create({ chatId, role: "user", content: question });

    // 6. Setup SSE headers for streaming
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    // 7. Stream response
    const messages = [
      { role: "system", content: systemPrompt },
      ...historyMessages, // previous Q&A pairs only
      { role: "user", content: userPrompt }, // current question with context
    ];

    chatStream(
      messages,
      (chunk) => {
        if (!res.writableEnded) {
          res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
        }
      },
      async (fullResponse) => {
        try {
          // Save complete assistant message to DB
          await Message.create({
            chatId,
            role: "assistant",
            content: fullResponse,
          });
        } catch (saveErr) {
          console.error("Failed to save assistant message:", saveErr);
        }

        if (!res.writableEnded) {
          // Signal stream end
          res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
          res.end();
        }
      },
    ).catch((err) => {
      console.error("chatStream error:", err);
      if (!res.headersSent) {
        return next(new ApiError(500, "Failed to stream answer"));
      }
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify({ chunk: "\n\n[Error generating response. Please try again.]" })}\n\n`);
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        res.end();
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { askQuestion };
