// components/InterviewHeader.tsx - UPDATED
import { InterviewData, InterviewState } from "@/types/interview";
import { FiShield, FiAlertTriangle, FiCheckCircle, FiXCircle, FiInfo } from "react-icons/fi";

interface InterviewHeaderProps {
  interview: InterviewData;
  state: InterviewState;
  callId: string | null;
  violations: number;
  warnings?: number; // NEW
  securityStatus?: {
    isTabActive: boolean;
    isWindowFocused: boolean;
    isFullScreen: boolean;
  };
}

export default function InterviewHeader({ 
  interview, 
  state, 
  callId, 
  violations,
  warnings = 0, // NEW
  securityStatus 
}: InterviewHeaderProps) {
  const getSecurityStatus = () => {
    if (!securityStatus) return { text: "Loading...", color: "text-gray-400" };
    
    const { isTabActive, isWindowFocused, isFullScreen } = securityStatus;
    
    if (!isTabActive || !isWindowFocused) {
      return { text: "Security Violation!", color: "text-red-400" };
    }
    if (!isFullScreen) {
      return { text: "Fullscreen Recommended", color: "text-yellow-400" };
    }
    return { text: "Secure", color: "text-green-400" };
  };

  const security = getSecurityStatus();

  return (
    <div className="bg-gradient-to-br from-gray-900 to-black border-b border-gray-800 px-6 py-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-white">
              {interview.position} Interview
            </h1>
            <p className="text-gray-300 mt-1">
              {interview.company} • {interview.candidateName}
            </p>
            <div className="flex items-center gap-4 mt-2 text-sm">
              <span className={`flex items-center gap-1 ${security.color}`}>
                <FiShield className="text-sm" />
                {security.text}
              </span>
              {warnings > 0 && (
                <span className="flex items-center gap-1 text-orange-400">
                  <FiAlertTriangle className="text-sm" />
                  {warnings}/5 warnings
                </span>
              )}
              {violations > 0 && (
                <span className="flex items-center gap-1 text-red-400">
                  <FiXCircle className="text-sm" />
                  {violations}/3 violations
                </span>
              )}
              {state.isCallActive && violations === 0 && warnings === 0 && (
                <span className="flex items-center gap-1 text-green-400">
                  <FiCheckCircle className="text-sm" />
                  All Good
                </span>
              )}
              {state.callStatus === "error" && (
                <span className="flex items-center gap-1 text-red-400">
                  <FiXCircle className="text-sm" />
                  Error
                </span>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-sm text-gray-400">Status</div>
              <div className="text-white font-medium capitalize">
                {state.callStatus === "idle" && "Ready to Start"}
                {state.callStatus === "starting" && "Starting..."}
                {state.callStatus === "active" && "In Progress"}
                {state.callStatus === "processing" && "Processing..."}
                {state.callStatus === "completed" && "Completed"}
                {state.callStatus === "error" && "Error"}
              </div>
            </div>
          </div>
        </div>
        
        {callId && (
          <div className="mt-3 p-2 bg-gray-800/50 rounded-lg border border-gray-700">
            <div className="text-xs text-gray-400 font-mono">
              Call ID: {callId}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}