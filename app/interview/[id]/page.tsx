// app/interview/[id]/page.tsx - COMPLETE FIXED VERSION
"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { InterviewData, InterviewState } from "@/types/interview";
import { apiService } from "@/lib/apiService";
import { useVideoRecording } from "@/hooks/useVideoRecording";
import { useInterviewProcessor } from "@/hooks/useInterviewProcessor";
import { useVapi } from "@/hooks/useVapi";
import { useProctoring } from "@/hooks/useProctoring";
import InterviewHeader from "@/components/InterviewHeader";
import InterviewWebcam from "@/components/InterviewWebcam";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import { motion, AnimatePresence } from "framer-motion";
import { FiAlertTriangle, FiInfo, FiX, FiShield } from "react-icons/fi";

interface Notification {
  id: string;
  type: 'warning' | 'violation' | 'info';
  message: string;
  timestamp: number;
}

export default function InterviewPage() {
  const router = useRouter();
  const params = useParams();
  const idFromUrl = params.id as string;

  const [interview, setInterview] = useState<InterviewData | null>(null);
  const [callId, setCallId] = useState<string | null>(null);
  const [state, setState] = useState<InterviewState>({
    loading: true,
    error: null,
    isCallActive: false,
    callStatus: "idle",
    isRecordingVideo: false,
    processingStep: "",
  });

  // Track if we've started recording to prevent double starts
  const hasRecordingStartedRef = useRef(false);
  const terminationWarningShownRef = useRef(false);

  // Notifications state
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // Add notification function
  const addNotification = useCallback((type: 'warning' | 'violation' | 'info', message: string) => {
    const newNotification: Notification = {
      id: Date.now().toString(),
      type,
      message,
      timestamp: Date.now(),
    };

    setNotifications(prev => [newNotification, ...prev.slice(0, 4)]);

    setTimeout(() => {
      setNotifications(prev => prev.filter(notif => notif.id !== newNotification.id));
    }, 8000);
  }, []);

  // Remove notification
  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(notif => notif.id !== id));
  }, []);

  // Custom hooks
  const { 
    webcamRef,
    startVideoRecording, 
    stopVideoRecording, 
    initializeCamera,
    cleanupCamera,
    isRecording,
    recordingTime,
    isInitialized: isCameraInitialized 
  } = useVideoRecording(idFromUrl);

  const { processCompletedInterview } = useInterviewProcessor(
    interview,
    idFromUrl
  );

  // Proctoring hook with all security features
  const proctoring = useProctoring(webcamRef.current?.video ?? null, state.isCallActive);

  // Vapi event handlers
  const handleCallStart = useCallback(async () => {
    console.log("✅ Call started successfully");

    try {
      console.log("🎥 Starting video recording with Vapi call...");
      if (!hasRecordingStartedRef.current) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        await startVideoRecording();
        hasRecordingStartedRef.current = true;
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }

      setState((prev) => ({
        ...prev,
        isCallActive: true,
        callStatus: "active",
        error: null,
      }));

      addNotification('info', 'Interview started! Security monitoring is active.');

    } catch (error) {
      console.error("❌ Failed to start video recording with Vapi:", error);
      console.log("⚠️ Continuing interview without video recording...");
      setState((prev) => ({
        ...prev,
        isCallActive: true,
        callStatus: "active",
        error: "Video recording failed, but interview will continue",
      }));
      addNotification('warning', 'Video recording failed, but interview will continue');
    }
  }, [startVideoRecording, addNotification]);

  const handleCallEnd = useCallback(() => {
    console.log("🛑 Call ended, starting processing...");
    console.log("📞 Call ID at end:", callId);

    setState((prev) => ({
      ...prev,
      isCallActive: false,
      callStatus: "processing",
      processingStep: "Processing interview...",
    }));

    hasRecordingStartedRef.current = false;

    addNotification('info', 'Interview completed! Processing your results...');

    setTimeout(() => {
      handleProcessInterview();
    }, 2000);
  }, [callId, addNotification]);

  const handleCallIdUpdate = useCallback((newCallId: string) => {
    console.log("📞 Call ID updated in handler:", newCallId);
    setCallId(newCallId);
  }, []);

  const handleVapiError = useCallback((error: string) => {
    console.error("❌ Vapi error:", error);
    hasRecordingStartedRef.current = false;
    setState((prev) => ({
      ...prev,
      error,
      isCallActive: false,
      callStatus: "error",
    }));
    addNotification('violation', `System error: ${error}`);
  }, [addNotification]);

  // Vapi hook - INITIALIZE WITH HANDLERS
  const {
    startInterview: startVapiInterview,
    stopInterview: stopVapiInterview,
    getCurrentCallId,
    getWebCallData,
    isVapiReady,
    isInitializing: isVapiInitializing,
    checkMicrophoneStatus,
  } = useVapi(
    interview,
    handleCallStart,
    handleCallEnd,
    handleCallIdUpdate,
    handleVapiError
  );

  // Process interview function
  const handleProcessInterview = async () => {
    try {
      console.log("🔄 Starting interview processing...");

      let currentCallId = callId || getCurrentCallId();

      console.log("🔍 Call ID sources:", {
        fromState: callId,
        fromHook: getCurrentCallId(),
        final: currentCallId,
      });

      if (!currentCallId) {
        console.log("⏳ No call ID found, waiting and retrying...");
        await new Promise((resolve) => setTimeout(resolve, 1000));
        currentCallId = callId || getCurrentCallId();
        console.log("🔍 Call ID after retry:", currentCallId);
      }

      if (!currentCallId) {
        const webCallData = getWebCallData?.();
        console.log("🔍 Web call data fallback:", webCallData);
        if (webCallData?.id) {
          currentCallId = webCallData.id;
          console.log("✅ Using web call ID as fallback:", currentCallId);
        }
      }

      if (!currentCallId) {
        console.error("❌ No call ID available from any source");
        throw new Error("No call ID available for processing.");
      }

      console.log("📞 Processing with call ID:", currentCallId);

      const result = await processCompletedInterview(
        currentCallId,
        stopVideoRecording,
        (step: string) => {
          console.log("📝 Processing step:", step);
          setState((prev) => ({ ...prev, processingStep: step }));
        }
      );

      if (result.success) {
        console.log("🎉 Interview processing completed!");
        setState((prev) => ({
          ...prev,
          callStatus: "completed",
          processingStep: "",
          isCallActive: false,
        }));

        const updatedResult = await apiService.getInterview(idFromUrl);
        if (updatedResult.interview) {
          setInterview(updatedResult.interview);
        }

        console.log("✅ Interview completed successfully.");
      } else {
        throw new Error("Processing failed");
      }
    } catch (error) {
      console.error("❌ Error processing interview:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      setState((prev) => ({
        ...prev,
        error: `Failed to process interview: ${errorMessage}`,
        callStatus: "error",
        processingStep: "",
      }));
    }
  };

  // Auto-terminate function
  const handleAutoTerminate = useCallback(async () => {
    try {
      console.log("🛑 Auto-terminating interview due to security violations...");

      await stopVapiInterview();

      if (isRecording) {
        await stopVideoRecording();
      }

      if (interview) {
        const securityDetails = {
          tabActive: proctoring.state.isTabActive,
          windowFocused: proctoring.state.isWindowFocused,
          fullScreen: proctoring.state.isFullScreen,
          faceDetected: proctoring.state.isFaceDetected,
          multipleFaces: proctoring.state.isMultipleFaces,
          lookingAway: proctoring.state.isLookingAway,
          lastDetectionTime: proctoring.state.lastDetectionTime,
          warnings: proctoring.state.warnings,
          violations: proctoring.state.violations,
        };

        await apiService.updateInterview(idFromUrl, {
          status: "terminated",
          terminationReason: "Maximum security violations exceeded",
          violations: proctoring.state.violations,
          totalViolations: proctoring.state.totalViolations,
          securityDetails: securityDetails,
          terminatedAt: new Date().toISOString(),
        });
      }

      console.log("✅ Interview terminated due to security violations");
    } catch (error) {
      console.error("❌ Error during auto-termination:", error);
    }
  }, [stopVapiInterview, stopVideoRecording, isRecording, interview, idFromUrl, proctoring.state]);

  // Monitor proctoring violations and terminate interview if needed
  useEffect(() => {
    if (
      state.isCallActive &&
      proctoring.state.totalViolations >= 3 &&
      !terminationWarningShownRef.current
    ) {
      console.log("🚨 Maximum security violations reached (3/3). Terminating interview...");
      terminationWarningShownRef.current = true;

      addNotification('violation', 'INTERVIEW TERMINATED: Maximum security violations exceeded.');
      handleAutoTerminate();
    }
  }, [proctoring.state.totalViolations, state.isCallActive, addNotification, handleAutoTerminate]);

  // Monitor proctoring alerts and convert to notifications
  useEffect(() => {
    if (state.isCallActive && proctoring.state.alerts.length > 0) {
      const latestAlert = proctoring.state.alerts[0];
      const isNewAlert = !notifications.some(notif => notif.message.includes(latestAlert));

      if (isNewAlert) {
        if (latestAlert.includes('⚠️ Warning')) {
          addNotification('warning', latestAlert.replace('⚠️ Warning', 'Warning'));
        } else if (latestAlert.includes('🚨 Violation')) {
          addNotification('violation', latestAlert.replace('🚨 Violation:', 'Violation:'));
        } else {
          addNotification('warning', latestAlert);
        }
      }
    }
  }, [proctoring.state.alerts, state.isCallActive, notifications, addNotification]);

  // Monitor warnings count for special notifications
  useEffect(() => {
    if (state.isCallActive && proctoring.state.warnings > 0) {
      if (proctoring.state.warnings === 3) {
        addNotification('warning', `You have ${proctoring.state.warnings}/5 warnings. Please maintain proper interview conduct.`);
      }
      if (proctoring.state.warnings === 5) {
        addNotification('violation', 'Maximum warnings reached! Further issues will result in violations.');
      }
    }
  }, [proctoring.state.warnings, state.isCallActive, addNotification]);

  // Monitor violations for critical notifications
  useEffect(() => {
    if (state.isCallActive && proctoring.state.totalViolations > 0) {
      if (proctoring.state.totalViolations === 1) {
        addNotification('violation', `Violation 1/3 recorded. This is a serious security issue.`);
      }
      if (proctoring.state.totalViolations === 2) {
        addNotification('violation', `Violation 2/3 recorded. One more violation will terminate the interview.`);
      }
    }
  }, [proctoring.state.totalViolations, state.isCallActive, addNotification]);

  // Real-time security monitoring
  useEffect(() => {
    if (state.isCallActive) {
      if (!proctoring.state.isTabActive && !proctoring.state.violations.includes('tab_switch')) {
        console.log("⚠️ Security Warning: Tab switched away from interview");
      }
      if (!proctoring.state.isWindowFocused && !proctoring.state.violations.includes('window_blur')) {
        console.log("⚠️ Security Warning: Window lost focus");
      }
      if (!proctoring.state.isFaceDetected && !proctoring.state.violations.includes('no_face')) {
        console.log("⚠️ Security Warning: No face detected");
      }
      if (proctoring.state.isMultipleFaces && !proctoring.state.violations.includes('multiple_faces')) {
        console.log("⚠️ Security Warning: Multiple faces detected");
      }
    }
  }, [
    proctoring.state.isTabActive,
    proctoring.state.isWindowFocused,
    proctoring.state.isFaceDetected,
    proctoring.state.isMultipleFaces,
    proctoring.state.violations,
    state.isCallActive
  ]);

  // Fetch interview data
  useEffect(() => {
    let isMounted = true;

    async function fetchInterviewData() {
      if (!idFromUrl) {
        if (isMounted) {
          setState((prev) => ({
            ...prev,
            error: "No interview ID provided",
            loading: false,
          }));
        }
        return;
      }

      try {
        if (isMounted) {
          setState((prev) => ({ ...prev, loading: true, error: null }));
        }
        console.log("📋 Fetching interview data for ID:", idFromUrl);

        const result = await apiService.getInterview(idFromUrl);

        if (!isMounted) return;

        if (result.interview) {
          console.log("✅ Interview found:", result.interview);

          const interviewData: InterviewData = {
            id: result.interview.id,
            candidateId: result.interview.candidateId,
            hrId: result.interview.hrId,
            candidate: {
              id: result.interview.candidate?.id || result.interview.candidateId,
              name: result.interview.candidate?.name || "Candidate Name",
              email: result.interview.candidate?.email || "",
              skills: result.interview.candidate?.skills || [],
              experience: result.interview.candidate?.experience || 0,
              education: result.interview.candidate?.education || [],
              summary: result.interview.candidate?.summary || "",
            },
            candidateName: result.interview.candidate?.name || result.interview.candidateName || "Candidate Name",
            position: result.interview.position || result.interview.jobRole || "Data Scientist",
            company: result.interview.company || "Our Company",
            jobRole: result.interview.jobRole || result.interview.position || "Data Scientist",
            status: result.interview.status || "scheduled",
            duration: result.interview.duration || 45,
            experienceLevel: result.interview.experienceLevel || "mid",
            difficulty: result.interview.difficulty || "intermediate",
            keySkills: result.interview.keySkills || [],
            keyFocusAreas: result.interview.keyFocusAreas || [],
            customQuestions: result.interview.customQuestions || [],
            scheduledAt: result.interview.scheduledAt || new Date().toISOString(),
            createdAt: result.interview.createdAt || new Date().toISOString(),
            updatedAt: result.interview.updatedAt || new Date().toISOString(),
          };

          console.log("✅ Processed interview data:", interviewData);
          setInterview(interviewData);

          if (interviewData.status === "completed" || interviewData.status === "terminated") {
            setState((prev) => ({
              ...prev,
              callStatus: "completed",
              isCallActive: false,
              loading: false,
            }));
          } else {
            setState((prev) => ({
              ...prev,
              callStatus: "idle",
              isCallActive: false,
              loading: false,
            }));
          }
        } else {
          console.error("❌ No interview data in response:", result);
          throw new Error("No interview data found in response");
        }
      } catch (err: any) {
        console.error("❌ Error fetching interview:", err);
        if (isMounted) {
          setState((prev) => ({
            ...prev,
            error: err.message || "Failed to load interview",
            loading: false,
          }));
        }
      }
    }

    fetchInterviewData();

    return () => {
      isMounted = false;
    };
  }, [idFromUrl]);

  // Update recording state
  useEffect(() => {
    setState((prev) => ({ ...prev, isRecordingVideo: isRecording }));
  }, [isRecording]);

  // Check microphone permissions before starting
  const checkAndStartInterview = async () => {
    try {
      console.log("🎤 Checking microphone permissions...");
      setState((prev) => ({
        ...prev,
        processingStep: "Checking microphone permissions...",
      }));

      const hasMicrophoneAccess = await checkMicrophoneStatus();

      if (!hasMicrophoneAccess) {
        throw new Error("Microphone access is required for the interview. Please allow microphone permissions and try again.");
      }

      console.log("✅ Microphone check passed, starting interview...");
      await handleStartInterview();
    } catch (error) {
      console.error("❌ Microphone check failed:", error);
      const errorMessage = error instanceof Error ? error.message : "Microphone access denied";
      setState((prev) => ({
        ...prev,
        error: errorMessage,
        callStatus: "error",
        processingStep: "",
      }));
    }
  };

  const handleStartInterview = async () => {
    try {
      console.log("🚀 Starting interview process...");

      setState((prev) => ({
        ...prev,
        callStatus: "starting",
        error: null,
        processingStep: "Initializing security features...",
      }));

      if (!interview) {
        throw new Error("Interview data not loaded");
      }

      if (!isVapiReady) {
        if (isVapiInitializing) {
          throw new Error("Voice assistant is still initializing. Please wait a moment and try again.");
        } else {
          throw new Error("Voice assistant failed to initialize. Please refresh the page.");
        }
      }

      setCallId(null);
      hasRecordingStartedRef.current = false;
      terminationWarningShownRef.current = false;
      proctoring.resetViolations();
      setNotifications([]);

      console.log("🔒 Security features initialized");
      setState((prev) => ({
        ...prev,
        processingStep: "Starting secure interview session...",
      }));

      await new Promise((resolve) => setTimeout(resolve, 1000));

      console.log("🎙️ Starting Vapi interview with full security monitoring...");
      setState((prev) => ({
        ...prev,
        processingStep: "Starting voice assistant...",
      }));

      await startVapiInterview();

      console.log("✅ Secure interview start sequence completed");
      setState((prev) => ({ ...prev, processingStep: "" }));
    } catch (error) {
      console.error("❌ Error starting interview:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to start interview";

      if (isRecording) {
        try {
          console.log("🛑 Cleaning up - stopping video recording due to error");
          await stopVideoRecording();
          hasRecordingStartedRef.current = false;
        } catch (stopError) {
          console.error("Error stopping video recording:", stopError);
        }
      }

      setState((prev) => ({
        ...prev,
        error: errorMessage,
        callStatus: "error",
        processingStep: "",
      }));
    }
  };

  const handleStopInterview = async () => {
    try {
      console.log("🛑 Stopping interview...");
      setState((prev) => ({
        ...prev,
        callStatus: "ending",
        processingStep: "Stopping interview and security monitoring...",
      }));

      await stopVapiInterview();
      hasRecordingStartedRef.current = false;

      console.log("✅ Interview stopped successfully");
    } catch (error) {
      console.error("Error stopping interview:", error);
      setState((prev) => ({ ...prev, processingStep: "" }));
    }
  };

  const handleRetakeInterview = async () => {
    try {
      console.log("🔄 Resetting interview for retake...");

      if (interview && (interview.status === "completed" || interview.status === "terminated")) {
        try {
          await apiService.updateInterview(idFromUrl, {
            status: "scheduled",
            callId: null,
            cloudinaryUrl: null,
            feedbackId: null,
            vapiCallId: null,
            videoRecordingUrl: null,
            terminationReason: null,
            violations: null,
            totalViolations: null,
            securityDetails: null,
            terminatedAt: null,
          });
        } catch (error) {
          console.error("Error resetting interview status:", error);
        }
      }

      setCallId(null);
      hasRecordingStartedRef.current = false;
      terminationWarningShownRef.current = false;
      setState((prev) => ({
        ...prev,
        callStatus: "idle",
        isCallActive: false,
        processingStep: "",
        error: null,
      }));
      proctoring.resetViolations();
      setNotifications([]);
      cleanupCamera();

      console.log("✅ Interview reset. Ready for retake.");
    } catch (error) {
      console.error("❌ Error resetting interview:", error);
      setState((prev) => ({
        ...prev,
        error: "Failed to reset interview for retake",
      }));
    }
  };

  // Notification display component
  const NotificationDisplay = () => (
    <div className="fixed top-20 right-4 z-50 space-y-2 max-w-sm">
      <AnimatePresence>
        {notifications.map((notification) => (
          <motion.div
            key={notification.id}
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 100 }}
            className={`p-4 rounded-lg border backdrop-blur-sm flex items-start space-x-3 shadow-lg ${
              notification.type === 'violation' 
                ? 'bg-red-500/20 border-red-500/30 text-red-300' 
                : notification.type === 'warning'
                ? 'bg-orange-500/20 border-orange-500/30 text-orange-300'
                : 'bg-blue-500/20 border-blue-500/30 text-blue-300'
            }`}
          >
            <div className="flex-shrink-0 mt-0.5">
              {notification.type === 'violation' && <FiAlertTriangle className="text-red-400" />}
              {notification.type === 'warning' && <FiAlertTriangle className="text-orange-400" />}
              {notification.type === 'info' && <FiInfo className="text-blue-400" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">{notification.message}</p>
              <p className="text-xs opacity-70 mt-1">
                {new Date(notification.timestamp).toLocaleTimeString()}
              </p>
            </div>
            <button
              onClick={() => removeNotification(notification.id)}
              className="flex-shrink-0 text-gray-400 hover:text-white transition-colors"
            >
              <FiX size={16} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );

  // Debug logging
  useEffect(() => {
    console.log("🔄 Current state:", {
      loading: state.loading,
      callStatus: state.callStatus,
      isCallActive: state.isCallActive,
      error: state.error,
      callId: callId,
      isRecording: isRecording,
      violations: proctoring.state.totalViolations,
      warnings: proctoring.state.warnings,
    });
  }, [state, callId, isRecording, proctoring.state.totalViolations, proctoring.state.warnings]);

  // Show loading while Vapi is initializing and interview is loading
  if (state.loading || isVapiInitializing) {
    return <LoadingState interviewId={idFromUrl} />;
  }

  // Render error state ONLY if there's an error AND we're not loading
  if (state.error && !state.loading) {
    return <ErrorState error={state.error} interviewId={idFromUrl} router={router} />;
  }

  // Render not found state ONLY if interview is null AND we're not loading
  if (!interview && !state.loading) {
    return <ErrorState error="The interview link appears to be invalid or has expired." interviewId={idFromUrl} router={router} isNotFound />;
  }

  // Don't render main content until interview data is loaded
  if (!interview || state.loading) {
    return <LoadingState interviewId={idFromUrl} />;
  }

  return (
    <div className="min-h-screen bg-[#111113] text-white">
      <NotificationDisplay />
      <InterviewHeader
        interview={interview}
        state={state}
        callId={callId}
        violations={proctoring.state.totalViolations}
        warnings={proctoring.state.warnings}
        securityStatus={{
          isTabActive: proctoring.state.isTabActive,
          isWindowFocused: proctoring.state.isWindowFocused,
          isFullScreen: proctoring.state.isFullScreen,
        }}
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="w-full">
          <InterviewWebcam
            state={state}
            isRecording={isRecording}
            recordingTime={recordingTime}
            onStartInterview={checkAndStartInterview}
            onStopInterview={handleStopInterview}
            onRetakeInterview={handleRetakeInterview}
            interview={interview}
            callId={callId}
            isVapiReady={isVapiReady}
            webcamRef={webcamRef}
            initializeCamera={initializeCamera}
          />
        </div>
      </div>
    </div>
  );
}