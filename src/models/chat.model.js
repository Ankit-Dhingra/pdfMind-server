const mongoose = require("mongoose");

const chatSchema = new mongoose.Schema(
  {
    _id: { type: String }, // use chatId as _id for easy lookup
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    pdfName: {
      type: String,
      required: true,
    },
    pdfPath: {
      type: String, // local file path for now
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Chat", chatSchema);