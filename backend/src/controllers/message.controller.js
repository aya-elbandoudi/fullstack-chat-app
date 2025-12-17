import User from "../models/user.model.js";
import Message from "../models/message.model.js";

import cloudinary from "../lib/cloudinary.js";
import { getReceiverSocketId, io } from "../lib/socket.js";

export const getUsersForSidebar = async (req, res) => {
  try {
    const loggedInUserId = req.user._id;
    const filteredUsers = await User.find({ _id: { $ne: loggedInUserId } }).select("-password");

    res.status(200).json(filteredUsers);
  } catch (error) {
    console.error("Error in getUsersForSidebar: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getMessages = async (req, res) => {
  try {
    const { id: userToChatId } = req.params;
    const myId = req.user._id;

    const messages = await Message.find({
      $or: [
        { senderId: myId, receiverId: userToChatId },
        { senderId: userToChatId, receiverId: myId },
      ],
    });

    res.status(200).json(messages);
  } catch (error) {
    console.log("Error in getMessages controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { text, image } = req.body;
    const { id: receiverId } = req.params;
    const senderId = req.user._id;

    console.log("Request body size:", JSON.stringify(req.body).length, "bytes");
    console.log("Has text:", !!text, "Has image:", !!image);

    let imageUrl = null;
    
    if (image) {
      console.log("Image data length:", image.length, "bytes");
      console.log("Image starts with:", image.substring(0, 50));
      
      // Check if Cloudinary is configured
      const hasCloudinaryConfig = process.env.CLOUDINARY_CLOUD_NAME && 
                                  process.env.CLOUDINARY_API_KEY && 
                                  process.env.CLOUDINARY_API_SECRET &&
                                  process.env.CLOUDINARY_CLOUD_NAME !== 'your_cloud_name_here';
      
      if (hasCloudinaryConfig) {
        // Use Cloudinary if configured
        try {
          console.log("Uploading image to Cloudinary...");
          const uploadResponse = await cloudinary.uploader.upload(image);
          imageUrl = uploadResponse.secure_url;
          console.log("Image uploaded successfully to Cloudinary:", imageUrl);
        } catch (uploadError) {
          console.error("Cloudinary upload error:", uploadError.message);
          // Fallback to storing base64 in MongoDB
          console.log("Falling back to storing image in MongoDB");
          imageUrl = image;
        }
      } else {
        // Store base64 image directly in MongoDB (for testing/development)
        console.log("Cloudinary not configured, storing image directly in database");
        imageUrl = image;
      }
    }

    const newMessage = new Message({
      senderId,
      receiverId,
      text,
      image: imageUrl,
    });

    await newMessage.save();
    console.log("Message saved to database successfully");

    const receiverSocketId = getReceiverSocketId(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("newMessage", newMessage);
    }

    res.status(201).json(newMessage);
  } catch (error) {
    console.error("Error in sendMessage controller:", error);
    console.error("Error stack:", error.stack);
    res.status(500).json({ error: "Internal server error", message: error.message });
  }
};
