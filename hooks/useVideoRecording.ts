// hooks/useVideoRecording.ts
import { useCallback, useRef, useState } from "react";
import Webcam from "react-webcam";

interface VideoRecordingState {
  isRecording: boolean;
  isInitialized: boolean;
  error: string | null;
  recordingTime: number;
}

export const useVideoRecording = (interviewId: string) => {
  const webcamRef = useRef<Webcam>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  const [state, setState] = useState<VideoRecordingState>({
    isRecording: false,
    isInitialized: false,
    error: null,
    recordingTime: 0,
  });

  // Use ref for state that changes frequently
  const stateRef = useRef(state);
  stateRef.current = state;

  // Initialize camera
  const initializeCamera = useCallback(async (): Promise<boolean> => {
    try {
      console.log("📷 Initializing camera...");
      
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera not supported");
      }

      // Test camera access
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: 640,
          height: 480,
          frameRate: { ideal: 30, max: 30 },
          facingMode: "user",
        },
        audio: false,
      });

      // Stop test stream immediately
      stream.getTracks().forEach(track => track.stop());

      setState(prev => ({
        ...prev,
        isInitialized: true,
        error: null
      }));

      console.log("✅ Camera initialized successfully");
      return true;
    } catch (error) {
      console.error("❌ Error initializing camera:", error);
      setState(prev => ({
        ...prev,
        error: "Camera access denied. Please check permissions.",
        isInitialized: false
      }));
      return false;
    }
  }, []);

  // Start video recording - FIXED: No dependencies that cause re-renders
  const startVideoRecording = useCallback(async (): Promise<boolean> => {
    try {
      console.log("🎥 Starting video recording...");

      if (!webcamRef.current?.video?.srcObject) {
        throw new Error("Camera stream not ready");
      }

      const stream = webcamRef.current.video.srcObject as MediaStream;
      
      // Reset previous recording
      recordedChunksRef.current = [];
      
      // Use the most efficient codec
      const mimeType = MediaRecorder.isTypeSupported('video/webm; codecs=vp9') 
        ? 'video/webm; codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm') 
          ? 'video/webm'
          : 'video/mp4';

      console.log("🎯 Using mime type:", mimeType);

      // Setup media recorder
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 1000000,
      });

      mediaRecorderRef.current = mediaRecorder;

      // Handle data available
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      // Start recording
      mediaRecorder.start(5000);
      
      // Start recording timer - FIXED: Use ref to avoid state dependency
      let recordingTime = 0;
      recordingIntervalRef.current = setInterval(() => {
        recordingTime += 1;
        setState(prev => ({ ...prev, recordingTime }));
      }, 1000);

      setState(prev => ({
        ...prev,
        isRecording: true,
        error: null,
        recordingTime: 0
      }));

      console.log("✅ Video recording started successfully");
      return true;
    } catch (error) {
      console.error("❌ Error starting video recording:", error);
      setState(prev => ({
        ...prev,
        error: "Failed to start video recording",
        isRecording: false
      }));
      return false;
    }
  }, []); // Empty dependencies - no re-renders

  // Stop video recording and upload - FIXED: No state dependencies
  const stopVideoRecording = useCallback(async (): Promise<string | null> => {
    try {
      console.log("🛑 Stopping video recording...");

      // Use ref to check recording state instead of state dependency
      if (!mediaRecorderRef.current || !stateRef.current.isRecording) {
        console.log("⚠️ No active recording to stop");
        return null;
      }

      // Stop media recorder
      mediaRecorderRef.current.stop();
      
      // Clear recording interval
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
        recordingIntervalRef.current = null;
      }

      setState(prev => ({
        ...prev,
        isRecording: false,
        recordingTime: 0
      }));

      // Wait for final data
      await new Promise(resolve => setTimeout(resolve, 1000));

      if (recordedChunksRef.current.length === 0) {
        console.log("⚠️ No video data recorded");
        return null;
      }

      // Create blob from recorded chunks
      const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
      console.log("✅ Video recorded successfully, size:", blob.size);

      // Upload to Cloudinary - NO LONGER BLOCKED BY INFINITE RENDER!
      const cloudinaryUrl = await uploadToCloudinary(blob);
      
      // Clean up
      recordedChunksRef.current = [];
      mediaRecorderRef.current = null;

      console.log("🎉 Video processing completed:", cloudinaryUrl);
      return cloudinaryUrl;
    } catch (error) {
      console.error("❌ Error stopping video recording:", error);
      throw error;
    }
  }, []); // Empty dependencies - no re-renders

  // Upload to Cloudinary - standalone function
  const uploadToCloudinary = async (blob: Blob): Promise<string> => {
    try {
      console.log("☁️ Uploading to Cloudinary...");

      const formData = new FormData();
      formData.append("file", blob, `interview-${interviewId}-${Date.now()}.webm`);
      formData.append("upload_preset", "appzzzz");
      formData.append("cloud_name", "dcp3r3dc3");
      formData.append("resource_type", "video");

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/dcp3r3dc3/video/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Cloudinary upload failed: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log("✅ Video uploaded to Cloudinary:", data.secure_url);
      return data.secure_url;
    } catch (error) {
      console.error("❌ Error uploading to Cloudinary:", error);
      throw error;
    }
  };

  // Clean up - FIXED: No state dependencies
  const cleanupCamera = useCallback(() => {
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
    
    // Use ref to check recording state
    if (mediaRecorderRef.current && stateRef.current.isRecording) {
      mediaRecorderRef.current.stop();
    }
    
    recordedChunksRef.current = [];
    mediaRecorderRef.current = null;
    
    setState({
      isRecording: false,
      isInitialized: false,
      error: null,
      recordingTime: 0,
    });

    console.log("✅ Camera cleaned up successfully");
  }, []); // Empty dependencies - no re-renders

  return {
    webcamRef,
    startVideoRecording,
    stopVideoRecording,
    initializeCamera,
    cleanupCamera,
    isRecording: state.isRecording,
    isInitialized: state.isInitialized,
    error: state.error,
    recordingTime: state.recordingTime,
  };
};