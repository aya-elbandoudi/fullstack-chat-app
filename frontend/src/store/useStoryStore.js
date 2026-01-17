import { create } from "zustand";
import { axiosInstance } from "../lib/axios.js";
import toast from "react-hot-toast";

export const useStoryStore = create((set, get) => ({
  stories: [],
  userStories: [],
  isLoadingStories: false,

  createStory: async (content, type = "image") => {
    set({ isLoadingStories: true });
    try {
      const res = await axiosInstance.post("/stories/create", {
        content,
        type,
      });
      set({ userStories: [res.data, ...get().userStories] });
      toast.success("Story created successfully");
      return res.data;
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to create story");
    } finally {
      set({ isLoadingStories: false });
    }
  },

  getStories: async () => {
    set({ isLoadingStories: true });
    try {
      const res = await axiosInstance.get("/stories");
      set({ stories: res.data });
    } catch (error) {
      console.error("Error fetching stories:", error);
      toast.error("Failed to load stories");
    } finally {
      set({ isLoadingStories: false });
    }
  },

  getUserStories: async () => {
    set({ isLoadingStories: true });
    try {
      const res = await axiosInstance.get("/stories/user/my-stories");
      set({ userStories: res.data });
    } catch (error) {
      console.error("Error fetching user stories:", error);
    } finally {
      set({ isLoadingStories: false });
    }
  },

  deleteStory: async (storyId) => {
    try {
      await axiosInstance.delete(`/stories/${storyId}`);
      set({
        userStories: get().userStories.filter((s) => s._id !== storyId),
      });
      toast.success("Story deleted");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to delete story");
    }
  },
}));
