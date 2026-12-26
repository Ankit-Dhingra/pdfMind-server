const User = require("../models/user.model");
const Chat = require("../models/chat.model");
const Message = require("../models/message.model");
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

// A JSON body can also hold objects like { "$ne": null }, which MongoDB would run as a query
const isText = (value) => typeof value === "string" && value.trim() !== "";

const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (![name, email, password].every(isText)) {
      return next(new ApiError(400, "Name, email, and password are required"));
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(new ApiError(409, "Email already registered"));
    }

    const user = await User.create({ name, email, password, isGuest: false });
    const token = generateToken(user._id);

    return res.status(201).json(
      new ApiResponse(201, "User registered successfully", {
        token,
        user: { id: user._id, name: user.name, email: user.email, isGuest: false },
      })
    );
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (![email, password].every(isText)) {
      return next(new ApiError(400, "Email and password are required"));
    }

    const user = await User.findOne({ email });
    if (!user) return next(new ApiError(401, "Invalid credentials"));

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return next(new ApiError(401, "Invalid credentials"));

    const token = generateToken(user._id);

    return res.status(200).json(
      new ApiResponse(200, "Login successful", {
        token,
        user: { id: user._id, name: user.name, email: user.email, isGuest: !!user.isGuest },
      })
    );
  } catch (error) {
    next(error);
  }
};

const guestLogin = async (req, res, next) => {
  try {
    const deviceId = isText(req.body?.deviceId) ? req.body.deviceId : "";
    // Derive device/client identifier from deviceId or client IP
    const clientIp = (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
    const clientDeviceId = deviceId || clientIp || `device_${uuidv4().slice(0, 12)}`;

    // Look for an existing guest with this deviceId
    let guestUser = await User.findOne({ deviceId: clientDeviceId, isGuest: true });

    if (!guestUser) {
      const guestUid = uuidv4().slice(0, 8);
      guestUser = await User.create({
        name: "Guest User",
        email: `guest_${guestUid}@pdfmind.demo`,
        password: uuidv4(),
        isGuest: true,
        deviceId: clientDeviceId,
      });
    }

    const token = generateToken(guestUser._id);

    // Compute current guest usage
    const pdfCount = await Chat.countDocuments({ userId: guestUser._id });
    let messageCount = 0;
    if (pdfCount > 0) {
      const userChats = await Chat.find({ userId: guestUser._id }).select("_id");
      const chatIds = userChats.map((c) => c._id);
      messageCount = await Message.countDocuments({ chatId: { $in: chatIds }, role: "user" });
    }

    return res.status(200).json(
      new ApiResponse(200, "Guest session active", {
        token,
        user: {
          id: guestUser._id,
          name: guestUser.name,
          email: guestUser.email,
          isGuest: true,
          usage: {
            pdfCount,
            maxPdfs: 1,
            messageCount,
            maxMessages: 2,
            limitReached: pdfCount >= 1 && messageCount >= 2,
          },
        },
      })
    );
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    let usage = null;
    if (req.user.isGuest) {
      const pdfCount = await Chat.countDocuments({ userId: req.user._id });
      let messageCount = 0;
      if (pdfCount > 0) {
        const userChats = await Chat.find({ userId: req.user._id }).select("_id");
        const chatIds = userChats.map((c) => c._id);
        messageCount = await Message.countDocuments({ chatId: { $in: chatIds }, role: "user" });
      }
      usage = {
        pdfCount,
        maxPdfs: 1,
        messageCount,
        maxMessages: 2,
        limitReached: pdfCount >= 1 && messageCount >= 2,
      };
    }

    return res.status(200).json(
      new ApiResponse(200, "User fetched successfully", {
        user: {
          id: req.user._id,
          name: req.user.name,
          email: req.user.email,
          isGuest: !!req.user.isGuest,
          usage,
        },
      })
    );
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, guestLogin, getMe };
