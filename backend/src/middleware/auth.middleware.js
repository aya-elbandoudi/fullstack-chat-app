import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

export const protectRoute = async (req, res, next) => {
  try {
    console.log("[AUTH MIDDLEWARE] Checking authentication...");
    const token = req.cookies.jwt;

    if (!token) {
      console.log("[AUTH MIDDLEWARE] No token provided");
      return res.status(401).json({ message: "Unauthorized - No Token Provided" });
    }

    console.log("[AUTH MIDDLEWARE] Token found, verifying...");
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded) {
      console.log("[AUTH MIDDLEWARE] Invalid token");
      return res.status(401).json({ message: "Unauthorized - Invalid Token" });
    }

    console.log("[AUTH MIDDLEWARE] Token valid, finding user:", decoded.userId);
    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
      console.log("[AUTH MIDDLEWARE] User not found:", decoded.userId);
      return res.status(404).json({ message: "User not found" });
    }

    console.log("[AUTH MIDDLEWARE] User authenticated:", user._id);
    req.user = user;

    next();
  } catch (error) {
    console.error("[AUTH MIDDLEWARE] Error:", error.message);
    console.error("[AUTH MIDDLEWARE] Stack:", error.stack);
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
};
