import { useChatStore } from "../store/useChatStore";
import { useState } from "react";

import Sidebar from "../components/Sidebar";
import NoChatSelected from "../components/NoChatSelected";
import ChatContainer from "../components/ChatContainer";
import Stories from "../components/Stories";

const HomePage = () => {
  const { selectedUser, selectedGroup } = useChatStore();
  const [showStories, setShowStories] = useState(false);

  return (
    <div className="h-screen bg-base-200">
      <div className="flex items-center justify-center pt-20 px-4">
        <div className="bg-base-100 rounded-lg shadow-cl w-full max-w-6xl h-[calc(100vh-8rem)]">
          <div className="flex h-full rounded-lg overflow-hidden">
            <Sidebar showStories={showStories} setShowStories={setShowStories} />

            {showStories ? (
              <div className="flex-1 overflow-auto p-4">
                <Stories />
              </div>
            ) : (!selectedUser && !selectedGroup) ? (
              <NoChatSelected />
            ) : (
              <ChatContainer />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
export default HomePage;
