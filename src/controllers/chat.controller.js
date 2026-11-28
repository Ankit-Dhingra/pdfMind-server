const { v4: uuidv4 } = require("uuid");
const Chat = require("../models/chat.model");
const Message = require("../models/message.model");
const { parsePDF } = require("../services/pdf.service");
const { getEmbeddingsBatch } = require("../services/embedding.service");
const { upsertVectors } = require("../services/pinecone.service");
const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");
const { deleteByChat } = require("../services/pinecone.service");
const fs = require("fs");

const uploadPDF = async (req, res, next) => {
  try {
    if (!req.file) {
      return next(new ApiError(400, "PDF file is required"));
    }

    // Guest rate limit: Guests can upload at most 1 PDF
    if (req.user.isGuest) {
      const existingChatsCount = await Chat.countDocuments({ userId: req.user._id });
      if (existingChatsCount >= 1) {
        if (fs.existsSync(req.file.path)) {
          try { fs.unlinkSync(req.file.path); } catch (_) {}
        }
        return next(
          new ApiError(
            403,
            "Demo limit reached: Guests can upload 1 PDF. Please sign up or log in to upload unlimited documents!"
          )
        );
      }
    }

    const userId = req.user._id.toString();
    const chatId = uuidv4(); // unique chat id for Pinecone namespace/filter

    // 1. Parse PDF into chunks
    const chunks = await parsePDF(req.file.path);

    if (!chunks.length) {
      if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return next(new ApiError(400, "Could not extract text from PDF"));
    }

    // 2. Generate embeddings in batch
    const texts = chunks.map((c) => c.text);
    const embeddings = await getEmbeddingsBatch(texts);

    // 3. Build Pinecone vectors
    const vectors = chunks.map((chunk, i) => ({
      id: `${chatId}-${i}`,
      values: embeddings[i],
      metadata: {
        chatId,
        userId,
        text: chunk.text,
        pageNumber: chunk.pageNumber,
        startLine: chunk.startLine,
        endLine: chunk.endLine,
      },
    }));

    // 4. Upsert to Pinecone
    await upsertVectors(vectors);

    // 5. Save chat to MongoDB
    const chat = await Chat.create({
      _id: chatId,         // use chatId as MongoDB _id for easy lookup
      userId,
      pdfName: req.file.originalname,
      pdfPath: req.file.path,
    });

    // 6. Cleanup local file after processing
    if (fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    return res.status(201).json(
      new ApiResponse(201, "PDF uploaded and processed successfully", {
        chatId: chat._id,
        pdfName: chat.pdfName,
      })
    );
  } catch (error) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      try { fs.unlinkSync(req.file.path); } catch (_) {}
    }
    next(error);
  }
};

const getUserChats = async (req, res, next) => {
  try {
    const chats = await Chat.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .select("_id pdfName createdAt");

    return res.status(200).json(
      new ApiResponse(200, "Chats fetched successfully", { chats })
    );
  } catch (error) {
    next(error);
  }
};

const getChatMessages = async (req, res, next) => {
  try {
    const { chatId } = req.params;

    const chat = await Chat.findOne({ _id: chatId, userId: req.user._id });
    if (!chat) return next(new ApiError(404, "Chat not found"));

    const messages = await Message.find({ chatId }).sort({ createdAt: 1 });

    return res.status(200).json(
      new ApiResponse(200, "Messages fetched successfully", {
        chat: { id: chat._id, pdfName: chat.pdfName },
        messages,
      })
    );
  } catch (error) {
    next(error);
  }
};

const deleteChat = async (req, res, next) => {
  try {
    const { chatId } = req.params;

    const chat = await Chat.findOne({ _id: chatId, userId: req.user._id });
    if (!chat) return next(new ApiError(404, "Chat not found"));

    // 1. Delete vectors from Pinecone
    await deleteByChat(chatId);

    // 2. Delete messages from MongoDB
    await Message.deleteMany({ chatId });

    // 3. Delete PDF file from disk
    if (chat.pdfPath && fs.existsSync(chat.pdfPath)) {
      try { fs.unlinkSync(chat.pdfPath); } catch (_) {}
    }

    // 4. Delete chat from MongoDB
    await Chat.findByIdAndDelete(chatId);

    return res.status(200).json(
      new ApiResponse(200, "Chat deleted successfully")
    );
  } catch (error) {
    next(error);
  }
};

module.exports = { uploadPDF, getUserChats, getChatMessages, deleteChat };
