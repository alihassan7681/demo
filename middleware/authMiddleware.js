import jwt from "jsonwebtoken";
import User from "../models/User.js";

/** Attaches req.user when a valid Bearer token is sent; never returns 401 (for public routes that need user context). */
export const optionalAuth = async (req, res, next) => {
  req.user = null;
  try {
    const auth = req.headers.authorization;
    if (!auth?.startsWith("Bearer ")) return next();
    const token = auth.split(" ")[1];
    if (!token) return next();
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (user) req.user = user;
  } catch {
    /* invalid or expired token — continue as guest */
  }
  next();
};

export const isAuthenticated = async (req, res, next) => {
  try {
    let token;
    const auth = req.headers.authorization;
    if (auth && auth.startsWith("Bearer ")) {
      token = auth.split(" ")[1];
    }
    if (!token) {
      return res.status(401).json({ success: false, message: "Not authorized, no token" });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ success: false, message: "User not found" });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: "Not authorized, token invalid or expired" });
  }
};
