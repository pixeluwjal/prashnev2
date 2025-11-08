// components/FeedbackManagement.tsx
'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiMessageSquare, FiStar, FiUser, FiCalendar, FiMail, FiRefreshCw, FiAward, FiTrendingUp, FiX, FiChevronDown, FiChevronUp, FiFileText } from 'react-icons/fi';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

interface Feedback {
  id: string;
  candidateId: string;
  candidateName: string;
  candidateEmail?: string;
  hrId: string;
  interviewId: string;
  jobRole: string;
  rating?: number;
  feedback?: string;
  suggestions?: string;
  status: string;
  createdAt: any;
  updatedAt: any;
  cloudinaryUrl?: string;
  videoRecordingUrl?: string;
  vapiCallId?: string;
  company?: string;
  transcript?: string;
  
  // AI Generated Fields
  aiFeedback?: {
    overallScore: number;
    technicalSkills: {
      score: number;
      feedback: string;
    };
    communication: {
      score: number;
      feedback: string;
    };
    problemSolving: {
      score: number;
      feedback: string;
    };
    culturalFit: {
      score: number;
      feedback: string;
    };
    strengths: string[];
    areasForImprovement: string[];
    summary: string;
    recommendations: string[];
    generatedAt: any;
  };
  hasAIFeedback?: boolean;
}

interface FeedbackManagementProps {
  feedbacks?: Feedback[];
  onFeedbackUpdate?: () => void;
}

