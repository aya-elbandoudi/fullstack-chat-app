import Story from "../models/story.model.js";
import User from "../models/user.model.js";

export const createStory = async (req, res) => {
  try {
    const { content, type } = req.body;
    const userId = req.user._id;

    if (!content) {
      return res.status(400).json({ message: "Content is required" });
    }

    // Stories expire in 24 hours
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const newStory = new Story({
      userId,
      content,
      type: type || "image",
      expiresAt,
    });

    await newStory.save();
    await newStory.populate("userId", "fullName profilePic");

    res.status(201).json(newStory);
  } catch (error) {
    console.error("Error in createStory:", error.message);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getStories = async (req, res) => {
  try {
    const userId = req.user._id;

    // Get all non-expired stories from other users
    const stories = await Story.find({
      userId: { $ne: userId },
      expiresAt: { $gt: new Date() },
    })
      .populate("userId", "fullName profilePic")
      .sort({ createdAt: -1 });

    res.status(200).json(stories);
  } catch (error) {
    console.error("Error in getStories:", error.message);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getUserStories = async (req, res) => {
  try {
    const userId = req.user._id;

    // Get all non-expired stories from current user
    const stories = await Story.find({
      userId,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    res.status(200).json(stories);
  } catch (error) {
    console.error("Error in getUserStories:", error.message);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const deleteStory = async (req, res) => {
  try {
    const { storyId } = req.params;
    const userId = req.user._id;

    const story = await Story.findById(storyId);

    if (!story) {
      return res.status(404).json({ message: "Story not found" });
    }

    // Only allow user who created the story to delete it
    if (story.userId.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Not authorized to delete this story" });
    }

    await Story.findByIdAndDelete(storyId);

    res.status(200).json({ message: "Story deleted successfully" });
  } catch (error) {
    console.error("Error in deleteStory:", error.message);
    res.status(500).json({ message: "Internal server error" });
  }
};
