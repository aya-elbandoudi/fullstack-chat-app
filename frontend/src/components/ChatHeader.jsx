import { X } from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { useChatStore } from "../store/useChatStore";

const ChatHeader = () => {
  const { selectedUser, selectedGroup, setSelectedUser, setSelectedGroup } = useChatStore();
  const { onlineUsers } = useAuthStore();

  const chatEntity = selectedUser || selectedGroup;

  if (!chatEntity) return null;

  const handleClose = () => {
    if (selectedUser) setSelectedUser(null);
    if (selectedGroup) setSelectedGroup(null);
  };

  return (
    <div className="p-2.5 border-b border-base-300">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <div className="avatar">
            <div className="size-10 rounded-full relative">
              <img src={chatEntity.profilePic || (selectedUser ? "/avatar.png" : "/group.png")} alt={chatEntity.name || chatEntity.fullName} />
            </div>
          </div>

          {/* Entity info */}
          <div>
            <h3 className="font-medium">{chatEntity.name || chatEntity.fullName}</h3>
            <p className="text-sm text-base-content/70">
              {selectedUser ? (onlineUsers.includes(selectedUser._id) ? "Online" : "Offline") : `${chatEntity.members?.length || 0} members`}
            </p>
          </div>
        </div>

        {/* Close button */}
        <button onClick={handleClose}>
          <X />
        </button>
      </div>
    </div>
  );
};
export default ChatHeader;
