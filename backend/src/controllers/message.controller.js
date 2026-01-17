import User from "../models/user.model.js";
import Message from "../models/message.model.js";
import Group from "../models/group.model.js";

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
    const { text, image, audio } = req.body;
    const { id: receiverId } = req.params;
    const senderId = req.user._id;

    console.log("Request body size:", JSON.stringify(req.body).length, "bytes");
    console.log("Has text:", !!text, "Has image:", !!image, "Has audio:", !!audio);

    let imageUrl = null;
    let audioUrl = null;
    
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

    if (audio) {
      console.log("Audio data length:", audio.length, "bytes");
      // Store audio as base64 in MongoDB
      audioUrl = audio;
    }

    const newMessage = new Message({
      senderId,
      receiverId,
      text,
      image: imageUrl,
      audio: audioUrl,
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

export const sendGroupMessage = async (req, res) => {
  try {
    const { text, image, audio } = req.body;
    const { id: groupId } = req.params;
    const senderId = req.user._id;

    // Check if user is a member of the group
    const group = await Group.findById(groupId);
    if (!group || !group.members.includes(senderId)) {
      return res.status(403).json({ error: "Access denied" });
    }

    let imageUrl = null;
    let audioUrl = null;
    
    if (image) {
      const hasCloudinaryConfig = process.env.CLOUDINARY_CLOUD_NAME && 
                                  process.env.CLOUDINARY_API_KEY && 
                                  process.env.CLOUDINARY_API_SECRET &&
                                  process.env.CLOUDINARY_CLOUD_NAME !== 'your_cloud_name_here';
      
      if (hasCloudinaryConfig) {
        try {
          const uploadResponse = await cloudinary.uploader.upload(image);
          imageUrl = uploadResponse.secure_url;
        } catch (uploadError) {
          imageUrl = image;
        }
      } else {
        imageUrl = image;
      }
    }

    if (audio) {
      console.log("Audio data length:", audio.length, "bytes");
      audioUrl = audio;
    }

    const newMessage = new Message({
      senderId,
      groupId,
      text,
      image: imageUrl,
      audio: audioUrl,
    });

    await newMessage.save();

    // Populate sender
    await newMessage.populate("senderId", "fullName profilePic");

    // Emit to all group members
    group.members.forEach(memberId => {
      const memberSocketId = getReceiverSocketId(memberId);
      if (memberSocketId) {
        io.to(memberSocketId).emit("newGroupMessage", newMessage);
      }
    });

    res.status(201).json(newMessage);
  } catch (error) {
    console.error("Error in sendGroupMessage controller:", error);
    res.status(500).json({ error: "Internal server error", message: error.message });
  }
};

export const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user._id;

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({ message: "Message not found" });
    }

    // Only allow the sender to delete the message
    if (message.senderId.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Not authorized to delete this message" });
    }

    await Message.findByIdAndDelete(messageId);

    // Emit deletion event to socket
    if (message.receiverId) {
      const receiverSocketId = getReceiverSocketId(message.receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("messageDeleted", { messageId });
      }
    }

    if (message.groupId) {
      const group = await Group.findById(message.groupId);
      if (group) {
        group.members.forEach(memberId => {
          const memberSocketId = getReceiverSocketId(memberId);
          if (memberSocketId) {
            io.to(memberSocketId).emit("messageDeleted", { messageId });
          }
        });
      }
    }

    res.status(200).json({ message: "Message deleted successfully" });
  } catch (error) {
    console.error("Error in deleteMessage:", error.message);
    res.status(500).json({ error: "Internal server error", message: error.message });
  }
};
