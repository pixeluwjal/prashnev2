// components/JDMatching.js
'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import toast from 'react-hot-toast';

// React Icons
import {
  FiAward,
  FiUser,
  FiBriefcase,
  FiTrendingUp,
  FiStar,
  FiChevronDown,
  FiX,
  FiEye,
  FiDownload,
  FiCpu,
  FiCheckCircle,
  FiAlertCircle,
  FiSearch,
  FiFilter,
} from 'react-icons/fi';

export default function JDMatching({ candidates, jds, onMatch }) {
  const [matching, setMatching] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [matchResults, setMatchResults] = useState({});
  const [selectedJD, setSelectedJD] = useState('');
  const [minScore, setMinScore] = useState(70);
  const [detailDialog, setDetailDialog] = useState({ open: false, data: null });
  const [expandedCards, setExpandedCards] = useState({});

  const toggleCardExpand = (candidateId) => {
    setExpandedCards(prev => ({
      ...prev,
      [candidateId]: !prev[candidateId]
    }));
  };

  // Calculate basic match score for quick filtering
  const calculateBasicMatchScore = (candidate, jd) => {
    let score = 0;
    let maxScore = 100;

    // Skills matching (40 points)
    const candidateSkills = candidate.skills || candidate.parsedData?.skills || [];
    const jdSkills = jd.skills || [];
    
    if (jdSkills.length > 0) {
      const matchedSkills = jdSkills.filter(skill => 
        candidateSkills.some(candidateSkill => 
          candidateSkill.toLowerCase().includes(skill.toLowerCase()) ||
          skill.toLowerCase().includes(candidateSkill.toLowerCase())
        )
      );
      score += (matchedSkills.length / jdSkills.length) * 40;
    }

    // Experience matching (25 points)
    const candidateExp = candidate.experience || candidate.parsedData?.experience || 0;
    const jdExp = parseInt(jd.experience) || 0;
    if (candidateExp >= jdExp) {
      score += 25;
    } else if (jdExp > 0) {
      score += (candidateExp / jdExp) * 25;
    }

    // Education matching (15 points)
    const candidateEdu = candidate.education || candidate.parsedData?.education || [];
    const jdEdu = jd.education || '';
    if (jdEdu && candidateEdu.some(edu => edu.toLowerCase().includes(jdEdu.toLowerCase()))) {
      score += 15;
    }

    // Location matching (10 points)
    if (jd.location && (candidate.location || candidate.parsedData?.location)) {
      const candidateLocation = candidate.location || candidate.parsedData?.location;
      if (candidateLocation.toLowerCase().includes(jd.location.toLowerCase()) || 
          jd.location.toLowerCase().includes(candidateLocation.toLowerCase())) {
        score += 10;
      }
    } else {
      score += 10;
    }

    // Overall fit (10 points) - basic assessment
    score += 10;

    return Math.min(Math.round(score), 100);
  };

  const runAIMatching = async () => {
    if (!selectedJD) {
      toast.error('Please select a job description');
      return;
    }

    if (candidates.length === 0) {
      toast.error('No candidates available for matching');
      return;
    }

    const jd = jds.find(j => j.id === selectedJD);
    if (!jd) {
      toast.error('Selected job description not found');
      return;
    }

    setMatching(true);
    const results = {};

    try {
      let processed = 0;
      const totalCandidates = candidates.filter(c => c.parsed).length;

      for (const candidate of candidates) {
        if (!candidate.parsed) continue;

        const basicScore = calculateBasicMatchScore(candidate, jd);
        
        // Only proceed with AI analysis if basic score meets minimum threshold
        if (basicScore >= minScore - 20) {
          try {
            const response = await fetch('/api/ai-matching', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                candidate: {
                  name: candidate.name || candidate.parsedData?.name,
                  experience: candidate.experience || candidate.parsedData?.experience,
                  skills: candidate.skills || candidate.parsedData?.skills,
                  education: candidate.education || candidate.parsedData?.education,
                  summary: candidate.summary || candidate.parsedData?.summary,
                  location: candidate.location || candidate.parsedData?.location,
                },
                jd: {
                  title: jd.title,
                  department: jd.department,
                  experience: jd.experience,
                  skills: jd.skills,
                  education: jd.education,
                  location: jd.location,
                  description: jd.description,
                },
                minScore: minScore,
              }),
            });

            const data = await response.json();

            if (data.success && data.data && data.data.matchScore >= minScore) {
              results[candidate.id] = {
                jdId: jd.id,
                jdTitle: jd.title,
                score: data.data.matchScore,
                analysis: data.data,
                candidate: candidate,
                timestamp: new Date(),
              };

              // Update candidate in Firebase
              await updateDoc(doc(db, 'candidates', candidate.id), {
                matchedJDs: [...(candidate.matchedJDs || []), {
                  jdId: jd.id,
                  jdTitle: jd.title,
                  score: data.data.matchScore,
                  matchedAt: new Date(),
                }],
                lastMatchedAt: new Date(),
              });
            }
          } catch (error) {
            console.error(`AI analysis failed for candidate ${candidate.id}:`, error);
            // Fallback to basic scoring
            if (basicScore >= minScore) {
              results[candidate.id] = {
                jdId: jd.id,
                jdTitle: jd.title,
                score: basicScore,
                analysis: {
                  explanation: 'Basic skill-based matching',
                  strengths: ['Automated skill matching'],
                  weaknesses: ['AI analysis unavailable'],
                  skillMatches: jd.skills?.filter(skill => 
                    (candidate.skills || candidate.parsedData?.skills || []).some(candidateSkill => 
                      candidateSkill.toLowerCase().includes(skill.toLowerCase())
                    )
                  ) || [],
                  missingSkills: [],
                },
                candidate: candidate,
                timestamp: new Date(),
              };
            }
          }
        }

        processed++;
      }

      setMatchResults(prev => ({
        ...prev,
        [jd.id]: results,
      }));

      const matchCount = Object.keys(results).length;
      toast.success(`AI matching completed! Found ${matchCount} qualified candidates.`);
      onMatch?.();
    } catch (error) {
      console.error('Error in AI matching process:', error);
      toast.error('Failed to complete AI matching');
    }

    setMatching(false);
  };

  const getMatchColor = (score) => {
    if (score >= 85) return '#10B981'; // Green
    if (score >= 70) return '#F59E0B'; // Amber
    if (score >= 50) return '#EF4444'; // Red
    return '#6B7280'; // Gray
  };

  const getMatchLevel = (score) => {
    if (score >= 85) return 'Excellent';
    if (score >= 70) return 'Good';
    if (score >= 50) return 'Fair';
    return 'Poor';
  };

  const getCurrentJDMatches = () => {
    if (!selectedJD) return [];
    const jdMatches = matchResults[selectedJD];
    if (!jdMatches) return [];
    
    return Object.values(jdMatches).sort((a, b) => b.score - a.score);
  };

  const getAllMatches = () => {
    const allMatches = [];
    Object.values(matchResults).forEach(jdMatches => {
      Object.values(jdMatches).forEach(match => {
        allMatches.push(match);
      });
    });
    return allMatches.sort((a, b) => b.score - a.score);
  };

  const getTopMatches = () => {
    return getAllMatches().slice(0, 10);
  };

  const openMatchDetails = (match) => {
    setDetailDialog({ open: true, data: match });
  };

  const closeMatchDetails = () => {
    setDetailDialog({ open: false, data: null });
  };

  const exportMatches = () => {
    const matches = getCurrentJDMatches();
    if (matches.length === 0) {
      toast.error('No matches to export');
      return;
    }

    const csvContent = [
      ['Candidate Name', 'Email', 'Match Score', 'Matched Skills', 'Strengths', 'Weaknesses'],
      ...matches.map(match => [
        match.candidate.name || match.candidate.parsedData?.name || 'Unknown',
        match.candidate.email || match.candidate.parsedData?.email || 'No email',
        match.score + '%',
        match.analysis.skillMatches.join('; '),
        match.analysis.strengths.join('; '),
        match.analysis.weaknesses.join('; ')
      ])
    ].map(row => row.map(field => `"${field}"`).join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `matches-${selectedJD}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    
    toast.success('Matches exported successfully!');
  };

  const getScoreGradient = (score) => {
    if (score >= 85) return 'from-green-500 to-emerald-600';
    if (score >= 70) return 'from-amber-500 to-orange-600';
    if (score >= 50) return 'from-red-500 to-pink-600';
    return 'from-gray-500 to-gray-600';
  };

  return (
    <div className="min-h-screen bg-[#0a0a0b] p-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-8"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6">
          <div>
            <h1 className="text-3xl lg:text-4xl font-bold text-white mb-2">
              AI Resume Matching
            </h1>
            <p className="text-gray-400 text-lg">
              Advanced AI-powered matching using Gemini AI
            </p>
          </div>
        </div>
      </motion.div>

      {/* Matching Controls */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="mb-6"
      >
        <div className="bg-[#111113] border border-gray-800 rounded-2xl p-6 shadow-2xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-4">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Select Job Description
              </label>
              <select
                value={selectedJD}
                onChange={(e) => setSelectedJD(e.target.value)}
                className="w-full bg-[#0a0a0b] border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-colors"
              >
                <option value="">Choose a JD</option>
                {jds.map((jd) => (
                  <option key={jd.id} value={jd.id}>
                    {jd.title} - {jd.department}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="lg:col-span-3">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Minimum Match Score
              </label>
              <select
                value={minScore}
                onChange={(e) => setMinScore(Number(e.target.value))}
                className="w-full bg-[#0a0a0b] border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-colors"
              >
                <option value={50}>50% - Fair</option>
                <option value={60}>60% - Good</option>
                <option value={70}>70% - Very Good</option>
                <option value={80}>80% - Excellent</option>
                <option value={90}>90% - Outstanding</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <div className="text-center p-3 bg-[#0a0a0b] rounded-xl border border-gray-800">
                <div className="text-2xl font-bold text-purple-400">
                  {getCurrentJDMatches().length}
                </div>
                <div className="text-sm text-gray-400">
                  Current Matches
                </div>
              </div>
            </div>

            <div className="lg:col-span-3">
              <button
                onClick={runAIMatching}
                disabled={matching || !selectedJD || candidates.length === 0}
                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 disabled:from-gray-600 disabled:to-gray-700 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-300 flex items-center justify-center gap-2 disabled:cursor-not-allowed"
              >
                {matching ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Matching...
                  </>
                ) : (
                  <>
                    <FiCpu className="text-lg" />
                    Run AI Match
                  </>
                )}
              </button>
            </div>
          </div>

          {selectedJD && (
            <div className="mt-4 p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl">
              <p className="text-sm text-blue-400">
                Matching candidates against: <strong>{jds.find(j => j.id === selectedJD)?.title}</strong>
                <br />
                Minimum required score: <strong>{minScore}%</strong> | 
                Candidates to analyze: <strong>{candidates.filter(c => c.parsed).length}</strong>
              </p>
            </div>
          )}
        </div>
      </motion.div>

      {/* Progress Indicator */}
      {matching && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-6"
        >
          <div className="bg-[#111113] border border-gray-800 rounded-2xl p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-10 h-10 bg-purple-500/20 rounded-full flex items-center justify-center">
                <FiCpu className="text-xl text-purple-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">AI Analysis in Progress</h3>
                <p className="text-gray-400 text-sm">
                  Gemini AI is analyzing candidates and generating detailed match reports...
                </p>
              </div>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div className="bg-gradient-to-r from-purple-500 to-blue-500 h-2 rounded-full animate-pulse"></div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Stats Overview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6"
      >
        <div className="bg-[#111113] border border-gray-800 rounded-2xl p-6 text-center hover:border-purple-500 transition-all duration-300">
          <div className="w-12 h-12 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
            <FiUser className="text-xl text-purple-400" />
          </div>
          <div className="text-2xl font-bold text-white mb-1">
            {candidates.filter(c => c.parsed).length}
          </div>
          <div className="text-gray-400 text-sm">Analyzable Candidates</div>
        </div>

        <div className="bg-[#111113] border border-gray-800 rounded-2xl p-6 text-center hover:border-purple-500 transition-all duration-300">
          <div className="w-12 h-12 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
            <FiBriefcase className="text-xl text-blue-400" />
          </div>
          <div className="text-2xl font-bold text-white mb-1">
            {jds.length}
          </div>
          <div className="text-gray-400 text-sm">Job Descriptions</div>
        </div>

        <div className="bg-[#111113] border border-gray-800 rounded-2xl p-6 text-center hover:border-purple-500 transition-all duration-300">
          <div className="w-12 h-12 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
            <FiTrendingUp className="text-xl text-green-400" />
          </div>
          <div className="text-2xl font-bold text-white mb-1">
            {getAllMatches().length}
          </div>
          <div className="text-gray-400 text-sm">Total AI Matches</div>
        </div>

        <div className="bg-[#111113] border border-gray-800 rounded-2xl p-6 text-center hover:border-purple-500 transition-all duration-300">
          <div className="w-12 h-12 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
            <FiAward className="text-xl text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white mb-1">
            {getTopMatches().length}
          </div>
          <div className="text-gray-400 text-sm">Top Matches</div>
        </div>
      </motion.div>

      {/* Results Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="bg-[#111113] border border-gray-800 rounded-2xl overflow-hidden"
      >
        {/* Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between p-6 border-b border-gray-800">
          <div className="flex space-x-1 bg-[#0a0a0b] rounded-xl p-1 mb-4 lg:mb-0">
            {[
              { label: `Current JD Matches`, count: getCurrentJDMatches().length },
              { label: `Top Matches`, count: getTopMatches().length },
              { label: `All AI Matches`, count: getAllMatches().length },
            ].map((tab, index) => (
              <button
                key={index}
                onClick={() => setActiveTab(index)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  activeTab === index
                    ? 'bg-purple-600 text-white shadow-lg'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>
          
          {getCurrentJDMatches().length > 0 && (
            <button
              onClick={exportMatches}
              className="flex items-center gap-2 px-4 py-2 border border-gray-700 text-gray-300 hover:text-white hover:border-purple-500 rounded-xl transition-colors"
            >
              <FiDownload className="text-lg" />
              Export CSV
            </button>
          )}
        </div>

        {/* Tab Content */}
        <div className="p-6">
          <AnimatePresence mode="wait">
            {activeTab === 0 && (
              <motion.div
                key="current"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
                {!selectedJD ? (
                  <div className="text-center py-12">
                    <FiBriefcase className="text-6xl text-gray-600 mx-auto mb-4" />
                    <h3 className="text-xl text-gray-400 mb-2">Select a Job Description</h3>
                    <p className="text-gray-500">
                      Choose a JD from the dropdown above to start AI matching
                    </p>
                  </div>
                ) : getCurrentJDMatches().length === 0 ? (
                  <div className="text-center py-12">
                    <FiAward className="text-6xl text-gray-600 mx-auto mb-4" />
                    <h3 className="text-xl text-gray-400 mb-2">No Matches Found</h3>
                    <p className="text-gray-500">
                      {matching ? 'AI analysis in progress...' : 'Run AI matching to find qualified candidates'}
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {getCurrentJDMatches().map((match, index) => (
                      <motion.div
                        key={match.candidate.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="bg-[#0a0a0b] border border-gray-800 rounded-2xl overflow-hidden hover:border-purple-500/50 transition-all duration-300"
                      >
                        <div className="p-6">
                          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-3">
                                <h3 className="text-xl font-bold text-white">
                                  {match.candidate.name || match.candidate.parsedData?.name || 'Unknown Candidate'}
                                </h3>
                                <span 
                                  className={`px-3 py-1 rounded-full text-sm font-semibold text-white bg-gradient-to-r ${getScoreGradient(match.score)}`}
                                >
                                  {getMatchLevel(match.score)} - {match.score}%
                                </span>
                              </div>
                              
                              <p className="text-gray-400 mb-4">
                                {match.candidate.email || match.candidate.parsedData?.email}
                              </p>

                              <p className="text-gray-300 italic mb-4">
                                {match.analysis.explanation}
                              </p>

                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
                                <div>
                                  <h4 className="text-green-400 font-semibold mb-2 flex items-center gap-2">
                                    <FiCheckCircle />
                                    Key Strengths
                                  </h4>
                                  <div className="flex flex-wrap gap-2">
                                    {match.analysis.strengths.slice(0, 3).map((strength, idx) => (
                                      <span key={idx} className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-sm border border-green-500/30">
                                        {strength}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                                <div>
                                  <h4 className="text-amber-400 font-semibold mb-2 flex items-center gap-2">
                                    <FiAlertCircle />
                                    Areas for Improvement
                                  </h4>
                                  <div className="flex flex-wrap gap-2">
                                    {match.analysis.weaknesses.slice(0, 2).map((weakness, idx) => (
                                      <span key={idx} className="px-3 py-1 bg-amber-500/20 text-amber-400 rounded-full text-sm border border-amber-500/30">
                                        {weakness}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="flex gap-2">
                              <button 
                                onClick={() => openMatchDetails(match)}
                                className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition-colors"
                              >
                                <FiEye />
                                View Analysis
                              </button>
                            </div>
                          </div>

                          {/* Expandable Details */}
                          <div className="border-t border-gray-800 mt-4 pt-4">
                            <button
                              onClick={() => toggleCardExpand(match.candidate.id)}
                              className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
                            >
                              <FiChevronDown className={`transform transition-transform ${expandedCards[match.candidate.id] ? 'rotate-180' : ''}`} />
                              Match Details
                            </button>
                            
                            <AnimatePresence>
                              {expandedCards[match.candidate.id] && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  className="mt-4 space-y-4"
                                >
                                  <div>
                                    <h5 className="text-white font-semibold mb-2">
                                      Matched Skills ({match.analysis.skillMatches.length})
                                    </h5>
                                    <div className="flex flex-wrap gap-2">
                                      {match.analysis.skillMatches.map((skill, idx) => (
                                        <span key={idx} className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-sm border border-blue-500/30">
                                          {skill}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                  
                                  {match.analysis.missingSkills.length > 0 && (
                                    <div>
                                      <h5 className="text-red-400 font-semibold mb-2">
                                        Missing Important Skills
                                      </h5>
                                      <div className="flex flex-wrap gap-2">
                                        {match.analysis.missingSkills.map((skill, idx) => (
                                          <span key={idx} className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-sm border border-red-500/30">
                                            {skill}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 1 && (
              <motion.div
                key="top"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <TopMatchesView 
                  matches={getTopMatches()} 
                  getScoreGradient={getScoreGradient}
                  openMatchDetails={openMatchDetails}
                />
              </motion.div>
            )}

            {activeTab === 2 && (
              <motion.div
                key="all"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <AllMatchesView 
                  matches={getAllMatches()} 
                  getScoreGradient={getScoreGradient}
                  openMatchDetails={openMatchDetails}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Match Details Dialog */}
      <AnimatePresence>
        {detailDialog.open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black bg-opacity-50 z-50"
              onClick={closeMatchDetails}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-11/12 max-w-4xl max-h-[90vh] bg-[#111113] border border-gray-800 rounded-2xl z-50 overflow-hidden"
            >
              <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="text-2xl font-bold mb-2">AI Match Analysis</h2>
                    <p className="text-purple-100">Detailed breakdown of candidate-job match</p>
                  </div>
                  <button
                    onClick={closeMatchDetails}
                    className="text-white hover:text-gray-200 transition-colors"
                  >
                    <FiX className="text-2xl" />
                  </button>
                </div>
              </div>

              <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
                {detailDialog.data && (
                  <MatchAnalysisDetail match={detailDialog.data} getScoreGradient={getScoreGradient} />
                )}
              </div>

              <div className="border-t border-gray-800 p-4">
                <button
                  onClick={closeMatchDetails}
                  className="w-full py-3 bg-gray-800 hover:bg-gray-700 text-white rounded-xl transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

// Additional components for different views
const TopMatchesView = ({ matches, getScoreGradient, openMatchDetails }) => (
  <div>
    <h3 className="text-xl font-semibold text-white mb-4">Best Overall Matches</h3>
    {matches.length === 0 ? (
      <div className="text-center py-8 text-gray-400">
        No top matches found. Run AI matching to discover the best candidates.
      </div>
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {matches.map((match, index) => (
          <div key={match.candidate.id} className="bg-[#0a0a0b] border border-gray-800 rounded-2xl p-6 hover:border-purple-500/50 transition-all duration-300">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h4 className="text-lg font-semibold text-white mb-1">
                  {match.candidate.name || match.candidate.parsedData?.name}
                </h4>
                <p className="text-gray-400 text-sm">{match.jdTitle}</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-sm font-semibold text-white bg-gradient-to-r ${getScoreGradient(match.score)}`}>
                {match.score}%
              </span>
            </div>
            <button 
              onClick={() => openMatchDetails(match)}
              className="w-full py-2 border border-gray-700 text-gray-300 hover:text-white hover:border-purple-500 rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              <FiEye />
              View Analysis
            </button>
          </div>
        ))}
      </div>
    )}
  </div>
);

