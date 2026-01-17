import { useEffect, useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { useAuthStore } from "../store/useAuthStore";
import SidebarSkeleton from "./skeletons/SidebarSkeleton";
import CreateGroupModal from "./CreateGroupModal";
import { Users, MessageCircle, Plus, Film, Pin, PinOff } from "lucide-react";

// Sidebar component with contacts and groups tabs
const Sidebar = ({ showStories, setShowStories }) => {
  const { getUsers, users, selectedUser, setSelectedUser, isUsersLoading, getGroups, groups, selectedGroup, setSelectedGroup, isGroupsLoading, togglePinContact } = useChatStore();

  const { authUser, onlineUsers } = useAuthStore();
  const [showOnlineOnly, setShowOnlineOnly] = useState(false);
  const [activeTab, setActiveTab] = useState("contacts");
  const [isCreateGroupModalOpen, setIsCreateGroupModalOpen] = useState(false);
  const [pinnedContactIds, setPinnedContactIds] = useState([]);

  useEffect(() => {
    getUsers();
    getGroups();
    if (authUser) {
      setPinnedContactIds(authUser.pinnedContacts || []);
    }
  }, [getUsers, getGroups, authUser]);

  const filteredUsers = showOnlineOnly
    ? users.filter((user) => onlineUsers.includes(user._id))
    : users;

  // Trier les contacts : épinglés en premier
  const sortedUsers = [...filteredUsers].sort((a, b) => {
    const aPinned = pinnedContactIds.some(id => id.toString() === a._id.toString());
    const bPinned = pinnedContactIds.some(id => id.toString() === b._id.toString());
    return aPinned === bPinned ? 0 : aPinned ? -1 : 1;
  });

  const handleTogglePin = async (e, userId) => {
    e.stopPropagation();
    const result = await togglePinContact(userId);
    if (result) {
      // Mettre à jour avec les nouvelles données du serveur
      const newPinnedIds = result.pinnedContacts || [];
      setPinnedContactIds(newPinnedIds);
    }
  };

  if (isUsersLoading || isGroupsLoading) return <SidebarSkeleton />;

  return (
    <aside className="h-full w-20 lg:w-72 border-r border-base-300 flex flex-col transition-all duration-200">
      <div className="border-b border-base-300 w-full p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="size-6" />
            <span className="font-medium hidden lg:block">Chats</span>
          </div>
          <button
            onClick={() => {
              setShowStories(!showStories);
              setSelectedUser(null);
              setSelectedGroup(null);
            }}
            className={`btn btn-sm btn-ghost ${showStories ? "bg-primary text-white" : ""}`}
            title="Stories"
          >
            <Film className="size-5" />
          </button>
        </div>
        {/* Tabs */}
        {!showStories && (
          <>
            <div className="mt-3 hidden lg:flex gap-2">
              <button
                onClick={() => setActiveTab("contacts")}
                className={`btn btn-sm ${activeTab === "contacts" ? "btn-primary" : "btn-ghost"}`}
              >
                Contacts
              </button>
              <button
                onClick={() => setActiveTab("groups")}
                className={`btn btn-sm ${activeTab === "groups" ? "btn-primary" : "btn-ghost"}`}
              >
                Groups
              </button>
            </div>
            {activeTab === "contacts" && (
              <div className="mt-3 hidden lg:flex items-center gap-2">
                <label className="cursor-pointer flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={showOnlineOnly}
                    onChange={(e) => setShowOnlineOnly(e.target.checked)}
                    className="checkbox checkbox-sm"
                  />
                  <span className="text-sm">Show online only</span>
                </label>
                <span className="text-xs text-zinc-500">({onlineUsers.length - 1} online)</span>
              </div>
            )}
            {activeTab === "groups" && (
              <div className="mt-3 hidden lg:flex">
                <button
                  onClick={() => setIsCreateGroupModalOpen(true)}
                  className="btn btn-sm btn-outline"
                >
                  <Plus className="size-4 mr-2" />
                  Create Group
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <div className="overflow-y-auto w-full py-3">
        {!showStories && activeTab === "contacts" && (
          <>
            {sortedUsers.map((user) => {
              const isPinned = pinnedContactIds.some(id => id.toString() === user._id.toString());
              return (
              <button
                key={user._id}
                onClick={() => setSelectedUser(user)}
                className={`
                  w-full p-3 flex items-center gap-3
                  transition-colors
                  ${selectedUser?._id === user._id ? "bg-base-300 ring-1 ring-base-300" : ""}
                  ${isPinned ? "bg-amber-100 hover:bg-amber-100" : "hover:bg-base-300"}
                `}
              >
                <div className="relative mx-auto lg:mx-0">
                  <img
                    src={user.profilePic || "/avatar.png"}
                    alt={user.name}
                    className="size-12 object-cover rounded-full"
                  />
                  {onlineUsers.includes(user._id) && (
                    <span
                      className="absolute bottom-0 right-0 size-3 bg-green-500 
                      rounded-full ring-2 ring-zinc-900"
                    />
                  )}
                </div>

                {/* User info - only visible on larger screens */}
                <div className="hidden lg:block text-left min-w-0 flex-1">
                  <div className="font-medium truncate">{user.fullName}</div>
                  <div className="text-sm text-zinc-400">
                    {onlineUsers.includes(user._id) ? "Online" : "Offline"}
                  </div>
                </div>

                {/* Pin button - always visible on larger screens */}
                <button
                  onClick={(e) => handleTogglePin(e, user._id)}
                  className="hidden lg:block ml-auto"
                  title={isPinned ? "Dépingler" : "Épingler"}
                >
                  {isPinned ? (
                    <PinOff size={18} className="text-warning" />
                  ) : (
                    <Pin size={18} className="text-gray-400 hover:text-gray-600" />
                  )}
                </button>
              </button>
            );
            })}

            {filteredUsers.length === 0 && (
              <div className="text-center text-zinc-500 py-4">No online users</div>
            )}
          </>
        )}

        {!showStories && activeTab === "groups" && (
          <>
            {groups.map((group) => (
              <button
                key={group._id}
                onClick={() => setSelectedGroup(group)}
                className={`
                  w-full p-3 flex items-center gap-3
                  hover:bg-base-300 transition-colors
                  ${selectedGroup?._id === group._id ? "bg-base-300 ring-1 ring-base-300" : ""}
                `}
              >
                <div className="relative mx-auto lg:mx-0">
                  <img
                    src={group.profilePic || "/group.png"}
                    alt={group.name}
                    className="size-12 object-cover rounded-full"
                  />
                </div>

                {/* Group info - only visible on larger screens */}
                <div className="hidden lg:block text-left min-w-0">
                  <div className="font-medium truncate">{group.name}</div>
                  <div className="text-sm text-zinc-400">
                    {group.members.length} members
                  </div>
                </div>
              </button>
            ))}

            {groups.length === 0 && (
              <div className="text-center text-zinc-500 py-4">No groups</div>
            )}
          </>
        )}
      </div>
      <CreateGroupModal
        isOpen={isCreateGroupModalOpen}
        onClose={() => setIsCreateGroupModalOpen(false)}
      />
    </aside>
  );
};

export default Sidebar;
