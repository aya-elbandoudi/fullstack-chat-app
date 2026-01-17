import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import { createStory, getStories, getUserStories, deleteStory } from "../controllers/story.controller.js";

const router = express.Router();

router.post("/create", protectRoute, createStory);
router.get("/", protectRoute, getStories);
router.get("/user/my-stories", protectRoute, getUserStories);
router.delete("/:storyId", protectRoute, deleteStory);

export default router;
