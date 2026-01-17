import { useState, useRef, useEffect } from "react";
import { useStoryStore } from "../store/useStoryStore";
import { useAuthStore } from "../store/useAuthStore";
import { X, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

const Stories = () => {
  const {
    stories,
    userStories,
    getStories,
    getUserStories,
    createStory,
    deleteStory,
    isLoadingStories,
  } = useStoryStore();
  const { authUser } = useAuthStore();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [storyContent, setStoryContent] = useState(null);
  const [storyType, setStoryType] = useState("image");
  const fileInputRef = useRef(null);
  const [selectedStory, setSelectedStory] = useState(null);

  useEffect(() => {
    getStories();
    getUserStories();
  }, [getStories, getUserStories]);

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setStoryContent(reader.result);
      setStoryType("image");
    };
    reader.readAsDataURL(file);
  };

  const handleCreateStory = async () => {
    if (!storyContent) {
      toast.error("Please select an image");
      return;
    }

    await createStory(storyContent, storyType);
    setShowCreateModal(false);
    setStoryContent(null);
  };

  return (
    <div className="w-full">
      {/* Stories Container */}
      <div className="bg-base-200 rounded-lg p-4 mb-4">
        <div className="flex gap-3 overflow-x-auto pb-2">
          {/* Add Story Button */}
          <div
            onClick={() => setShowCreateModal(true)}
            className="flex-shrink-0 w-24 h-32 bg-gradient-to-br from-blue-500 to-purple-500 rounded-lg cursor-pointer flex items-center justify-center hover:opacity-80 transition"
          >
            <div className="text-center">
              <Plus size={32} className="text-white mx-auto" />
              <p className="text-white text-xs mt-2">Add Story</p>
            </div>
          </div>

          {/* Other Stories */}
          {stories.map((story) => (
            <div
              key={story._id}
              onClick={() => setSelectedStory(story)}
              className="flex-shrink-0 w-24 h-32 bg-gray-800 rounded-lg cursor-pointer overflow-hidden hover:opacity-80 transition relative group"
            >
              {story.type === "image" && (
                <img
                  src={story.content}
                  alt="story"
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-2">
                <p className="text-white text-xs truncate">
                  {story.userId.fullName}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* User Stories Section */}
      {userStories.length > 0 && (
        <div className="bg-base-200 rounded-lg p-4">
          <h3 className="text-sm font-semibold mb-3">Your Stories</h3>
          <div className="flex gap-2 flex-wrap">
            {userStories.map((story) => (
              <div
                key={story._id}
                className="relative group w-20 h-28 bg-gray-800 rounded-lg overflow-hidden"
              >
                {story.type === "image" && (
                  <img
                    src={story.content}
                    alt="story"
                    className="w-full h-full object-cover"
                  />
                )}
                <button
                  onClick={() => deleteStory(story._id)}
                  className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Story Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-base-100 rounded-lg p-6 max-w-sm w-full mx-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold">Create Story</h2>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setStoryContent(null);
                }}
              >
                <X size={24} />
              </button>
            </div>

            {storyContent ? (
              <div className="mb-4">
                <img
                  src={storyContent}
                  alt="preview"
                  className="w-full h-96 object-cover rounded-lg mb-4"
                />
                <button
                  onClick={() => {
                    setStoryContent(null);
                    fileInputRef.current.value = "";
                  }}
                  className="btn btn-secondary btn-sm w-full mb-2"
                >
                  Change Image
                </button>
                <button
                  onClick={handleCreateStory}
                  disabled={isLoadingStories}
                  className="btn btn-primary w-full"
                >
                  {isLoadingStories ? "Creating..." : "Post Story"}
                </button>
              </div>
            ) : (
              <div className="mb-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="btn btn-outline w-full"
                >
                  Select Image
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Story Viewer Modal */}
      {selectedStory && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50">
          <div className="relative w-full max-w-md">
            <button
              onClick={() => setSelectedStory(null)}
              className="absolute top-4 right-4 bg-gray-700 hover:bg-gray-800 text-white rounded-full p-2"
            >
              <X size={24} />
            </button>

            <div className="bg-black rounded-lg overflow-hidden">
              {selectedStory.type === "image" && (
                <img
                  src={selectedStory.content}
                  alt="story"
                  className="w-full h-96 object-cover"
                />
              )}
            </div>

            <div className="text-white text-center mt-4">
              <p className="text-sm">{selectedStory.userId.fullName}</p>
              <p className="text-xs opacity-70">
                {new Date(selectedStory.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Stories;
