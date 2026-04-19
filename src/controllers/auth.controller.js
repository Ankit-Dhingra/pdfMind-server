const User = require("../models/user.model");
const jwt = require("jsonwebtoken");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return next(new ApiError(400, "Name, email, and password are required"));
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(new ApiError(409, "Email already registered"));
    }

    const user = await User.create({ name, email, password });
    const token = generateToken(user._id);

    return res.status(201).json(
      new ApiResponse(201, "User registered successfully", {
        token,
        user: { id: user._id, name: user.name, email: user.email },
      })
    );
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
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
        user: { id: user._id, name: user.name, email: user.email },
      })
    );
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    return res.status(200).json(
      new ApiResponse(200, "User fetched successfully", {
        user: { id: req.user._id, name: req.user.name, email: req.user.email },
      })
    );
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, getMe };