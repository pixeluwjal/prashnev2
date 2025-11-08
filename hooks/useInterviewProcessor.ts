// hooks/useInterviewProcessor.ts - FIXED VERSION
import { useRef, useCallback, useEffect } from "react";
import { InterviewData } from "@/types/interview";
import { apiService } from "@/lib/apiService";

export const useInterviewProcessor = (interview: InterviewData | null, interviewId: string) => {
  const isProcessingRef = useRef<boolean>(false);
  const interviewRef = useRef<InterviewData | null>(interview);
  const hasStoppedRecordingRef = useRef<boolean>(false);

  // Update ref when interview changes
  useEffect(() => {
    interviewRef.current = interview;
    console.log("🔄 Interview ref updated in processor:", interview?.candidate?.name);
  }, [interview]);

  const createFeedbackDocument = async (vapiCallId: string, videoRecordingUrl: string | null) => {
    try {
      const currentInterview = interviewRef.current;
      console.log("📝 Creating feedback with interview:", currentInterview);
      
      if (!currentInterview) {
        throw new Error("No interview data available for feedback creation");
      }

      console.log("📝 Creating feedback document with:", {
        vapiCallId,
        videoRecordingUrl
      });

      // Prepare feedback data
      const feedbackData = {
        interviewId: interviewId,
        candidateId: currentInterview.candidateId,
        candidateName: currentInterview.candidate?.name || currentInterview.candidateName,
        jobRole: currentInterview.jobRole || currentInterview.position,
        company: currentInterview.company,
        hrId: currentInterview.hrId,
        vapiCallId: vapiCallId,
        videoRecordingUrl: videoRecordingUrl,
        cloudinaryUrl: videoRecordingUrl,
        status: "pending",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      console.log("📊 Sending feedback data to API:", feedbackData);
      
      const result = await apiService.createFeedback(feedbackData);
      
      if (!result.id) {
        throw new Error("No feedback ID returned from API");
      }

      console.log("✅ Feedback document created with ID:", result.id);
      console.log("✅ Call ID stored in feedback:", vapiCallId);
      console.log("✅ Video URL stored in feedback:", videoRecordingUrl);

      return result.id;
    } catch (error) {
      console.error("❌ Error creating feedback document:", error);
      throw new Error(`Failed to create feedback: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const updateInterviewStatus = async (callId: string, videoRecordingUrl: string | null, feedbackId: string) => {
    try {
      const currentInterview = interviewRef.current;
      if (!currentInterview) {
        throw new Error("No interview data available for update");
      }

      console.log("📝 Updating interview status with:", {
        callId,
        videoRecordingUrl,
        feedbackId
      });

      const updateData: any = {
        vapiCallId: callId,
        status: "completed",
        completedAt: new Date().toISOString(),
        feedbackId: feedbackId,
        updatedAt: new Date().toISOString(),
      };

      // Store video URL
      if (videoRecordingUrl) {
        updateData.videoRecordingUrl = videoRecordingUrl;
        updateData.cloudinaryUrl = videoRecordingUrl;
      }

      console.log("📊 Updating interview with data:", updateData);
      const result = await apiService.updateInterview(interviewId, updateData);
      
      if (!result.success) {
        throw new Error("Interview update failed");
      }

      console.log("✅ Interview updated successfully");
      console.log("✅ Call ID stored in interview:", callId);
      console.log("✅ Video URL stored in interview:", videoRecordingUrl);
      console.log("✅ Feedback ID stored in interview:", feedbackId);
    } catch (error) {
      console.error("❌ Error updating interview:", error);
      throw new Error(`Failed to update interview: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const processCompletedInterview = useCallback(async (
    vapiCallId: string, 
    stopVideoRecording: () => Promise<string | null>,
    updateProcessingStep: (step: string) => void
  ) => {
    if (isProcessingRef.current) {
      console.log("🔄 Interview already being processed, skipping...");
      return { success: false, error: "Already processing" };
    }

    // Prevent multiple processing
    if (hasStoppedRecordingRef.current) {
      console.log("🔄 Video recording already stopped, skipping...");
      return { success: false, error: "Already processed" };
    }

    const currentInterview = interviewRef.current;
    console.log("🔍 Starting processing with:", {
      interview: currentInterview,
      interviewId,
      vapiCallId
    });
    
    if (!currentInterview) {
      console.error("❌ No interview data available for processing");
      throw new Error("No interview data available for processing");
    }

    isProcessingRef.current = true;
    hasStoppedRecordingRef.current = true;

    try {
      console.log("🚀 STARTING INTERVIEW PROCESSING...");
      updateProcessingStep("Starting interview processing...");

      if (!vapiCallId) {
        throw new Error("No call ID available. The call may have ended too quickly.");
      }

      console.log("🎯 INTERVIEW FINISHED - NOW STORING DATA...");
      console.log("📞 Final call ID to store:", vapiCallId);

      // STEP 1: Stop video recording and get Cloudinary URL
      console.log("🛑 Step 1: Stopping video recording...");
      updateProcessingStep("Processing video recording...");
      
      let videoRecordingUrl: string | null = null;
      try {
        videoRecordingUrl = await stopVideoRecording();
        console.log("✅ Video recording URL received:", videoRecordingUrl);
        
        if (!videoRecordingUrl) {
          console.warn("⚠️ No video recording URL returned");
        }
      } catch (videoError) {
        console.error("❌ Error stopping video recording:", videoError);
        videoRecordingUrl = null;
        // Continue processing without video
      }

      // STEP 2: Create feedback document with call ID and video URL
      console.log("📝 Step 2: Creating feedback document...");
      updateProcessingStep("Creating feedback record...");
      
      const feedbackId = await createFeedbackDocument(vapiCallId, videoRecordingUrl);
      console.log("✅ Feedback document created with ID:", feedbackId);

      // STEP 3: Update interview status
      console.log("📝 Step 3: Updating interview status...");
      updateProcessingStep("Finalizing interview...");
      
      await updateInterviewStatus(vapiCallId, videoRecordingUrl, feedbackId);
      console.log("✅ Interview status updated successfully");

      console.log("🎉 INTERVIEW PROCESS COMPLETED SUCCESSFULLY!");
      console.log("✅ ALL DATA STORED:");
      console.log("✅ Call ID:", vapiCallId);
      console.log("✅ Video URL:", videoRecordingUrl);
      console.log("✅ Feedback ID:", feedbackId);

      return { 
        success: true, 
        vapiCallId, 
        videoRecordingUrl, 
        feedbackId 
      };
      
    } catch (error) {
      console.error("❌ ERROR IN INTERVIEW PROCESSING:", error);
      throw error;
    } finally {
      isProcessingRef.current = false;
    }
  }, [interviewId]);

  return {
    processCompletedInterview,
    isProcessing: isProcessingRef.current,
  };
};