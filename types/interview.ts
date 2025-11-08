export interface Candidate {
  name: string;
  email: string;
  skills: string[];
  experience: number;
  education: string[];
  summary: string;
  keyFocusAreas: string[];
}

export interface InterviewData {
  candidate: Candidate;
  jobRole: string;
  difficulty: string;
  experienceLevel: string;
  duration: number;
  keyFocusAreas: string[];
  keySkills: string[];
  customQuestions: string[];
  status: string;
  uniqueId: string;
  interviewLink: string;
  candidateId: string;
  createdAt: any;
  hrId: string;
}

export interface InterviewState {
  loading: boolean;
  error: string | null;
  isCallActive: boolean;
  callStatus: "idle" | "starting" | "active" | "ending" | "processing" | "completed" | "error";
  isRecordingVideo: boolean;
  processingStep: string;
}