export default function FeedbackManagement({ feedbacks: propFeedbacks, onFeedbackUpdate }: FeedbackManagementProps) {
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [generatingAI, setGeneratingAI] = useState<string | null>(null);
  const [expandedFeedback, setExpandedFeedback] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'analysis' | 'transcript'>('analysis');
  const { user } = useAuthStore();

  const fetchFeedbacks = async () => {
    try {
      setLoading(true);
      if (!user?.uid) {
        toast.error('User not authenticated');
        return;
      }

      const querySnapshot = await getDocs(collection(db, 'feedback'));
      
      const feedbacksData = querySnapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
        } as Feedback))
        .filter(feedback => feedback.hrId === user.uid)
        .sort((a, b) => {
          const dateA = a.createdAt?.toDate?.() || new Date(a.createdAt);
          const dateB = b.createdAt?.toDate?.() || new Date(b.createdAt);
          return dateB.getTime() - dateA.getTime();
        });

      setFeedbacks(feedbacksData);
      
      if (feedbacksData.length === 0) {
        toast.success('No interviews found');
      } else {
        toast.success(`Loaded ${feedbacksData.length} interviews`);
      }
    } catch (error) {
      console.error('Error fetching feedbacks:', error);
      toast.error('Failed to load interview data');
    } finally {
      setLoading(false);
    }
  };

  const generateAIFeedback = async (feedbackId: string) => {
    try {
      setGeneratingAI(feedbackId);
      
      const feedback = feedbacks.find(f => f.id === feedbackId);
      if (!feedback) {
        throw new Error('Interview not found');
      }

      const response = await fetch('/api/generate-feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          feedbackId: feedback.id,
          candidateName: feedback.candidateName,
          jobRole: feedback.jobRole,
          vapiCallId: feedback.vapiCallId,
          videoRecordingUrl: feedback.videoRecordingUrl,
          hrId: feedback.hrId,
          candidateId: feedback.candidateId,
          interviewId: feedback.interviewId
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate AI feedback');
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to generate AI feedback');
      }

      // Update local state
      setFeedbacks(prev => prev.map(f => 
        f.id === feedbackId 
          ? { 
              ...f, 
              aiFeedback: result.feedback,
              hasAIFeedback: true,
              feedback: result.feedback.summary,
              suggestions: result.feedback.recommendations?.join(', ')
            }
          : f
      ));

      toast.success('AI analysis completed!');
    } catch (error) {
      console.error('Error generating AI feedback:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to generate AI analysis');
    } finally {
      setGeneratingAI(null);
    }
  };

  const toggleFeedbackExpansion = (feedbackId: string) => {
    if (expandedFeedback === feedbackId) {
      setExpandedFeedback(null);
    } else {
      setExpandedFeedback(feedbackId);
      setActiveTab('analysis');
    }
  };

  useEffect(() => {
    if (propFeedbacks && propFeedbacks.length > 0) {
      setFeedbacks(propFeedbacks);
      setLoading(false);
    } else {
      fetchFeedbacks();
    }
  }, [propFeedbacks, user?.uid]);

  const getRatingStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <FiStar
        key={i}
        className={i < Math.floor(rating / 20) ? "text-yellow-400 fill-yellow-400" : "text-gray-600"}
        size={16}
      />
    ));
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-400';
    if (score >= 70) return 'text-amber-400';
    if (score >= 60) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 80) return 'bg-green-500/20';
    if (score >= 70) return 'bg-amber-500/20';
    if (score >= 60) return 'bg-yellow-500/20';
    return 'bg-red-500/20';
  };

  const formatDate = (date: any) => {
    if (!date) return 'Unknown date';
    
    try {
      if (date.toDate) {
        return new Date(date.toDate()).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
      }
      if (typeof date === 'string') {
        return new Date(date).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
      }
      return 'Invalid date';
    } catch (error) {
      return 'Invalid date';
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  // Fetch transcript for a specific feedback
  const fetchTranscript = async (feedbackId: string) => {
    try {
      const feedback = feedbacks.find(f => f.id === feedbackId);
      if (!feedback?.vapiCallId) {
        throw new Error('No VAPI call ID found');
      }

      const response = await fetch(`/api/get-transcript?callId=${feedback.vapiCallId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch transcript');
      }

      const data = await response.json();
      return data.transcript || 'No transcript available';
    } catch (error) {
      console.error('Error fetching transcript:', error);
      return 'Failed to load transcript';
    }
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
            <p className="text-gray-400 mt-4 text-lg">Loading interviews...</p>
          </div>
        </div>
      </div>
    );
  }

  const feedbacksWithAI = feedbacks.filter(f => f.hasAIFeedback);
  const feedbacksWithoutAI = feedbacks.filter(f => !f.hasAIFeedback && f.vapiCallId);

  return (
    <div className="w-full px-4">
      <div className="bg-[#111113] border border-gray-800 rounded-2xl p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold text-white mb-2">Interview Feedback</h2>
            <p className="text-gray-400">Review candidate interviews and AI analysis</p>
          </div>
          <div className="flex items-center space-x-4 mt-4 lg:mt-0">
            <div className="text-right">
              <div className="text-2xl font-bold text-white">{feedbacks.length}</div>
              <div className="text-gray-400 text-sm">Total Interviews</div>
            </div>
            <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center">
              <FiMessageSquare className="text-2xl text-purple-400" />
            </div>
            <button
              onClick={fetchFeedbacks}
              className="w-12 h-12 bg-blue-500/20 hover:bg-blue-500/30 rounded-xl flex items-center justify-center transition-colors duration-300"
              title="Refresh interviews"
            >
              <FiRefreshCw className="text-2xl text-blue-400" />
            </button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="mb-8 grid grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="bg-gray-900/50 rounded-xl p-4 text-center border border-gray-800">
            <div className="text-2xl font-bold text-white mb-1">
              {feedbacks.length}
            </div>
            <div className="text-gray-400 text-sm">All Interviews</div>
          </div>
          <div className="bg-gray-900/50 rounded-xl p-4 text-center border border-gray-800">
            <div className="text-2xl font-bold text-white mb-1">
              {feedbacksWithAI.length}
            </div>
            <div className="text-gray-400 text-sm">AI Analyzed</div>
          </div>
          <div className="bg-gray-900/50 rounded-xl p-4 text-center border border-gray-800">
            <div className="text-2xl font-bold text-white mb-1">
              {feedbacksWithoutAI.length}
            </div>
            <div className="text-gray-400 text-sm">Ready for Analysis</div>
          </div>
        </div>

        {feedbacks.length === 0 ? (
          <div className="text-center py-16">
            <FiMessageSquare className="text-6xl text-gray-500 mb-4 mx-auto" />
            <h3 className="text-xl text-gray-400 mb-2">No interviews yet</h3>
            <p className="text-gray-500 mb-6">
              Candidate interviews will appear here after they are completed
            </p>
            <button
              onClick={fetchFeedbacks}
              className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg transition-colors duration-300 flex items-center mx-auto"
            >
              <FiRefreshCw className="mr-2" />
              Refresh
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {feedbacks.map((feedback) => (
              <motion.div
                key={feedback.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-gray-900/50 rounded-2xl p-6 border border-gray-800 hover:border-purple-500/50 transition-all duration-300 cursor-pointer"
                onClick={() => toggleFeedbackExpansion(feedback.id)}
              >
                {/* Interview Card Header */}
                <div className="flex items-start space-x-4 mb-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-bold text-lg">
                      {getInitials(feedback.candidateName || 'CC')}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-bold text-white truncate mb-1">
                      {feedback.candidateName || 'Unknown Candidate'}
                    </h3>
                    <p className="text-purple-300 text-sm truncate mb-2">
                      {feedback.jobRole || 'No role specified'}
                    </p>
                    <div className="flex items-center space-x-2 text-gray-400 text-xs">
                      <FiCalendar className="flex-shrink-0" />
                      <span>{formatDate(feedback.createdAt)}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end space-y-2">
                    {feedback.aiFeedback ? (
                      <div className={`px-2 py-1 rounded-full ${getScoreBgColor(feedback.aiFeedback.overallScore)} ${getScoreColor(feedback.aiFeedback.overallScore)}`}>
                        <span className="font-bold text-sm">{feedback.aiFeedback.overallScore}</span>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-1">
                        {getRatingStars(feedback.rating || 0)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Button */}
                {!feedback.hasAIFeedback && feedback.vapiCallId && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      generateAIFeedback(feedback.id);
                    }}
                    disabled={generatingAI === feedback.id}
                    className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white py-2 rounded-lg transition-colors duration-300 flex items-center justify-center text-sm disabled:opacity-50"
                  >
                    <FiAward className="mr-2" />
                    {generatingAI === feedback.id ? 'Analyzing...' : 'AI Analyze'}
                  </button>
                )}

                {/* Expand Indicator */}
                <div className="flex justify-center mt-3">
                  {expandedFeedback === feedback.id ? (
                    <FiChevronUp className="text-gray-400" />
                  ) : (
                    <FiChevronDown className="text-gray-400" />
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Expanded Feedback Modal */}
        <AnimatePresence>
          {expandedFeedback && (() => {
            const feedback = feedbacks.find(f => f.id === expandedFeedback);
            if (!feedback) return null;

            return (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50"
                onClick={() => setExpandedFeedback(null)}
              >
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  className="bg-[#111113] border border-gray-800 rounded-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Modal Header */}
                  <div className="flex items-center justify-between p-6 border-b border-gray-800">
                    <div className="flex items-center space-x-4">
                      <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-blue-600 rounded-full flex items-center justify-center">
                        <span className="text-white font-bold text-xl">
                          {getInitials(feedback.candidateName || 'CC')}
                        </span>
                      </div>
                      <div>
                        <h3 className="text-2xl font-bold text-white">
                          {feedback.candidateName || 'Unknown Candidate'}
                        </h3>
                        <p className="text-purple-300">
                          {feedback.jobRole || 'No role specified'}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setExpandedFeedback(null)}
                      className="text-gray-400 hover:text-white transition-colors p-2"
                    >
                      <FiX size={24} />
                    </button>
                  </div>

                  {/* Tab Navigation */}
                  <div className="border-b border-gray-800">
                    <div className="flex space-x-1 px-6">
                      <button
                        onClick={() => setActiveTab('analysis')}
                        className={`px-4 py-3 font-medium text-sm transition-colors duration-200 border-b-2 ${
                          activeTab === 'analysis'
                            ? 'text-purple-400 border-purple-400'
                            : 'text-gray-400 border-transparent hover:text-gray-300'
                        }`}
                      >
                        <FiAward className="inline mr-2" />
                        AI Analysis
                      </button>
                      <button
                        onClick={() => setActiveTab('transcript')}
                        className={`px-4 py-3 font-medium text-sm transition-colors duration-200 border-b-2 ${
                          activeTab === 'transcript'
                            ? 'text-purple-400 border-purple-400'
                            : 'text-gray-400 border-transparent hover:text-gray-300'
                        }`}
                      >
                        <FiFileText className="inline mr-2" />
                        Full Transcript
                      </button>
                    </div>
                  </div>

                  {/* Modal Content */}
                  <div className="p-6">
                    {activeTab === 'analysis' ? (
                      <div className="space-y-6">
                        {/* Basic Information */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="bg-gray-800/30 rounded-lg p-4">
                            <h4 className="text-white font-semibold mb-3 flex items-center">
                              <FiUser className="mr-2 text-blue-400" />
                              Candidate Details
                            </h4>
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-gray-400">Email:</span>
                                <span className="text-white">{feedback.candidateEmail || 'Not provided'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Interview Date:</span>
                                <span className="text-white">{formatDate(feedback.createdAt)}</span>
                              </div>
                            </div>
                          </div>

                          <div className="bg-gray-800/30 rounded-lg p-4">
                            <h4 className="text-white font-semibold mb-3 flex items-center">
                              <FiMessageSquare className="mr-2 text-purple-400" />
                              Interview Details
                            </h4>
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-gray-400">Position:</span>
                                <span className="text-white">{feedback.jobRole}</span>
                              </div>
                              {feedback.vapiCallId && (
                                <div className="flex justify-between">
                                  <span className="text-gray-400">Recording:</span>
                                  <span className="text-green-400">Available</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* AI Feedback Section */}
                        {feedback.aiFeedback ? (
                          <div className="space-y-6">
                            {/* Overall Score */}
                            <div className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 rounded-xl p-6 border border-purple-500/20">
                              <div className="flex items-center justify-between mb-4">
                                <h4 className="text-white font-semibold text-lg flex items-center">
                                  <FiAward className="mr-2 text-yellow-400" />
                                  AI Analysis Summary
                                </h4>
                                <div className={`text-3xl font-bold ${getScoreColor(feedback.aiFeedback.overallScore)}`}>
                                  {feedback.aiFeedback.overallScore}/100
                                </div>
                              </div>
                              <p className="text-gray-300 leading-relaxed">
                                {feedback.aiFeedback.summary}
                              </p>
                            </div>

                            {/* Detailed Scores */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {[
                                { key: 'technicalSkills', label: 'Technical Skills', icon: '💻' },
                                { key: 'communication', label: 'Communication', icon: '🗣️' },
                                { key: 'problemSolving', label: 'Problem Solving', icon: '🔍' },
                                { key: 'culturalFit', label: 'Cultural Fit', icon: '👥' }
                              ].map(({ key, label, icon }) => (
                                <div key={key} className="bg-gray-800/30 rounded-lg p-4">
                                  <h5 className="text-white font-semibold mb-3 flex items-center justify-between">
                                    <span>{icon} {label}</span>
                                    <span className={`font-mono ${getScoreColor(feedback.aiFeedback![key as keyof typeof feedback.aiFeedback]?.score)}`}>
                                      {feedback.aiFeedback![key as keyof typeof feedback.aiFeedback]?.score}/100
                                    </span>
                                  </h5>
                                  <p className="text-gray-300 text-sm leading-relaxed">
                                    {feedback.aiFeedback![key as keyof typeof feedback.aiFeedback]?.feedback}
                                  </p>
                                </div>
                              ))}
                            </div>

                            {/* Strengths & Improvements */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              <div className="bg-green-500/10 rounded-lg p-4 border border-green-500/20">
                                <h5 className="text-white font-semibold mb-3 flex items-center">
                                  <FiTrendingUp className="mr-2 text-green-400" />
                                  Key Strengths
                                </h5>
                                <ul className="space-y-2">
                                  {feedback.aiFeedback.strengths.map((strength, index) => (
                                    <li key={index} className="text-green-300 text-sm flex items-start">
                                      <span className="mr-2">•</span>
                                      {strength}
                                    </li>
                                  ))}
                                </ul>
                              </div>

                              <div className="bg-amber-500/10 rounded-lg p-4 border border-amber-500/20">
                                <h5 className="text-white font-semibold mb-3 flex items-center">
                                  <FiAward className="mr-2 text-amber-400" />
                                  Areas for Improvement
                                </h5>
                                <ul className="space-y-2">
                                  {feedback.aiFeedback.areasForImprovement.map((area, index) => (
                                    <li key={index} className="text-amber-300 text-sm flex items-start">
                                      <span className="mr-2">•</span>
                                      {area}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>

                            {/* Recommendations */}
                            {feedback.aiFeedback.recommendations && feedback.aiFeedback.recommendations.length > 0 && (
                              <div className="bg-blue-500/10 rounded-lg p-4 border border-blue-500/20">
                                <h5 className="text-white font-semibold mb-3 flex items-center">
                                  <FiStar className="mr-2 text-blue-400" />
                                  Recommendations
                                </h5>
                                <ul className="space-y-2">
                                  {feedback.aiFeedback.recommendations.map((rec, index) => (
                                    <li key={index} className="text-blue-300 text-sm flex items-start">
                                      <span className="mr-2">•</span>
                                      {rec}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        ) : (
                          /* No AI Feedback Yet */
                          <div className="text-center py-12">
                            <FiAward className="text-6xl text-gray-500 mb-4 mx-auto" />
                            <h4 className="text-xl text-gray-400 mb-2">No AI Analysis Yet</h4>
                            <p className="text-gray-500 mb-6">
                              Generate AI-powered feedback to get detailed insights about this interview
                            </p>
                            {feedback.vapiCallId && (
                              <button
                                onClick={() => generateAIFeedback(feedback.id)}
                                disabled={generatingAI === feedback.id}
                                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-6 py-3 rounded-lg transition-colors duration-300 flex items-center mx-auto disabled:opacity-50"
                              >
                                <FiAward className="mr-2" />
                                {generatingAI === feedback.id ? 'Generating Analysis...' : 'Generate AI Analysis'}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      /* Transcript Tab */
                      <div className="space-y-6">
                        <div className="bg-gray-800/30 rounded-xl p-6 border border-gray-700">
                          <h4 className="text-white font-semibold mb-4 flex items-center">
                            <FiFileText className="mr-2 text-purple-400" />
                            Interview Transcript
                          </h4>
                          
                          {feedback.transcript ? (
                            <div className="bg-gray-900/50 rounded-lg p-4 max-h-96 overflow-y-auto">
                              <pre className="text-gray-300 text-sm whitespace-pre-wrap font-sans">
                                {feedback.transcript}
                              </pre>
                            </div>
                          ) : feedback.vapiCallId ? (
                            <div className="text-center py-8">
                              <FiFileText className="text-4xl text-gray-500 mb-3 mx-auto" />
                              <p className="text-gray-400 mb-4">Transcript not loaded</p>
                              <button
                                onClick={async () => {
                                  const transcript = await fetchTranscript(feedback.id);
                                  setFeedbacks(prev => prev.map(f => 
                                    f.id === feedback.id ? { ...f, transcript } : f
                                  ));
                                }}
                                className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors duration-300"
                              >
                                Load Transcript
                              </button>
                            </div>
                          ) : (
                            <div className="text-center py-8">
                              <FiFileText className="text-4xl text-gray-500 mb-3 mx-auto" />
                              <p className="text-gray-400">No transcript available for this interview</p>
                            </div>
                          )}
                        </div>

                        {/* Additional Transcript Info */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-gray-800/30 rounded-lg p-4">
                            <h5 className="text-white font-semibold mb-2">Interview Duration</h5>
                            <p className="text-gray-300 text-sm">
                              {feedback.createdAt ? formatDate(feedback.createdAt) : 'Not available'}
                            </p>
                          </div>
                          <div className="bg-gray-800/30 rounded-lg p-4">
                            <h5 className="text-white font-semibold mb-2">Recording Status</h5>
                            <p className={`text-sm ${feedback.vapiCallId ? 'text-green-400' : 'text-amber-400'}`}>
                              {feedback.vapiCallId ? 'Recording Available' : 'No Recording'}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            );
          })()}
        </AnimatePresence>
      </div>
    </div>
  );
}