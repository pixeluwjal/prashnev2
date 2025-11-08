// components/InterviewWebcam.tsx
"use client";

import { InterviewData, InterviewState } from "@/types/interview";
import { motion } from "framer-motion";
import { 
  FiVideo, 
  FiMic, 
  FiStopCircle, 
  FiLoader,
  FiCheckCircle,
  FiCamera,
  FiCameraOff,
  FiRadio,
  FiClock,
  FiAward,
  FiUser,
  FiRefreshCw,
  FiEye,
  FiUsers,
  FiAlertTriangle,
  FiMaximize,
  FiMinimize,
  FiMonitor
} from "react-icons/fi";
import Webcam from "react-webcam";
import { useProctoring } from "@/hooks/useProctoring";
import { useEffect, useRef, useState } from "react";

interface InterviewWebcamProps {
  state: InterviewState;
  isRecording: boolean;
  recordingTime: number;
  onStartInterview: () => void;
  onStopInterview: () => void;
  onRetakeInterview?: () => void;
  interview: InterviewData;
  callId: string | null;
  isVapiReady?: boolean;
  webcamRef: React.RefObject<Webcam>;
  initializeCamera: () => Promise<boolean>;
}

export default function InterviewWebcam({
  state,
  isRecording,
  recordingTime,
  onStartInterview,
  onStopInterview,
  onRetakeInterview,
  interview,
  callId,
  isVapiReady = true,
  webcamRef,
  initializeCamera,
}: InterviewWebcamProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isCameraInitialized, setIsCameraInitialized] = useState(false);

  // Initialize camera on component mount
  useEffect(() => {
    const initCamera = async () => {
      if (state.callStatus === "idle" && !isCameraInitialized) {
        const success = await initializeCamera();
        setIsCameraInitialized(success);
      }
    };
    
    initCamera();
  }, [state.callStatus, initializeCamera, isCameraInitialized]);

  // Use the proctoring hook with webcam video element
  const proctoring = useProctoring(
    webcamRef.current?.video ?? null, 
    state.isCallActive
  );

  // Draw detections on canvas when they change
  useEffect(() => {
    if (state.isCallActive && proctoring.isReady) {
      proctoring.drawDetections(canvasRef.current);
    }
  }, [proctoring.state, state.isCallActive, proctoring.isReady]);

  // Auto-terminate on too many violations
  useEffect(() => {
    if (state.isCallActive && proctoring.state.totalViolations >= 3) {
      console.log("🚨 Maximum violations reached. Auto-terminating...");
      onStopInterview();
    }
  }, [proctoring.state.totalViolations, state.isCallActive, onStopInterview]);

  const getStatusInfo = () => {
    if (state.callStatus === "processing") {
      return `${state.processingStep}`;
    } else if (state.callStatus === "completed") {
      return "Interview completed successfully!";
    } else if (state.isCallActive) {
      const minutes = Math.floor(recordingTime / 60);
      const seconds = recordingTime % 60;
      return `Interview active • ${minutes}:${seconds.toString().padStart(2, '0')} • ${interview.duration} min total`;
    } else if (interview.status === "completed") {
      return "This interview has been completed. Thank you!";
    } else {
      return 'Ready to begin your interview session';
    }
  };

  const getStatusColor = () => {
    if (state.callStatus === "processing") return "from-blue-500/10 to-blue-600/10 border-blue-500/20 text-blue-300";
    if (state.callStatus === "completed") return "from-green-500/10 to-green-600/10 border-green-500/20 text-green-300";
    if (state.isCallActive) {
      if (proctoring.state.totalViolations > 0) {
        return "from-orange-500/10 to-orange-600/10 border-orange-500/20 text-orange-300";
      }
      return "from-purple-500/10 to-purple-600/10 border-purple-500/20 text-purple-300";
    }
    return "from-gray-500/10 to-gray-600/10 border-gray-500/20 text-gray-300";
  };

  const getStatusIcon = () => {
    if (state.callStatus === "processing") return <FiLoader className="animate-spin text-blue-400" />;
    if (state.callStatus === "completed") return <FiCheckCircle className="text-green-400" />;
    if (state.isCallActive) return <FiRadio className="text-purple-400" />;
    return <FiCamera className="text-gray-400" />;
  };

  // Check if there are any proctoring alerts
  const hasProctoringAlerts = proctoring.state.alerts.length > 0 && state.isCallActive;
  const hasSecurityViolations = !proctoring.state.isTabActive || !proctoring.state.isWindowFocused;

  const videoConstraints = {
    width: 640,
    height: 480,
    frameRate: { ideal: 30, max: 30 },
    facingMode: "user",
  };

  // Security overlay component
  const SecurityOverlay = () => (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="absolute inset-0 bg-red-900/80 flex items-center justify-center rounded-2xl z-20 backdrop-blur-sm"
    >
      <div className="text-center p-8 max-w-md">
        <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-red-500/30">
          <FiAlertTriangle className="text-3xl text-red-400" />
        </div>
        <h3 className="text-2xl font-bold text-white mb-3">Security Violation</h3>
        <p className="text-red-300 text-lg mb-4">
          {!proctoring.state.isTabActive && "Please return to the interview tab\n"}
          {!proctoring.state.isWindowFocused && "Please focus on the interview window\n"}
          {proctoring.state.alerts.map(alert => alert).join('\n')}
        </p>
        <p className="text-red-200 text-sm">
          Violations: {proctoring.state.totalViolations}/3
        </p>
      </div>
    </motion.div>
  );

  return (
    <div className="bg-[#111113] rounded-2xl border border-gray-800 p-6 relative overflow-hidden shadow-2xl shadow-purple-500/5">
      {/* Security Violation Overlay */}
      {state.isCallActive && hasSecurityViolations && <SecurityOverlay />}

      {/* Processing Overlay */}
      {state.callStatus === "processing" && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-0 bg-black/95 flex items-center justify-center rounded-2xl z-10 backdrop-blur-sm"
        >
          <div className="text-center p-8 max-w-md">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="w-20 h-20 bg-gradient-to-br from-blue-500/20 to-blue-600/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-blue-500/30"
            >
              <FiLoader className="text-3xl text-blue-400" />
            </motion.div>
            <h3 className="text-2xl font-bold text-white mb-3">Processing Interview</h3>
            <p className="text-blue-300 text-lg mb-2">{state.processingStep}</p>
            <p className="text-gray-400 text-sm">Please wait while we save your interview data...</p>
          </div>
        </motion.div>
      )}

      {/* Webcam View */}
      <div className="bg-black rounded-2xl aspect-video mb-6 overflow-hidden relative border border-gray-700 group">
        <Webcam
          ref={webcamRef}
          audio={false}
          screenshotFormat="image/jpeg"
          videoConstraints={videoConstraints}
          className="w-full h-full object-cover"
          mirrored={true}
        />
        
        {/* Canvas Overlay for Face Detection */}
        {state.isCallActive && proctoring.isReady && (
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none"
          />
        )}
        
        {/* Security Status */}
        {state.isCallActive && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute top-4 left-4 right-4 z-10 flex justify-between"
          >
            {/* Security Indicators */}
            <div className="flex space-x-2">
              <div className={`flex items-center space-x-1 px-3 py-2 rounded-xl backdrop-blur-sm border ${
                proctoring.state.isTabActive 
                  ? 'bg-green-500/20 text-green-300 border-green-500/30' 
                  : 'bg-red-500/20 text-red-300 border-red-500/30'
              }`}>
                <FiMonitor className="text-sm" />
                <span className="text-sm font-medium">
                  {proctoring.state.isTabActive ? 'Tab Active' : 'Tab Switched!'}
                </span>
              </div>
              
              <div className={`flex items-center space-x-1 px-3 py-2 rounded-xl backdrop-blur-sm border ${
                proctoring.state.isWindowFocused 
                  ? 'bg-green-500/20 text-green-300 border-green-500/30' 
                  : 'bg-red-500/20 text-red-300 border-red-500/30'
              }`}>
                <FiMaximize className="text-sm" />
                <span className="text-sm font-medium">
                  {proctoring.state.isWindowFocused ? 'Focused' : 'Minimized!'}
                </span>
              </div>
            </div>

            {/* Recording Indicator */}
            {isRecording && (
              <div className="bg-gradient-to-br from-red-500/20 to-red-600/20 text-red-300 px-4 py-2 rounded-xl border border-red-500/30 backdrop-blur-sm flex items-center space-x-2">
                <div className="w-3 h-3 bg-red-400 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium">REC • {Math.floor(recordingTime / 60)}:{String(recordingTime % 60).padStart(2, '0')}</span>
              </div>
            )}
          </motion.div>
        )}

        {/* Proctoring Status */}
        {state.isCallActive && proctoring.isReady && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute bottom-4 left-4 bg-gradient-to-br from-purple-500/20 to-purple-600/10 px-4 py-2 rounded-xl border border-purple-500/30 backdrop-blur-sm z-10"
          >
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-1">
                <FiEye className={`text-sm ${
                  proctoring.state.isFaceDetected ? 'text-green-400' : 'text-red-400'
                }`} />
                <span className="text-purple-300 text-sm">
                  {proctoring.state.isFaceDetected ? 'Face OK' : 'No Face'}
                </span>
              </div>
              
              {proctoring.state.isMultipleFaces && (
                <div className="flex items-center space-x-1">
                  <FiUsers className="text-amber-400 text-sm" />
                  <span className="text-amber-300 text-sm">Multiple</span>
                </div>
              )}

              <div className="flex items-center space-x-1">
                <div className={`w-2 h-2 rounded-full ${
                  proctoring.state.isLookingAway ? 'bg-red-400' : 'bg-green-400'
                }`} />
                <span className="text-purple-300 text-sm">
                  {proctoring.state.isLookingAway ? 'Away' : 'Focused'}
                </span>
              </div>
            </div>
          </motion.div>
        )}

        {/* Violation Counter */}
        {state.isCallActive && proctoring.state.totalViolations > 0 && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute bottom-4 right-4 bg-gradient-to-br from-orange-500/20 to-orange-600/20 text-orange-300 px-4 py-2 rounded-xl border border-orange-500/30 backdrop-blur-sm z-10"
          >
            <div className="flex items-center space-x-2">
              <FiAlertTriangle className="text-orange-400 text-sm" />
              <span className="text-sm font-medium">
                Violations: {proctoring.state.totalViolations}/3
              </span>
            </div>
          </motion.div>
        )}
      </div>

      {/* Controls */}
      <div className="flex justify-center mb-6">
        {!state.isCallActive && state.callStatus !== "processing" && state.callStatus !== "completed" ? (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onStartInterview}
            disabled={interview.status === "completed" || state.callStatus === "processing" || !isVapiReady || !isCameraInitialized}
            className={`px-8 py-4 rounded-2xl flex items-center space-x-3 text-lg font-semibold transition-all duration-300 shadow-2xl ${
              interview.status === "completed" || state.callStatus === "processing" || !isVapiReady || !isCameraInitialized
                ? "bg-gradient-to-br from-gray-600 to-gray-700 text-gray-400 cursor-not-allowed"
                : "bg-gradient-to-br from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white hover:shadow-purple-500/30"
            }`}
          >
            <FiVideo className="text-xl" />
            <span>
              {!isVapiReady ? "Initializing..." : 
               !isCameraInitialized ? "Camera Loading..." :
               interview.status === "completed" ? "Interview Completed" : "Begin Interview"}
            </span>
          </motion.button>
        ) : (
          state.callStatus === "active" && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onStopInterview}
              className="bg-gradient-to-br from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white px-8 py-4 rounded-2xl flex items-center space-x-3 text-lg font-semibold transition-all duration-300 shadow-2xl hover:shadow-red-500/30"
            >
              <FiStopCircle className="text-xl" />
              <span>End Session</span>
            </motion.button>
          )
        )}
      </div>

      {/* Status Card */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`p-5 rounded-2xl border backdrop-blur-sm bg-gradient-to-br ${getStatusColor()} mb-4`}
      >
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center border border-white/10">
            {getStatusIcon()}
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium">
              {getStatusInfo()}
            </p>
            {state.callStatus === "active" && (
              <div className="space-y-1 mt-2">
                <p className="text-xs opacity-80">
                  AI Assistant: "Welcome to your secure interview session"
                </p>
                <p className="text-xs opacity-60 text-green-400">
                  ✓ Video recording active • AI Proctoring Active • Full Screen Locked
                </p>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* Security Status */}
      {state.isCallActive && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-blue-500/10 to-blue-600/10 border border-blue-500/20 text-blue-300 p-4 rounded-2xl mb-4 backdrop-blur-sm"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center border border-blue-500/30">
                <FiMaximize className="text-blue-400 text-sm" />
              </div>
              <div>
                <p className="text-sm font-medium">Security Monitoring Active</p>
                <div className="flex items-center space-x-4 text-xs opacity-80 mt-1">
                  <span className={proctoring.state.isTabActive ? 'text-green-400' : 'text-red-400'}>
                    Tab: {proctoring.state.isTabActive ? '✅' : '❌'}
                  </span>
                  <span className={proctoring.state.isWindowFocused ? 'text-green-400' : 'text-red-400'}>
                    Focus: {proctoring.state.isWindowFocused ? '✅' : '❌'}
                  </span>
                  <span className={proctoring.state.isFullScreen ? 'text-green-400' : 'text-yellow-400'}>
                    Fullscreen: {proctoring.state.isFullScreen ? '✅' : '⚠️'}
                  </span>
                  <span>Face: {proctoring.state.isFaceDetected ? '✅' : '❌'}</span>
                </div>
              </div>
            </div>
            {hasProctoringAlerts && (
              <div className="flex items-center space-x-1 text-red-400">
                <FiAlertTriangle className="text-sm" />
                <span className="text-xs">{proctoring.state.alerts.length} alert(s)</span>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* Interview Details */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-sm"
      >
        <div className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 rounded-xl p-4 border border-gray-700/50">
          <div className="flex items-center space-x-2 mb-2">
            <FiClock className="text-blue-400 text-sm" />
            <div className="text-gray-400 text-xs">Duration</div>
          </div>
          <div className="text-white font-bold text-lg">{interview.duration} min</div>
        </div>
        
        <div className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 rounded-xl p-4 border border-gray-700/50">
          <div className="flex items-center space-x-2 mb-2">
            <FiAward className="text-purple-400 text-sm" />
            <div className="text-gray-400 text-xs">Difficulty</div>
          </div>
          <div className="text-white font-bold text-lg capitalize">{interview.difficulty}</div>
        </div>
        
        <div className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 rounded-xl p-4 border border-gray-700/50">
          <div className="flex items-center space-x-2 mb-2">
            <FiUser className="text-green-400 text-sm" />
            <div className="text-gray-400 text-xs">Level</div>
          </div>
          <div className="text-white font-bold text-lg capitalize">{interview.experienceLevel}</div>
        </div>
        
        <div className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 rounded-xl p-4 border border-gray-700/50">
          <div className="flex items-center space-x-2 mb-2">
            <FiVideo className="text-amber-400 text-sm" />
            <div className="text-gray-400 text-xs">Security</div>
          </div>
          <div className="text-white font-bold text-sm">
            {proctoring.isReady ? 'Locked' : 'Loading...'}
          </div>
        </div>
      </motion.div>
    </div>
  );
}