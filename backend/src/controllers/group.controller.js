import Group from "../models/group.model.js";
import User from "../models/user.model.js";
import Message from "../models/message.model.js";

export const createGroup = async (req, res) => {
  try {
    const { name, members } = req.body;
    const adminId = req.user._id;

    if (!name || !members || members.length < 2) {
      return res.status(400).json({ error: "Group name and at least 2 members are required" });
    }

    // Ensure admin is included in members
    if (!members.includes(adminId.toString())) {
      members.push(adminId.toString());
    }

    // Validate members exist
    const validMembers = await User.find({ _id: { $in: members } });
    if (validMembers.length !== members.length) {
      return res.status(400).json({ error: "Some members do not exist" });
    }

    const newGroup = new Group({
      name,
      members,
      admin: adminId,
    });

    await newGroup.save();

    // Populate members
    await newGroup.populate("members", "fullName profilePic");
    await newGroup.populate("admin", "fullName profilePic");

    res.status(201).json(newGroup);
  } catch (error) {
    console.error("Error in createGroup: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getGroups = async (req, res) => {
  try {
    const userId = req.user._id;

    const groups = await Group.find({ members: userId })
      .populate("members", "fullName profilePic")
      .populate("admin", "fullName profilePic");

    res.status(200).json(groups);
  } catch (error) {
    console.error("Error in getGroups: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getGroupMessages = async (req, res) => {
  try {
    const { id: groupId } = req.params;
    const userId = req.user._id;

    // Check if user is a member of the group
    const group = await Group.findById(groupId);
    if (!group || !group.members.includes(userId)) {
      return res.status(403).json({ error: "Access denied" });
    }

    const messages = await Message.find({ groupId }).populate("senderId", "fullName profilePic");

    res.status(200).json(messages);
  } catch (error) {
    console.log("Error in getGroupMessages controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};