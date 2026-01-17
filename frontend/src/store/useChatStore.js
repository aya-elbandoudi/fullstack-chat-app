import { create } from "zustand";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios";
import { useAuthStore } from "./useAuthStore";

export const useChatStore = create((set, get) => ({
  messages: [],
  users: [],
  groups: [],
  selectedUser: null,
  selectedGroup: null,
  isUsersLoading: false,
  isMessagesLoading: false,
  isGroupsLoading: false,

  getUsers: async () => {
    set({ isUsersLoading: true });
    try {
      const res = await axiosInstance.get("/messages/users");
      set({ users: res.data });
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isUsersLoading: false });
    }
  },

  getMessages: async (userId) => {
    set({ isMessagesLoading: true });
    try {
      const res = await axiosInstance.get(`/messages/${userId}`);
      set({ messages: res.data });
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isMessagesLoading: false });
    }
  },
  sendMessage: async (messageData) => {
    const { selectedUser, messages } = get();
    try {
      console.log("Sending message:", { 
        hasImage: !!messageData.image, 
        hasText: !!messageData.text,
        imageLength: messageData.image ? messageData.image.length : 0 
      });
      const res = await axiosInstance.post(`/messages/send/${selectedUser._id}`, messageData);
      console.log("Message sent successfully:", res.data);
      set({ messages: [...messages, res.data] });
    } catch (error) {
      console.error("Send message error:", error.response?.data || error.message);
      console.error("Full error:", error);
      const errorMsg = error.response?.data?.message || error.response?.data?.details || error.response?.data?.error || "Failed to send message";
      toast.error(errorMsg);
    }
  },

  subscribeToMessages: () => {
    const { selectedUser, selectedGroup } = get();
    if (!selectedUser && !selectedGroup) return;

    const socket = useAuthStore.getState().socket;

    socket.on("newMessage", (newMessage) => {
      if (selectedUser && newMessage.senderId === selectedUser._id) {
        set({
          messages: [...get().messages, newMessage],
        });
      }
    });

    socket.on("newGroupMessage", (newMessage) => {
      if (selectedGroup && newMessage.groupId === selectedGroup._id) {
        set({
          messages: [...get().messages, newMessage],
        });
      }
    });

    socket.on("messageDeleted", ({ messageId }) => {
      set({
        messages: get().messages.filter(msg => msg._id !== messageId),
      });
    });
  },

  unsubscribeFromMessages: () => {
    const socket = useAuthStore.getState().socket;
    socket.off("newMessage");
    socket.off("newGroupMessage");
    socket.off("messageDeleted");
  },

  setSelectedUser: (selectedUser) => set({ selectedUser, selectedGroup: null }),
  setSelectedGroup: (selectedGroup) => set({ selectedGroup, selectedUser: null }),

  getGroups: async () => {
    set({ isGroupsLoading: true });
    try {
      const res = await axiosInstance.get("/groups");
      set({ groups: res.data });
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isGroupsLoading: false });
    }
  },

  getGroupMessages: async (groupId) => {
    set({ isMessagesLoading: true });
    try {
      const res = await axiosInstance.get(`/groups/${groupId}/messages`);
      set({ messages: res.data });
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isMessagesLoading: false });
    }
  },

  sendGroupMessage: async (messageData) => {
    const { selectedGroup, messages } = get();
    try {
      const res = await axiosInstance.post(`/messages/send-group/${selectedGroup._id}`, messageData);
      set({ messages: [...messages, res.data] });
    } catch (error) {
      toast.error(error.response.data.message);
    }
  },

  createGroup: async (groupData) => {
    try {
      const res = await axiosInstance.post("/groups/create", groupData);
      set({ groups: [...get().groups, res.data] });
      toast.success("Group created successfully");
      return res.data;
    } catch (error) {
      toast.error(error.response.data.message);
    }
  },

  deleteMessage: async (messageId) => {
    try {
      await axiosInstance.delete(`/messages/${messageId}`);
      // Supprimer immédiatement le message de l'interface
      set({
        messages: get().messages.filter(msg => msg._id !== messageId),
      });
      toast.success("Message supprimé");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Erreur lors de la suppression du message");
    }
  },

  togglePinContact: async (contactId) => {
    try {
      const res = await axiosInstance.post("/auth/toggle-pin-contact", { contactId });
      
      // Mettre à jour immédiatement la liste locale
      const { users } = get();
      const updatedUsers = users.map(user => user._id === contactId ? { ...user } : user);
      set({ users: updatedUsers });
      
      // Mettre à jour l'authUser avec les nouvelles pinnedContacts
      const authStore = useAuthStore.getState();
      if (authStore.authUser) {
        authStore.authUser.pinnedContacts = res.data.pinnedContacts;
      }
      
      toast.success(res.data.message);
      return res.data;
    } catch (error) {
      console.error("Toggle pin error:", error);
      const errorMessage = error?.response?.data?.message || error?.message || "Erreur lors de l'épinglage du contact";
      toast.error(errorMessage);
    }
  },
}));
