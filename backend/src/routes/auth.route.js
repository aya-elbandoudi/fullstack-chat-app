import express from "express";
import { checkAuth, login, logout, signup, updateProfile, togglePinContact } from "../controllers/auth.controller.js";
import { protectRoute } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);

// Test endpoint to verify server is working
router.get("/test", (req, res) => {
  console.log("Test endpoint called");
  res.json({ message: "Server is working!", timestamp: new Date() });
});

router.put("/update-profile", protectRoute, updateProfile);

router.get("/check", protectRoute, checkAuth);
router.post("/toggle-pin-contact", protectRoute, togglePinContact);

export default router;
