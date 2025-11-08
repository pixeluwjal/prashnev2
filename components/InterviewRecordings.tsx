// components/InterviewRecordings.tsx - FIXED VERSION
"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiUser,
  FiCalendar,
  FiRefreshCw,
  FiVideo,
  FiVolume2,
  FiVolumeX,
  FiPlay,
  FiPause,
  FiMail,
  FiX,
  FiHeadphones,
  FiExternalLink,
} from "react-icons/fi";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/store/authStore";
import toast from "react-hot-toast";

interface InterviewRecording {
  id: string;
  candidateId: string;
  candidateName: string;
  candidateEmail?: string;
  hrId: string;
  interviewId: string;
  jobRole: string;
  createdAt: any;
  videoRecordingUrl?: string;
  vapiCallId?: string;
}

interface VapiCallDetails {
  id: string;
  status: string;
  recordingUrl?: string;
}

interface SyncPlaybackState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isMuted: boolean;
}

interface InterviewRecordingsProps {
  recordings?: InterviewRecording[];
  onRecordingsUpdate?: () => void;
}

export default function InterviewRecordings({
  recordings: propRecordings,
  onRecordingsUpdate,
}: InterviewRecordingsProps) {
  const [recordings, setRecordings] = useState<InterviewRecording[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRecording, setSelectedRecording] =
    useState<InterviewRecording | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [vapiDetails, setVapiDetails] = useState<{
    [key: string]: VapiCallDetails;
  }>({});
  const [loadingVapi, setLoadingVapi] = useState<string | null>(null);
  const [syncPlayback, setSyncPlayback] = useState<{
    [key: string]: SyncPlaybackState;
  }>({});

  // Refs for video and audio elements
  const videoRefs = useRef<{ [key: string]: HTMLVideoElement | null }>({});
  const audioRefs = useRef<{ [key: string]: HTMLAudioElement | null }>({});
  const syncIntervalRefs = useRef<{ [key: string]: NodeJS.Timeout | null }>({});

  const { user } = useAuthStore();

  const fetchRecordings = async () => {
    try {
      setLoading(true);
      if (!user?.uid) {
        toast.error("User not authenticated");
        return;
      }

      const querySnapshot = await getDocs(collection(db, "feedback"));

      const recordingsData = querySnapshot.docs
        .map(
          (doc) =>
            ({
              id: doc.id,
              ...doc.data(),
            } as InterviewRecording)
        )
        .filter(
          (recording) =>
            recording.hrId === user.uid &&
            (recording.videoRecordingUrl || recording.vapiCallId)
        )
        .sort((a, b) => {
          const dateA = a.createdAt?.toDate?.() || new Date(a.createdAt);
          const dateB = b.createdAt?.toDate?.() || new Date(b.createdAt);
          return dateB.getTime() - dateA.getTime();
        });

      setRecordings(recordingsData);

      if (recordingsData.length === 0) {
        toast.success("No interview recordings found");
      } else {
        toast.success(`Loaded ${recordingsData.length} interview recordings`);
      }
    } catch (error) {
      console.error("Error fetching recordings:", error);
      toast.error("Failed to load interview recordings");
    } finally {
      setLoading(false);
    }
  };

  const fetchVapiCallDetails = async (callId: string, recordingId: string) => {
    if (!callId) return;

    try {
      setLoadingVapi(recordingId);

      const response = await fetch(`/api/vapi/calls/${callId}`);

      if (!response.ok) {
        if (response.status === 429) {
          toast.error("Rate limit exceeded. Please try again later.");
          return;
        }
        throw new Error(`Failed to fetch call details: ${response.statusText}`);
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || "Failed to fetch call details");
      }

      setVapiDetails((prev) => ({
        ...prev,
        [recordingId]: result.call,
      }));

      toast.success("VAPI recording loaded successfully");
    } catch (error) {
      console.error("Error fetching VAPI call details:", error);
      if (error instanceof Error && !error.message.includes("Rate limit")) {
        toast.error("Failed to load VAPI recording details");
      }
    } finally {
      setLoadingVapi(null);
    }
  };

  // Clean up sync interval
  const cleanupSync = useCallback((recordingId: string) => {
    if (syncIntervalRefs.current[recordingId]) {
      clearInterval(syncIntervalRefs.current[recordingId]);
      syncIntervalRefs.current[recordingId] = null;
    }
  }, []);

  // Initialize sync playback
  const initializeSyncPlayback = useCallback((recordingId: string) => {
    const video = videoRefs.current[recordingId];
    const audio = audioRefs.current[recordingId];

    if (video && audio) {
      // Set initial states
      video.muted = true; // Always mute video, use audio for sound
      audio.volume = 1.0;

      // Clear any existing interval first
      cleanupSync(recordingId);

      // Set up sync interval
      syncIntervalRefs.current[recordingId] = setInterval(() => {
        const currentVideo = videoRefs.current[recordingId];
        const currentAudio = audioRefs.current[recordingId];

        if (currentVideo && currentAudio) {
          // Sync audio to video time with small tolerance
          if (Math.abs(currentAudio.currentTime - currentVideo.currentTime) > 0.05) {
            currentAudio.currentTime = currentVideo.currentTime;
          }

          // Update state
          setSyncPlayback((prev) => ({
            ...prev,
            [recordingId]: {
              ...prev[recordingId],
              currentTime: currentVideo.currentTime,
              duration: currentVideo.duration || prev[recordingId]?.duration || 0,
              isPlaying: !currentVideo.paused,
            },
          }));
        }
      }, 50); // More frequent sync for better accuracy
    }
  }, [cleanupSync]);

  // Enhanced play function with better error handling
  const playSync = async (recordingId: string) => {
    const video = videoRefs.current[recordingId];
    const audio = audioRefs.current[recordingId];

    if (!video && !audio) {
      toast.error("No media available to play");
      return;
    }

    try {
      // If we have both video and audio
      if (video && audio) {
        // Ensure they are synced before playing
        if (Math.abs(audio.currentTime - video.currentTime) > 0.1) {
          audio.currentTime = video.currentTime;
        }

        // Play audio first, then video
        await audio.play().catch(error => {
          console.warn("Audio play failed, continuing with video only:", error);
        });

        await video.play();

        setSyncPlayback((prev) => ({
          ...prev,
          [recordingId]: {
            ...prev[recordingId],
            isPlaying: true,
          },
        }));

      } else if (video) {
        // Video only
        await video.play();
        setSyncPlayback((prev) => ({
          ...prev,
          [recordingId]: {
            ...prev[recordingId],
            isPlaying: true,
          },
        }));
      } else if (audio) {
        // Audio only
        await audio.play();
        setSyncPlayback((prev) => ({
          ...prev,
          [recordingId]: {
            ...prev[recordingId],
            isPlaying: true,
          },
        }));
      }
    } catch (error) {
      console.error("Playback failed:", error);
      
      // Fallback: try playing without sync
      if (video) {
        try {
          await video.play();
          setSyncPlayback((prev) => ({
            ...prev,
            [recordingId]: {
              ...prev[recordingId],
              isPlaying: true,
            },
          }));
        } catch (fallbackError) {
          console.error("Fallback playback failed:", fallbackError);
          toast.error("Failed to start playback. Please try again.");
        }
      }
    }
  };

  const pauseSync = (recordingId: string) => {
    const video = videoRefs.current[recordingId];
    const audio = audioRefs.current[recordingId];

    if (video) {
      video.pause();
    }
    if (audio) {
      audio.pause();
    }

    setSyncPlayback((prev) => ({
      ...prev,
      [recordingId]: {
        ...prev[recordingId],
        isPlaying: false,
      },
    }));
  };

  const seekSync = (recordingId: string, time: number) => {
    const video = videoRefs.current[recordingId];
    const audio = audioRefs.current[recordingId];

    // Set both to the same time
    if (video) {
      video.currentTime = time;
    }
    if (audio) {
      audio.currentTime = time;
    }

    setSyncPlayback((prev) => ({
      ...prev,
      [recordingId]: {
        ...prev[recordingId],
        currentTime: time,
      },
    }));
  };

  const toggleMuteVideo = (recordingId: string) => {
    const video = videoRefs.current[recordingId];
    const audio = audioRefs.current[recordingId];

    if (video && audio) {
      const newMutedState = !video.muted;
      video.muted = newMutedState;
      audio.volume = newMutedState ? 0.0 : 1.0;

      setSyncPlayback((prev) => ({
        ...prev,
        [recordingId]: {
          ...prev[recordingId],
          isMuted: newMutedState,
        },
      }));
    } else if (video) {
      video.muted = !video.muted;
      setSyncPlayback((prev) => ({
        ...prev,
        [recordingId]: {
          ...prev[recordingId],
          isMuted: video.muted,
        },
      }));
    }
  };

  const openRecordingModal = async (recording: InterviewRecording) => {
    setSelectedRecording(recording);
    setIsModalOpen(true);

    // Fetch VAPI details when modal opens
    if (recording.vapiCallId && !vapiDetails[recording.id]) {
      await fetchVapiCallDetails(recording.vapiCallId, recording.id);
    }
  };

  const closeRecordingModal = () => {
    // Pause all playback and cleanup
    if (selectedRecording) {
      pauseSync(selectedRecording.id);
      cleanupSync(selectedRecording.id);
    }

    setIsModalOpen(false);
    setTimeout(() => {
      setSelectedRecording(null);
    }, 300);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      Object.keys(syncIntervalRefs.current).forEach((recordingId) => {
        cleanupSync(recordingId);
      });
    };
  }, [cleanupSync]);

  useEffect(() => {
    if (propRecordings && propRecordings.length > 0) {
      setRecordings(propRecordings);
      setLoading(false);
    } else {
      fetchRecordings();
    }
  }, [propRecordings, user?.uid]);

  // Initialize sync when both video and VAPI audio are available in modal
  useEffect(() => {
    if (isModalOpen && selectedRecording) {
      const hasVideo = !!selectedRecording.videoRecordingUrl;
      const hasVapiAudio = !!vapiDetails[selectedRecording.id]?.recordingUrl;

      if (hasVideo && hasVapiAudio) {
        // Wait for elements to be mounted and loaded
        const initialize = setTimeout(() => {
          initializeSyncPlayback(selectedRecording.id);
        }, 300);

        return () => clearTimeout(initialize);
      } else if (hasVideo) {
        // Initialize video-only state
        const video = videoRefs.current[selectedRecording.id];
        if (video) {
          setSyncPlayback((prev) => ({
            ...prev,
            [selectedRecording.id]: {
              isPlaying: false,
              currentTime: 0,
              duration: video.duration || 0,
              isMuted: video.muted,
            },
          }));
        }
      }
    }
  }, [isModalOpen, selectedRecording, vapiDetails, initializeSyncPlayback]);

  const formatDate = (date: any) => {
    if (!date) return "Unknown date";

    try {
      if (date.toDate) {
        return new Date(date.toDate()).toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
      }
      if (typeof date === "string") {
        return new Date(date).toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
      }
      return "Invalid date";
    } catch (error) {
      return "Invalid date";
    }
  };

  const formatTime = (seconds: number) => {
    if (isNaN(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const getRecordingStatus = (recording: InterviewRecording) => {
    const hasVideo = !!recording.videoRecordingUrl;
    const hasVapiAudio = !!vapiDetails[recording.id]?.recordingUrl;

    if (hasVideo && hasVapiAudio)
      return {
        text: "Video + HQ Audio",
        color: "text-green-400",
        bg: "bg-green-500/20",
      };
    if (hasVideo && recording.vapiCallId && !hasVapiAudio)
      return {
        text: "Video (Audio Available)",
        color: "text-amber-400",
        bg: "bg-amber-500/20",
      };
    if (hasVideo)
      return {
        text: "Video Only",
        color: "text-blue-400",
        bg: "bg-blue-500/20",
      };
    if (hasVapiAudio)
      return {
        text: "HQ Audio Only",
        color: "text-purple-400",
        bg: "bg-purple-500/20",
      };
    return { text: "No Media", color: "text-gray-400", bg: "bg-gray-500/20" };
  };

  // Create a simple gradient background for thumbnails
  const createGradientBackground = (id: string) => {
    const colors = [
      "from-purple-600/20 to-blue-600/20",
      "from-green-600/20 to-cyan-600/20",
      "from-orange-600/20 to-red-600/20",
      "from-pink-600/20 to-purple-600/20",
      "from-teal-600/20 to-blue-600/20",
    ];
    return colors[parseInt(id, 36) % colors.length];
  };

  // Enhanced thumbnail component with better UI
  const VideoThumbnail = ({
    recording,
    onClick,
  }: {
    recording: InterviewRecording;
    onClick: () => void;
  }) => {
    const status = getRecordingStatus(recording);
    const hasVideo = !!recording.videoRecordingUrl;
    const hasVapiAudio = !!vapiDetails[recording.id]?.recordingUrl;
    const gradientClass = createGradientBackground(recording.id);

    return (
      <motion.div
        whileHover={{ scale: 1.02, y: -2 }}
        whileTap={{ scale: 0.98 }}
        className="relative bg-gray-800 rounded-2xl overflow-hidden cursor-pointer group border-2 border-gray-700 hover:border-purple-500/60 transition-all duration-300 shadow-lg hover:shadow-purple-500/10"
        onClick={onClick}
      >
        {/* Video Thumbnail Container */}
        <div
          className={`aspect-video bg-gradient-to-br ${gradientClass} relative flex items-center justify-center overflow-hidden`}
        >
          {hasVideo ? (
            <>
              <div className="w-full h-full bg-black flex items-center justify-center">
                <video
                  className="w-full h-full object-cover"
                  preload="metadata"
                  muted
                  playsInline
                >
                  <source src={recording.videoRecordingUrl} type="video/mp4" />
                </video>
              </div>
              <div className="absolute inset-0 bg-black/30 group-hover:bg-black/10 transition-colors duration-300 flex items-center justify-center">
                <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm group-hover:bg-white/30 transition-all duration-300 group-hover:scale-110">
                  <FiPlay className="text-white text-2xl ml-1" />
                </div>
              </div>
            </>
          ) : (
            <div className="text-center p-8">
              <div className="relative">
                <FiHeadphones className="text-5xl text-purple-400 mb-3 mx-auto opacity-80" />
                <div className="absolute inset-0 bg-purple-500/20 rounded-full blur-sm"></div>
              </div>
              <p className="text-gray-300 text-sm font-medium">
                Audio Recording
              </p>
            </div>
          )}

          {/* Status Badge */}
          <div className="absolute top-3 left-3">
            <span
              className={`px-3 py-1.5 rounded-full text-xs font-medium backdrop-blur-sm border ${status.bg} ${status.color} border-gray-600/50`}
            >
              {status.text}
            </span>
          </div>

          {/* Play Button Overlay */}
          <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <div className="bg-black/60 rounded-xl p-2.5 backdrop-blur-sm border border-white/10">
              <FiExternalLink className="text-white text-sm" />
            </div>
          </div>
        </div>

        {/* Content Overlay */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-5 pt-8">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <h3 className="text-white font-bold text-lg truncate mb-1">
                {recording.candidateName}
              </h3>
              <p className="text-purple-300 text-sm font-medium truncate mb-2">
                {recording.jobRole}
              </p>
              <div className="flex items-center text-gray-300 text-xs">
                <FiCalendar className="mr-1.5" />
                <span>{formatDate(recording.createdAt)}</span>
              </div>
            </div>
            <div className="flex items-center space-x-2 ml-3">
              {hasVideo && (
                <div className="bg-blue-500/20 rounded-lg p-1.5 border border-blue-500/30">
                  <FiVideo className="text-blue-400 text-sm" />
                </div>
              )}
              {hasVapiAudio && (
                <div className="bg-green-500/20 rounded-lg p-1.5 border border-green-500/30">
                  <FiVolume2 className="text-green-400 text-sm" />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Hover Gradient Effect */}
        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
      </motion.div>
    );
  };

  if (loading) {
    return (
      <div className="w-full px-4">
        <div className="bg-[#111113] border border-gray-800 rounded-2xl p-8">
          <div className="flex flex-col items-center justify-center py-16">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              className="text-purple-500"
            >
              <FiRefreshCw className="text-5xl" />
            </motion.div>
            <p className="text-gray-400 mt-4 text-lg font-medium">
              Loading interview recordings...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full px-4">
      <div className="bg-[#111113] border border-gray-800 rounded-2xl p-8">
        {/* Header Section */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-8">
          <div className="mb-6 lg:mb-0">
            <motion.h2
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl font-bold text-white mb-3 bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent"
            >
              Interview Recordings
            </motion.h2>
            <p className="text-gray-400 text-lg">
              Watch synchronized video with high-quality audio recordings
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <div className="text-3xl font-bold text-white">
                {recordings.length}
              </div>
              <div className="text-gray-400 text-sm">Total Recordings</div>
            </div>
            <div className="w-14 h-14 bg-purple-500/20 rounded-2xl flex items-center justify-center border border-purple-500/30">
              <FiVideo className="text-2xl text-purple-400" />
            </div>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={fetchRecordings}
              className="w-14 h-14 bg-blue-500/20 hover:bg-blue-500/30 rounded-2xl flex items-center justify-center border border-blue-500/30 transition-all duration-300"
              title="Refresh recordings"
            >
              <FiRefreshCw className="text-2xl text-blue-400" />
            </motion.button>
          </div>
        </div>

        {recordings.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <div className="relative inline-block mb-4">
              <FiVideo className="text-6xl text-gray-500 mb-4 mx-auto" />
              <div className="absolute inset-0 bg-purple-500/10 rounded-full blur-sm"></div>
            </div>
            <h3 className="text-xl text-gray-400 mb-2 font-medium">
              No recordings yet
            </h3>
            <p className="text-gray-500 mb-6 max-w-md mx-auto">
              Interview recordings will appear here after interviews are
              completed. Recordings include both video and high-quality audio.
            </p>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={fetchRecordings}
              className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-3 rounded-xl transition-all duration-300 flex items-center mx-auto font-medium shadow-lg shadow-purple-500/20"
            >
              <FiRefreshCw className="mr-2" />
              Refresh
            </motion.button>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {recordings.map((recording, index) => (
              <VideoThumbnail
                key={recording.id}
                recording={recording}
                onClick={() => openRecordingModal(recording)}
              />
            ))}
          </motion.div>
        )}

        {/* Recording Modal */}
        <AnimatePresence>
          {isModalOpen && selectedRecording && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              onClick={closeRecordingModal}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="bg-[#111113] border border-gray-800 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-800 bg-gradient-to-r from-gray-900/50 to-purple-900/10">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-2xl font-bold text-white truncate">
                      {selectedRecording.candidateName}
                    </h3>
                    <p className="text-purple-300 font-medium">
                      {selectedRecording.jobRole}
                    </p>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.1, rotate: 90 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={closeRecordingModal}
                    className="text-gray-400 hover:text-white transition-colors duration-300 p-2 hover:bg-gray-800 rounded-xl ml-4"
                  >
                    <FiX className="text-2xl" />
                  </motion.button>
                </div>

                {/* Modal Content */}
                <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
                  <div className="space-y-6">
                    {/* Video Player Section */}
                    {selectedRecording.videoRecordingUrl && (
                      <div className="bg-gray-900/30 rounded-2xl p-5 border border-gray-700/50 backdrop-blur-sm">
                        <h4 className="text-white font-semibold mb-4 flex items-center text-lg">
                          <FiVideo className="mr-3 text-blue-400 text-xl" />
                          Video Recording
                          {vapiDetails[selectedRecording.id]?.recordingUrl && (
                            <span className="ml-3 text-xs bg-green-500/20 text-green-400 px-3 py-1.5 rounded-full border border-green-500/30">
                              HQ Audio Synced
                            </span>
                          )}
                        </h4>

                        {/* Hidden Audio Element for VAPI Recording */}
                        {vapiDetails[selectedRecording.id]?.recordingUrl && (
                          <audio
                            ref={(el) => {
                              audioRefs.current[selectedRecording.id] = el;
                              if (el) {
                                el.preload = "metadata";
                                // Initialize sync when both elements are ready
                                setTimeout(() => {
                                  if (videoRefs.current[selectedRecording.id]) {
                                    initializeSyncPlayback(selectedRecording.id);
                                  }
                                }, 100);
                              }
                            }}
                            className="hidden"
                            src={vapiDetails[selectedRecording.id].recordingUrl}
                            onLoadedMetadata={() => {
                              if (videoRefs.current[selectedRecording.id]) {
                                setTimeout(() => {
                                  initializeSyncPlayback(selectedRecording.id);
                                }, 100);
                              }
                            }}
                            onError={(e) => {
                              console.error("Audio loading error:", e);
                              toast.error("Failed to load audio recording");
                            }}
                          />
                        )}

                        {/* Video Player with Sync Controls */}
                        <div className="relative rounded-xl overflow-hidden bg-black">
                          <video
                            ref={(el) => {
                              videoRefs.current[selectedRecording.id] = el;
                              if (el) {
                                el.preload = "metadata";
                                // Initialize sync when audio is also ready
                                setTimeout(() => {
                                  if (audioRefs.current[selectedRecording.id]) {
                                    initializeSyncPlayback(selectedRecording.id);
                                  }
                                }, 100);
                              }
                            }}
                            onLoadedMetadata={() => {
                              const video = videoRefs.current[selectedRecording.id];
                              if (video) {
                                setSyncPlayback((prev) => ({
                                  ...prev,
                                  [selectedRecording.id]: {
                                    ...prev[selectedRecording.id],
                                    duration: video.duration || 0,
                                    currentTime: 0,
                                  },
                                }));

                                // Initialize sync if audio is available
                                if (audioRefs.current[selectedRecording.id]) {
                                  setTimeout(() => {
                                    initializeSyncPlayback(selectedRecording.id);
                                  }, 100);
                                }
                              }
                            }}
                            onTimeUpdate={() => {
                              const video = videoRefs.current[selectedRecording.id];
                              if (video) {
                                setSyncPlayback((prev) => ({
                                  ...prev,
                                  [selectedRecording.id]: {
                                    ...prev[selectedRecording.id],
                                    currentTime: video.currentTime,
                                  },
                                }));
                              }
                            }}
                            onPlay={() => {
                              setSyncPlayback((prev) => ({
                                ...prev,
                                [selectedRecording.id]: {
                                  ...prev[selectedRecording.id],
                                  isPlaying: true,
                                },
                              }));
                            }}
                            onPause={() => {
                              setSyncPlayback((prev) => ({
                                ...prev,
                                [selectedRecording.id]: {
                                  ...prev[selectedRecording.id],
                                  isPlaying: false,
                                },
                              }));
                            }}
                            onError={(e) => {
                              console.error("Video loading error:", e);
                              toast.error("Failed to load video recording");
                            }}
                            className="w-full rounded-lg"
                            muted={true} // Always muted, we use separate audio
                            controls={false}
                            playsInline
                          >
                            <source
                              src={selectedRecording.videoRecordingUrl}
                              type="video/mp4"
                            />
                            Your browser does not support the video tag.
                          </video>

                          {/* Custom Sync Controls */}
                          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-5">
                            <div className="flex items-center space-x-4">
                              <motion.button
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() => {
                                  if (syncPlayback[selectedRecording.id]?.isPlaying) {
                                    pauseSync(selectedRecording.id);
                                  } else {
                                    playSync(selectedRecording.id);
                                  }
                                }}
                                className="bg-white/20 hover:bg-white/30 rounded-full p-4 transition-all duration-300 border border-white/20"
                              >
                                {syncPlayback[selectedRecording.id]?.isPlaying ? (
                                  <FiPause className="text-white text-lg" />
                                ) : (
                                  <FiPlay className="text-white text-lg ml-0.5" />
                                )}
                              </motion.button>

                              {vapiDetails[selectedRecording.id]?.recordingUrl && (
                                <motion.button
                                  whileHover={{ scale: 1.05 }}
                                  whileTap={{ scale: 0.95 }}
                                  onClick={() => toggleMuteVideo(selectedRecording.id)}
                                  className="text-white hover:text-gray-300 transition-colors p-2"
                                  title={
                                    syncPlayback[selectedRecording.id]?.isMuted
                                      ? "Unmute HQ Audio"
                                      : "Mute HQ Audio"
                                  }
                                >
                                  {syncPlayback[selectedRecording.id]?.isMuted ? (
                                    <FiVolumeX size={20} />
                                  ) : (
                                    <FiVolume2 size={20} />
                                  )}
                                </motion.button>
                              )}

                              <div className="flex-1 flex items-center space-x-3">
                                <span className="text-white text-sm font-mono min-w-[45px] font-medium">
                                  {formatTime(
                                    syncPlayback[selectedRecording.id]?.currentTime || 0
                                  )}
                                </span>
                                <input
                                  type="range"
                                  min="0"
                                  max={
                                    syncPlayback[selectedRecording.id]?.duration || 100
                                  }
                                  value={
                                    syncPlayback[selectedRecording.id]?.currentTime || 0
                                  }
                                  onChange={(e) =>
                                    seekSync(
                                      selectedRecording.id,
                                      parseFloat(e.target.value)
                                    )
                                  }
                                  className="flex-1 h-2 bg-white/30 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-lg"
                                />
                                <span className="text-white text-sm font-mono min-w-[45px] font-medium">
                                  {formatTime(
                                    syncPlayback[selectedRecording.id]?.duration || 0
                                  )}
                                </span>
                              </div>

                              {vapiDetails[selectedRecording.id]?.recordingUrl && (
                                <div className="flex items-center space-x-2 bg-green-500/20 px-3 py-2 rounded-lg border border-green-500/30">
                                  <FiVolume2 className="text-green-400 text-sm" />
                                  <span className="text-green-400 text-xs font-medium">
                                    HQ Audio
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Separate Audio Player Section for VAPI */}
                    {vapiDetails[selectedRecording.id]?.recordingUrl && (
                      <div className="bg-gray-900/30 rounded-2xl p-5 border border-gray-700/50 backdrop-blur-sm">
                        <h4 className="text-white font-semibold mb-4 flex items-center text-lg">
                          <FiVolume2 className="mr-3 text-green-400 text-xl" />
                          High-Quality Audio Recording
                          <span className="ml-3 text-xs bg-purple-500/20 text-purple-400 px-3 py-1.5 rounded-full border border-purple-500/30">
                            VAPI Audio
                          </span>
                        </h4>
                        <div className="bg-black/50 rounded-xl p-4 border border-gray-700/30">
                          <audio
                            controls
                            className="w-full"
                            src={vapiDetails[selectedRecording.id].recordingUrl}
                            onPlay={() => {
                              // Pause the synced playback if separate audio is played
                              if (syncPlayback[selectedRecording.id]?.isPlaying) {
                                pauseSync(selectedRecording.id);
                              }
                            }}
                          />
                        </div>
                        <p className="text-gray-400 text-sm mt-3 flex items-center">
                          <FiHeadphones className="mr-2 text-purple-400" />
                          Listen to the high-quality VAPI audio recording separately
                        </p>
                      </div>
                    )}

                    {/* Recording Info */}
                    <div className="bg-gray-900/30 rounded-2xl p-5 border border-gray-700/50 backdrop-blur-sm">
                      <h4 className="text-white font-semibold mb-4 text-lg">
                        Recording Information
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
                        <div className="space-y-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-purple-500/20 rounded-xl flex items-center justify-center border border-purple-500/30">
                              <FiUser className="text-purple-400" />
                            </div>
                            <div>
                              <span className="text-gray-400 block text-xs uppercase tracking-wide">
                                Candidate
                              </span>
                              <p className="text-white font-medium">
                                {selectedRecording.candidateName}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center border border-blue-500/30">
                              <FiMail className="text-blue-400" />
                            </div>
                            <div>
                              <span className="text-gray-400 block text-xs uppercase tracking-wide">
                                Email
                              </span>
                              <p className="text-white font-medium">
                                {selectedRecording.candidateEmail ||
                                  "Not provided"}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="space-y-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-green-500/20 rounded-xl flex items-center justify-center border border-green-500/30">
                              <FiVideo className="text-green-400" />
                            </div>
                            <div>
                              <span className="text-gray-400 block text-xs uppercase tracking-wide">
                                Job Role
                              </span>
                              <p className="text-white font-medium">
                                {selectedRecording.jobRole}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-amber-500/20 rounded-xl flex items-center justify-center border border-amber-500/30">
                              <FiCalendar className="text-amber-400" />
                            </div>
                            <div>
                              <span className="text-gray-400 block text-xs uppercase tracking-wide">
                                Recorded
                              </span>
                              <p className="text-white font-medium">
                                {formatDate(selectedRecording.createdAt)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Summary Stats */}
        {recordings.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <div className="bg-gradient-to-br from-gray-900/50 to-purple-900/20 rounded-2xl p-5 text-center border border-gray-700/50 backdrop-blur-sm">
              <div className="text-3xl font-bold text-white mb-2">
                {recordings.length}
              </div>
              <div className="text-gray-400 text-sm font-medium">
                Total Recordings
              </div>
            </div>
            <div className="bg-gradient-to-br from-gray-900/50 to-blue-900/20 rounded-2xl p-5 text-center border border-gray-700/50 backdrop-blur-sm">
              <div className="text-3xl font-bold text-white mb-2">
                {recordings.filter((r) => r.vapiCallId).length}
              </div>
              <div className="text-gray-400 text-sm font-medium">
                VAPI Recordings
              </div>
            </div>
            <div className="bg-gradient-to-br from-gray-900/50 to-green-900/20 rounded-2xl p-5 text-center border border-gray-700/50 backdrop-blur-sm">
              <div className="text-3xl font-bold text-white mb-2">
                {
                  recordings.filter(
                    (r) => r.vapiCallId && vapiDetails[r.id]?.recordingUrl
                  ).length
                }
              </div>
              <div className="text-gray-400 text-sm font-medium">
                Audio Loaded
              </div>
            </div>
            <div className="bg-gradient-to-br from-gray-900/50 to-amber-900/20 rounded-2xl p-5 text-center border border-gray-700/50 backdrop-blur-sm">
              <div className="text-3xl font-bold text-white mb-2">
                {
                  recordings.filter(
                    (r) =>
                      r.vapiCallId &&
                      r.videoRecordingUrl &&
                      vapiDetails[r.id]?.recordingUrl
                  ).length
                }
              </div>
              <div className="text-gray-400 text-sm font-medium">
                Ready to Sync
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}