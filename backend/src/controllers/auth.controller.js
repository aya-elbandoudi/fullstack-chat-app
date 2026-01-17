import { generateToken } from "../lib/utils.js";
import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import cloudinary from "../lib/cloudinary.js";

export const signup = async (req, res) => {
  const { fullName, email, password } = req.body;
  try {
    if (!fullName || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const user = await User.findOne({ email });

    if (user) return res.status(400).json({ message: "Email already exists" });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      fullName,
      email,
      password: hashedPassword,
    });

    if (newUser) {
      // generate jwt token here
      generateToken(newUser._id, res);
      await newUser.save();

      res.status(201).json({
        _id: newUser._id,
        fullName: newUser.fullName,
        email: newUser.email,
        profilePic: newUser.profilePic,
      });
    } else {
      res.status(400).json({ message: "Invalid user data" });
    }
  } catch (error) {
    console.log("Error in signup controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    generateToken(user._id, res);

    res.status(200).json({
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      profilePic: user.profilePic,
    });
  } catch (error) {
    console.log("Error in login controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const logout = (req, res) => {
  try {
    res.cookie("jwt", "", { maxAge: 0 });
    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    console.log("Error in logout controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const updateProfile = async (req, res) => {
  try {
    console.log("=== UPDATE PROFILE REQUEST ===");
    console.log("Request body keys:", Object.keys(req.body));
    console.log("User ID:", req.user?._id);
    
    const { profilePic } = req.body;
    const userId = req.user._id;

    if (!profilePic) {
      console.log("No profile pic provided");
      return res.status(400).json({ message: "Profile pic is required" });
    }

    console.log("Updating profile picture for user:", userId);
    console.log("Profile pic data length:", profilePic.length, "bytes");
    console.log("Profile pic data size:", (profilePic.length / 1024 / 1024).toFixed(2), "MB");

    // Check if image is too large for MongoDB (16MB document limit)
    const maxSizeBytes = 10 * 1024 * 1024; // 10MB to be safe
    if (profilePic.length > maxSizeBytes) {
      console.error("Profile picture too large:", (profilePic.length / 1024 / 1024).toFixed(2), "MB");
      return res.status(400).json({ 
        message: "Image is too large. Please select a smaller image or configure Cloudinary for cloud storage."
      });
    }

    let profilePicUrl;
    
    // Check if Cloudinary is configured
    const hasCloudinaryConfig = process.env.CLOUDINARY_CLOUD_NAME && 
                                process.env.CLOUDINARY_API_KEY && 
                                process.env.CLOUDINARY_API_SECRET &&
                                process.env.CLOUDINARY_CLOUD_NAME !== 'your_cloud_name_here';
    
    console.log("Cloudinary configured:", hasCloudinaryConfig);
    
    if (hasCloudinaryConfig) {
      // Use Cloudinary if configured
      try {
        console.log("Uploading profile picture to Cloudinary...");
        const uploadResponse = await cloudinary.uploader.upload(profilePic);
        profilePicUrl = uploadResponse.secure_url;
        console.log("Profile picture uploaded successfully to Cloudinary:", profilePicUrl);
      } catch (uploadError) {
        console.error("Cloudinary upload error:", uploadError.message);
        console.error("Cloudinary error stack:", uploadError.stack);
        // Fallback to storing base64 in MongoDB
        console.log("Falling back to storing profile picture in MongoDB");
        profilePicUrl = profilePic;
      }
    } else {
      // Store base64 image directly in MongoDB (for testing/development)
      console.log("Cloudinary not configured, storing profile picture directly in database");
      profilePicUrl = profilePic;
    }

    console.log("Attempting to update user in database...");
    console.log("Profile pic URL length:", profilePicUrl?.length || 0);
    
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { profilePic: profilePicUrl },
      { new: true }
    ).select("-password");

    if (!updatedUser) {
      console.error("User not found in database:", userId);
      return res.status(404).json({ message: "User not found" });
    }

    console.log("Profile updated successfully for user:", updatedUser._id);
    console.log("=== UPDATE PROFILE SUCCESS ===");
    res.status(200).json(updatedUser);
  } catch (error) {
    console.error("=== ERROR IN UPDATE PROFILE ===");
    console.error("Error type:", error.name);
    console.error("Error message:", error.message);
    console.error("Error stack:", error.stack);
    console.error("================================");
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
};

export const checkAuth = (req, res) => {
  try {
    res.status(200).json(req.user);
  } catch (error) {
    console.log("Error in checkAuth controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const togglePinContact = async (req, res) => {
  try {
    const userId = req.user._id;
    const { contactId } = req.body;

    console.log("[TOGGLE PIN] User ID:", userId);
    console.log("[TOGGLE PIN] Contact ID:", contactId);

    if (!contactId) {
      console.log("[TOGGLE PIN] Contact ID is missing");
      return res.status(400).json({ message: "Contact ID is required" });
    }

    const user = await User.findById(userId);
    if (!user) {
      console.log("[TOGGLE PIN] User not found:", userId);
      return res.status(404).json({ message: "User not found" });
    }

    console.log("[TOGGLE PIN] Current pinned contacts:", user.pinnedContacts);

    // Convertir contactId en string pour la comparaison
    const contactIdStr = contactId.toString();
    const isPinned = user.pinnedContacts.some(id => id.toString() === contactIdStr);

    console.log("[TOGGLE PIN] Is pinned:", isPinned);

    if (isPinned) {
      // Dépingler le contact
      user.pinnedContacts = user.pinnedContacts.filter(id => id.toString() !== contactIdStr);
    } else {
      // Épingler le contact
      user.pinnedContacts.push(contactId);
    }

    await user.save();
    console.log("[TOGGLE PIN] Updated pinned contacts:", user.pinnedContacts);

    res.status(200).json({ 
      message: isPinned ? "Contact unpinned" : "Contact pinned", 
      pinnedContacts: user.pinnedContacts,
      success: true
    });
  } catch (error) {
    console.error("[TOGGLE PIN] Error:", error.message);
    console.error("[TOGGLE PIN] Stack:", error.stack);
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
};
