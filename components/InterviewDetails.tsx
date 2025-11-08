"use client";

import { InterviewData } from "@/types/interview";

interface InterviewDetailsProps {
  interview: InterviewData;
  interviewId: string;
}

export default function InterviewDetails({ interview, interviewId }: InterviewDetailsProps) {
  return (
    <div className="bg-[#1A1A1D] rounded-2xl border border-gray-800 p-6 sticky top-24">
      <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
        <span className="w-2 h-2 bg-purple-400 rounded-full mr-2"></span>
        Interview Details
      </h3>
      
      <div className="space-y-4">
        <div>
          <label className="text-sm text-gray-400">Candidate</label>
          <p className="text-white font-medium">{interview.candidate.name}</p>
        </div>
        
        <div>
          <label className="text-sm text-gray-400">Email</label>
          <p className="text-white font-medium">{interview.candidate.email}</p>
        </div>
        
        <div>
          <label className="text-sm text-gray-400">Position</label>
          <p className="text-white font-medium">{interview.jobRole}</p>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-gray-400">Experience</label>
            <p className="text-white font-medium">{interview.candidate.experience} years</p>
          </div>
          
          <div>
            <label className="text-sm text-gray-400">Level</label>
            <p className="text-white font-medium">{interview.experienceLevel}</p>
          </div>
        </div>

        <div>
          <label className="text-sm text-gray-400">Skills</label>
          <div className="flex flex-wrap gap-2 mt-2">
            {interview.candidate.skills.slice(0, 4).map((skill, index) => (
              <span 
                key={index}
                className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full text-xs border border-purple-500/30"
              >
                {skill}
              </span>
            ))}
            {interview.candidate.skills.length > 4 && (
              <span className="px-3 py-1 bg-gray-500/20 text-gray-300 rounded-full text-xs border border-gray-500/30">
                +{interview.candidate.skills.length - 4} more
              </span>
            )}
          </div>
        </div>

        <div>
          <label className="text-sm text-gray-400">Focus Areas</label>
          <div className="flex flex-wrap gap-2 mt-2">
            {interview.keyFocusAreas.slice(0, 3).map((area, index) => (
              <span 
                key={index}
                className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-xs border border-blue-500/30"
              >
                {area}
              </span>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-gray-800">
          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-400">Interview ID</span>
            <span className="text-gray-300 font-mono">{interviewId.substring(0, 8)}...</span>
          </div>
        </div>
      </div>
    </div>
  );
}