const AllMatchesView = ({ matches, getScoreGradient, openMatchDetails }) => (
  <div>
    <h3 className="text-xl font-semibold text-white mb-4">All AI-Generated Matches</h3>
    {matches.length === 0 ? (
      <div className="text-center py-8 text-gray-400">
        No matches found yet. Run AI matching across different job descriptions.
      </div>
    ) : (
      <div className="space-y-3">
        {matches.map((match) => (
          <div key={`${match.candidate.id}-${match.jdId}`} className="bg-[#0a0a0b] border border-gray-800 rounded-2xl p-4 hover:border-purple-500/50 transition-all duration-300">
            <div className="flex justify-between items-center">
              <div className="flex-1">
                <p className="text-white font-medium">
                  {match.candidate.name || match.candidate.parsedData?.name} → {match.jdTitle}
                </p>
                <p className="text-gray-400 text-sm mt-1">
                  {match.analysis.explanation}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`px-3 py-1 rounded-full text-sm font-semibold text-white bg-gradient-to-r ${getScoreGradient(match.score)}`}>
                  {match.score}%
                </span>
                <button 
                  onClick={() => openMatchDetails(match)}
                  className="p-2 text-gray-400 hover:text-white hover:bg-purple-500/20 rounded-lg transition-colors"
                >
                  <FiEye />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);

const MatchAnalysisDetail = ({ match, getScoreGradient }) => (
  <div className="space-y-6">
    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      <div>
        <h3 className="text-2xl font-bold text-white mb-2">
          {match.candidate.name || match.candidate.parsedData?.name}
        </h3>
        <p className="text-gray-400">
          Matched with: {match.jdTitle}
        </p>
      </div>
      <span className={`px-4 py-2 rounded-full text-lg font-bold text-white bg-gradient-to-r ${getScoreGradient(match.score)}`}>
        {match.score}% Match
      </span>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-[#0a0a0b] border border-gray-800 rounded-2xl p-6">
        <h4 className="text-green-400 font-semibold mb-4 flex items-center gap-2">
          <FiCheckCircle />
          Key Strengths
        </h4>
        <div className="space-y-2">
          {match.analysis.strengths.map((strength, index) => (
            <div key={index} className="flex items-center gap-3">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <p className="text-gray-300">{strength}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[#0a0a0b] border border-gray-800 rounded-2xl p-6">
        <h4 className="text-amber-400 font-semibold mb-4 flex items-center gap-2">
          <FiAlertCircle />
          Areas for Improvement
        </h4>
        <div className="space-y-2">
          {match.analysis.weaknesses.map((weakness, index) => (
            <div key={index} className="flex items-center gap-3">
              <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
              <p className="text-gray-300">{weakness}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[#0a0a0b] border border-gray-800 rounded-2xl p-6">
        <h4 className="text-blue-400 font-semibold mb-4">Matched Skills</h4>
        <div className="flex flex-wrap gap-2">
          {match.analysis.skillMatches.map((skill, index) => (
            <span key={index} className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-sm border border-blue-500/30">
              {skill}
            </span>
          ))}
        </div>
      </div>

      <div className="bg-[#0a0a0b] border border-gray-800 rounded-2xl p-6">
        <h4 className="text-red-400 font-semibold mb-4">Missing Skills</h4>
        {match.analysis.missingSkills.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {match.analysis.missingSkills.map((skill, index) => (
              <span key={index} className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-sm border border-red-500/30">
                {skill}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-gray-400">No critical skills missing</p>
        )}
      </div>
    </div>

    <div className="bg-[#0a0a0b] border border-gray-800 rounded-2xl p-6">
      <h4 className="text-white font-semibold mb-4">AI Analysis Summary</h4>
      <p className="text-gray-300 leading-relaxed">
        {match.analysis.explanation}
      </p>
    </div>
  </div>
);