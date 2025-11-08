// app/dashboard/hr/page.tsx
'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import {
  doc,
  getDoc,
  collection,
  getDocs,
  query,
  where,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import toast from 'react-hot-toast';
import ResumeUpload from '@/components/ResumeUpload';
import JDCreation from '@/components/JDCreation';
import JDMatching from '@/components/JDMatching';
import CandidatesManagement from '@/components/CandidatesManagement';
import CreateInterview from '@/components/CreateInterview';
import FeedbackManagement from '@/components/FeedbackManagement';
import HRProfile from '@/components/HRProfile';
import InterviewRecordings from '@/components/InterviewRecordings';
import HRInterviews from '@/components/HRInterviews';

// React Icons
import {
  FiBell,
  FiMenu,
  FiChevronLeft,
  FiPlus,
  FiUpload,
  FiFileText,
  FiVideo,
  FiUsers,
  FiBriefcase,
  FiBarChart2,
  FiPieChart,
  FiLogOut,
  FiUser,
  FiCalendar,
  FiTrendingUp,
  FiMessageSquare,
  FiSettings,
  FiPlayCircle,
} from 'react-icons/fi';

export default function HRDashboard() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [hrData, setHrData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [jds, setJds] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [feedbacks, setFeedbacks] = useState([]);

  const { user, signOut } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    const checkMobile = () => {
      if (window.innerWidth < 1024) {
        setSidebarOpen(false);
      } else {
        setSidebarOpen(true);
      }
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    if (user) {
      fetchHRData();
      fetchJDs();
      fetchCandidates();
      fetchInterviews();
      fetchAnalyticsData();
      fetchFeedbacks();
    }
  }, [user]);

  const fetchHRData = async () => {
    try {
      setLoading(true);
      if (!user?.uid) {
        toast.error('User not authenticated');
        return;
      }

      const hrDocRef = doc(db, 'hr', user.uid);
      const hrDoc = await getDoc(hrDocRef);

      if (hrDoc.exists()) {
        setHrData(hrDoc.data());
      } else {
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          setHrData(userDoc.data());
        }
      }
    } catch (error) {
      console.error('Error fetching HR data:', error);
      toast.error('Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const fetchJDs = async () => {
    try {
      const jdsQuery = query(
        collection(db, 'jds'),
        where('hrId', '==', user.uid)
      );
      const querySnapshot = await getDocs(jdsQuery);
      const jdsData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setJds(jdsData);
    } catch (error) {
      console.error('Error fetching JDs:', error);
      toast.error('Failed to load job descriptions');
    }
  };

  const fetchCandidates = async () => {
    try {
      const candidatesQuery = query(
        collection(db, 'candidates'),
        where('hrId', '==', user.uid)
      );
      const querySnapshot = await getDocs(candidatesQuery);
      const candidatesData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setCandidates(candidatesData);
    } catch (error) {
      console.error('Error fetching candidates:', error);
    }
  };

  const fetchInterviews = async () => {
    try {
      const interviewsQuery = query(
        collection(db, 'interviews'),
        where('hrId', '==', user.uid)
      );
      const querySnapshot = await getDocs(interviewsQuery);
      const interviewsData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setInterviews(interviewsData);
    } catch (error) {
      console.error('Error fetching interviews:', error);
    }
  };

  const fetchAnalyticsData = async () => {
    try {
      // Mock analytics data - replace with actual Firestore queries
      const mockAnalytics = {
        totalCandidates: candidates.length,
        totalJDs: jds.length,
        totalInterviews: interviews.length,
        matchRate: candidates.length > 0 ? 
          (candidates.filter(c => c.matchedJDs && c.matchedJDs.length > 0).length / candidates.length * 100).toFixed(1) : 0,
        avgInterviewScore: 78.5,
        topSkills: ['JavaScript', 'React', 'Node.js', 'Python', 'AWS'],
        candidateStatus: {
          hired: 12,
          inProcess: 8,
          rejected: 15,
          new: candidates.length - 35
        },
        monthlyStats: [
          { month: 'Jan', candidates: 45, interviews: 23 },
          { month: 'Feb', candidates: 52, interviews: 28 },
          { month: 'Mar', candidates: 48, interviews: 25 },
          { month: 'Apr', candidates: 65, interviews: 32 },
          { month: 'May', candidates: 58, interviews: 29 },
          { month: 'Jun', candidates: 72, interviews: 38 }
        ]
      };
      setAnalyticsData(mockAnalytics);
    } catch (error) {
      console.error('Error fetching analytics data:', error);
    }
  };

  const fetchFeedbacks = async () => {
    try {
      const feedbacksQuery = query(
        collection(db, 'feedbacks'),
        where('hrId', '==', user.uid)
      );
      const querySnapshot = await getDocs(feedbacksQuery);
      const feedbacksData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setFeedbacks(feedbacksData);
    } catch (error) {
      console.error('Error fetching feedbacks:', error);
      // Mock data for demonstration
      const mockFeedbacks = [
        {
          id: '1',
          candidateName: 'John Doe',
          candidateEmail: 'john@example.com',
          rating: 4,
          feedback: 'The interview process was smooth and the questions were relevant to the job role.',
          suggestions: 'Could include more practical coding exercises.',
          interviewId: 'int1',
          createdAt: new Date('2024-01-15'),
          status: 'reviewed'
        },
        {
          id: '2',
          candidateName: 'Jane Smith',
          candidateEmail: 'jane@example.com',
          rating: 5,
          feedback: 'Excellent interview experience. The AI interviewer was professional and engaging.',
          suggestions: 'None, everything was perfect!',
          interviewId: 'int2',
          createdAt: new Date('2024-01-18'),
          status: 'new'
        }
      ];
      setFeedbacks(mockFeedbacks);
    }
  };

const handleLogout = async () => {
  try {
    await signOut(); // Changed from logout() to signOut()
    router.push('/');
    toast.success('Logged out successfully');
  } catch (error) {
    console.error('Logout error:', error);
    toast.error('Logout failed');
  }
};

  const renderDashboardContent = () => {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center py-16">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            className="text-purple-500"
          >
            <FiFileText className="text-5xl" />
          </motion.div>
          <p className="text-gray-400 mt-4 text-lg">Loading your dashboard...</p>
        </div>
      );
    }

    return (
      <div className="w-full space-y-6">
        {/* Welcome Card */}
        <div className="bg-[#111113] border border-gray-800 rounded-2xl p-6 shadow-2xl">
          <div className="flex flex-col md:flex-row items-center space-y-4 md:space-y-0 md:space-x-6">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full flex items-center justify-center border-2 border-purple-400 shadow-lg">
              {hrData?.companyLogo ? (
                <img 
                  src={hrData.companyLogo} 
                  alt="Company Logo" 
                  className="w-16 h-16 rounded-full object-cover"
                />
              ) : (
                <FiBriefcase className="text-2xl text-white" />
              )}
            </div>
            <div className="text-center md:text-left">
              <h1 className="text-3xl font-bold text-white mb-2">
                Welcome back, {hrData?.fullName}!
              </h1>
              <p className="text-xl text-purple-300 mb-2">
                {hrData?.designation} at {hrData?.companyName}
              </p>
              <p className="text-gray-400">
                Manage candidates, create job descriptions, and conduct AI-powered interviews.
              </p>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Candidates */}
          <div className="bg-[#111113] border border-gray-800 rounded-2xl p-6 text-center hover:border-purple-500 transition-all duration-300 hover:shadow-2xl hover:shadow-purple-500/20">
            <div className="w-14 h-14 bg-gradient-to-br from-purple-500/20 to-purple-600/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <FiUsers className="text-2xl text-purple-400" />
            </div>
            <div className="text-4xl font-bold text-white mb-2">{candidates.length}</div>
            <div className="text-gray-400 font-medium">Total Candidates</div>
          </div>

          {/* Job Descriptions */}
          <div className="bg-[#111113] border border-gray-800 rounded-2xl p-6 text-center hover:border-purple-500 transition-all duration-300 hover:shadow-2xl hover:shadow-purple-500/20">
            <div className="w-14 h-14 bg-gradient-to-br from-blue-500/20 to-blue-600/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <FiBriefcase className="text-2xl text-blue-400" />
            </div>
            <div className="text-4xl font-bold text-white mb-2">{jds.length}</div>
            <div className="text-gray-400 font-medium">Job Descriptions</div>
          </div>

          {/* Interviews */}
          <div className="bg-[#111113] border border-gray-800 rounded-2xl p-6 text-center hover:border-purple-500 transition-all duration-300 hover:shadow-2xl hover:shadow-purple-500/20">
            <div className="w-14 h-14 bg-gradient-to-br from-green-500/20 to-green-600/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <FiVideo className="text-2xl text-green-400" />
            </div>
            <div className="text-4xl font-bold text-white mb-2">{interviews.length}</div>
            <div className="text-gray-400 font-medium">Interviews</div>
          </div>

          {/* Matches Found */}
          <div className="bg-[#111113] border border-gray-800 rounded-2xl p-6 text-center hover:border-purple-500 transition-all duration-300 hover:shadow-2xl hover:shadow-purple-500/20">
            <div className="w-14 h-14 bg-gradient-to-br from-amber-500/20 to-amber-600/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <FiBarChart2 className="text-2xl text-amber-400" />
            </div>
            <div className="text-4xl font-bold text-white mb-2">
              {candidates.filter(c => c.matchedJDs && c.matchedJDs.length > 0).length}
            </div>
            <div className="text-gray-400 font-medium">Matches Found</div>
          </div>
        </div>

        {/* Quick Actions & Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Quick Actions */}
          <div className="bg-[#111113] border border-gray-800 rounded-2xl p-6">
            <h3 className="text-xl font-bold text-white mb-4">Quick Actions</h3>
            <div className="border-b border-gray-700 mb-4"></div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: FiUpload, label: 'Upload Resume', tab: 'candidates', color: 'purple' },
                { icon: FiPlus, label: 'Create JD', tab: 'jd-management', color: 'blue' },
                { icon: FiVideo, label: 'Create Interview', tab: 'create-interview', color: 'purple' },
                { icon: FiBarChart2, label: 'Match Resumes', tab: 'matching', color: 'green' },
                { icon: FiUsers, label: 'Manage Candidates', tab: 'candidates-management', color: 'gray' },
                { icon: FiPlayCircle, label: 'View Recordings', tab: 'recordings', color: 'orange' },
                { icon: FiMessageSquare, label: 'Feedback', tab: 'feedback', color: 'teal' },
                { icon: FiSettings, label: 'Profile', tab: 'profile', color: 'red' },
              ].map((action, index) => (
                <motion.button
                  key={index}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveTab(action.tab)}
                  className={`
                    h-20 rounded-xl border-2 transition-all duration-300 flex flex-col items-center justify-center
                    ${action.color === 'purple' ? 'border-purple-500/30 hover:border-purple-500 hover:bg-purple-500/10' :
                      action.color === 'blue' ? 'border-blue-500/30 hover:border-blue-500 hover:bg-blue-500/10' :
                      action.color === 'green' ? 'border-green-500/30 hover:border-green-500 hover:bg-green-500/10' :
                      action.color === 'orange' ? 'border-orange-500/30 hover:border-orange-500 hover:bg-orange-500/10' :
                      action.color === 'teal' ? 'border-teal-500/30 hover:border-teal-500 hover:bg-teal-500/10' :
                      action.color === 'red' ? 'border-red-500/30 hover:border-red-500 hover:bg-red-500/10' :
                      'border-gray-600/30 hover:border-gray-500 hover:bg-gray-500/10'}
                  `}
                >
                  <action.icon className={`text-lg mb-1 ${
                    action.color === 'purple' ? 'text-purple-400' :
                    action.color === 'blue' ? 'text-blue-400' :
                    action.color === 'green' ? 'text-green-400' :
                    action.color === 'orange' ? 'text-orange-400' :
                    action.color === 'teal' ? 'text-teal-400' :
                    action.color === 'red' ? 'text-red-400' : 'text-gray-400'
                  }`} />
                  <span className="text-xs text-white font-medium text-center px-2">{action.label}</span>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-[#111113] border border-gray-800 rounded-2xl p-6">
            <h3 className="text-xl font-bold text-white mb-4">Recent Activity</h3>
            <div className="border-b border-gray-700 mb-4"></div>
            {candidates.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                No candidates uploaded yet. Upload resumes to get started.
              </div>
            ) : (
              <div className="space-y-3">
                {candidates.slice(0, 4).map((candidate, index) => (
                  <motion.div
                    key={candidate.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-gray-900/50 rounded-xl p-4 border border-gray-800 hover:border-purple-500/50 transition-all duration-300"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="text-white font-semibold">{candidate.name || "Unknown Candidate"}</h4>
                      <div className="flex space-x-2">
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          candidate.parsed ? "bg-green-500/20 text-green-400" : "bg-amber-500/20 text-amber-400"
                        }`}>
                          {candidate.parsed ? "Parsed" : "Pending"}
                        </span>
                        {candidate.matchedJDs && candidate.matchedJDs.length > 0 && (
                          <span className="px-2 py-1 bg-purple-500/20 text-purple-400 rounded-full text-xs">
                            {candidate.matchedJDs.length} matches
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-gray-400 text-sm">
                      Uploaded {new Date(candidate.uploadedAt?.toDate()).toLocaleDateString()}
                    </p>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Interviews */}
        <div className="bg-[#111113] border border-gray-800 rounded-2xl p-6">
          <h3 className="text-xl font-bold text-white mb-4">Recent Interviews</h3>
          <div className="border-b border-gray-700 mb-4"></div>
          {interviews.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              No interviews scheduled yet. Create your first interview to get started.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {interviews.slice(0, 3).map((interview) => (
                <motion.div
                  key={interview.id}
                  whileHover={{ scale: 1.02 }}
                  className="bg-gray-900/50 rounded-xl p-4 border border-gray-800 hover:border-purple-500/50 transition-all duration-300"
                >
                  <div className="flex justify-between items-start mb-3">
                    <h4 className="text-white font-semibold text-lg">{interview.jobRole}</h4>
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      interview.status === 'completed' ? 'bg-green-500/20 text-green-400' :
                      interview.status === 'in-progress' ? 'bg-amber-500/20 text-amber-400' :
                      'bg-blue-500/20 text-blue-400'
                    }`}>
                      {interview.status}
                    </span>
                  </div>
                  <div className="space-y-2 text-sm text-gray-400">
                    <p><strong>Candidate:</strong> {interview.candidate?.name}</p>
                    <p><strong>Difficulty:</strong> {interview.difficulty}</p>
                    <p><strong>Duration:</strong> {interview.duration} minutes</p>
                  </div>
                  <div className="flex gap-2 mt-4 flex-wrap">
                    {interview.keyFocusAreas?.slice(0, 3).map((area, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 bg-purple-500/20 text-purple-400 rounded-lg text-xs"
                      >
                        {area}
                      </span>
                    ))}
                  </div>
                  <button
                    onClick={() => window.open(interview.interviewLink, '_blank')}
                    className="w-full mt-4 bg-purple-600 hover:bg-purple-700 text-white py-2 rounded-lg transition-colors duration-300"
                  >
                    View Interview
                  </button>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderContent = () => {
    switch (activeTab) {
      case "dashboard":
        return (
          <div className="w-full px-4">
            {renderDashboardContent()}
          </div>
        );
      case "candidates":
        return (
          <div className="w-full">
            <ResumeUpload onUploadSuccess={fetchCandidates} />
          </div>
        );
      case "candidates-management":
        return (
          <div className="w-full">
            <CandidatesManagement candidates={candidates} onCandidatesUpdate={fetchCandidates} />
          </div>
        );
      case "jd-management":
        return (
          <div className="w-full">
            <JDCreation jds={jds} onJDCreate={fetchJDs} />
          </div>
        );
      case "matching":
        return (
          <div className="w-full">
            <JDMatching
              candidates={candidates}
              jds={jds}
              onMatch={fetchCandidates}
            />
          </div>
        );
      case "create-interview":
        return (
          <div className="w-full">
            <CreateInterview />
          </div>
        );
      case "interviews":
        return (
          <div className="w-full">
            <HRInterviews interviews={interviews} />
          </div>
        );
      case "recordings":
        return (
          <div className="w-full">
            <InterviewRecordings />
          </div>
        );
      case "feedback":
        return (
          <div className="w-full">
            <FeedbackManagement 
              feedbacks={feedbacks}
              onFeedbackUpdate={fetchFeedbacks}
            />
          </div>
        );
      case "profile":
        return (
          <div className="w-full">
            <HRProfile hrData={hrData} onProfileUpdate={fetchHRData} />
          </div>
        );
      default:
        return (
          <div className="w-full px-4">
            <div className="bg-[#111113] border border-gray-800 rounded-2xl p-8 text-center">
              <h3 className="text-xl text-gray-400 mb-2">
                {activeTab} section is under development
              </h3>
              <p className="text-gray-500">
                This feature will be available soon!
              </p>
            </div>
          </div>
        );
    }
  };

  const getPageTitle = () => {
    const titles = {
      'dashboard': 'Dashboard',
      'candidates': 'Upload Resume',
      'candidates-management': 'Candidates Management',
      'jd-management': 'JD Management',
      'matching': 'Resume Matching',
      'create-interview': 'Create Interview',
      'interviews': 'Interviews Management',
      'recordings': 'Interview Recordings',
      'feedback': 'Candidate Feedback',
      'profile': 'Profile Settings'
    };
    return titles[activeTab] || activeTab.charAt(0).toUpperCase() + activeTab.slice(1);
  };

  return (
    <div className="flex h-screen bg-[#0a0a0b] overflow-hidden">
      {/* Custom Scrollbar Styles */}
      <style jsx global>{`
        .sidebar-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .sidebar-scrollbar::-webkit-scrollbar-track {
          background: #1f2937;
          border-radius: 10px;
          margin: 5px;
        }
        .sidebar-scrollbar::-webkit-scrollbar-thumb {
          background: linear-gradient(135deg, #8b5cf6, #7c3aed, #6d28d9);
          border-radius: 10px;
          border: 2px solid #1f2937;
        }
        .sidebar-scrollbar::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(135deg, #7c3aed, #6d28d9, #5b21b6);
        }
        .sidebar-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: #8b5cf6 #1f2937;
        }
      `}</style>

      {/* Sidebar */}
      <div className={`
        fixed lg:relative z-50 h-full bg-[#111113] border-r border-gray-800 transition-all duration-300
        ${sidebarOpen ? 'w-80 translate-x-0' : 'w-20 -translate-x-full lg:translate-x-0'}
      `}>
        <div className="flex flex-col h-full">
          {/* Sidebar Header */}
          <div className="flex-shrink-0 p-6 border-b border-gray-800">
            <div className={`flex items-center space-x-3 ${!sidebarOpen && 'justify-center'}`}>
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg border border-purple-400/30">
                {hrData?.companyLogo ? (
                  <img 
                    src={hrData.companyLogo} 
                    alt="Company Logo" 
                    className="w-10 h-10 rounded-lg object-cover"
                  />
                ) : (
                  <img 
                    src="/logo.png" 
                    alt="Prashne Logo" 
                    className="w-10 h-10 rounded-lg object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                      e.currentTarget.nextSibling.style.display = 'flex';
                    }}
                  />
                )}
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center hidden">
                  <FiBriefcase className="text-white text-lg" />
                </div>
              </div>
              {sidebarOpen && (
                <div>
                  <h2 className="text-xl font-bold text-white">HR Portal</h2>
                  <p className="text-gray-400 text-sm">Recruitment Dashboard</p>
                </div>
              )}
            </div>
          </div>

          {/* Navigation */}
          <div className="flex-1 overflow-y-auto sidebar-scrollbar">
            <nav className="p-4 space-y-2">
              {[
                { id: 'dashboard', label: 'Dashboard', icon: FiBarChart2 },
                { id: 'candidates', label: 'Upload Resume', icon: FiUpload },
                { id: 'candidates-management', label: 'Candidates', icon: FiUsers },
                { id: 'jd-management', label: 'JD Management', icon: FiBriefcase },
                { id: 'matching', label: 'Resume Matching', icon: FiPieChart },
                { id: 'create-interview', label: 'Create Interview', icon: FiVideo },
                { id: 'interviews', label: 'Interviews', icon: FiCalendar },
                { id: 'recordings', label: 'Recordings', icon: FiPlayCircle },
                { id: 'feedback', label: 'Feedback', icon: FiMessageSquare },
                { id: 'profile', label: 'Profile', icon: FiSettings },
              ].map((item) => (
                <motion.button
                  key={item.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveTab(item.id)}
                  className={`
                    w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group
                    ${activeTab === item.id 
                      ? 'bg-gradient-to-r from-purple-500/20 to-purple-600/20 text-purple-400 border border-purple-500/30 shadow-lg shadow-purple-500/10' 
                      : 'text-gray-400 hover:text-white hover:bg-gray-800/50 hover:border hover:border-gray-700/50'
                    }
                  `}
                >
                  <item.icon className={`text-lg flex-shrink-0 transition-all duration-200 ${
                    activeTab === item.id ? 'text-purple-400' : 'text-gray-400 group-hover:text-white'
                  }`} />
                  {sidebarOpen && (
                    <span className="font-medium truncate transition-all duration-200">
                      {item.label}
                    </span>
                  )}
                </motion.button>
              ))}
            </nav>
          </div>

          {/* Logout Section */}
          <div className="flex-shrink-0 p-4 border-t border-gray-800">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleLogout}
              className={`
                w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-gray-400 
                hover:text-white hover:bg-gradient-to-r hover:from-red-500/10 hover:to-red-600/10 
                border border-transparent hover:border-red-500/30 transition-all duration-200
                ${!sidebarOpen && 'justify-center'}
              `}
            >
              <FiLogOut className="text-lg flex-shrink-0" />
              {sidebarOpen && <span className="font-medium truncate">Logout</span>}
            </motion.button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {/* Top Bar */}
        <div className="flex-shrink-0 bg-[#111113] border-b border-gray-800 px-4 py-4 z-40">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center space-x-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="w-10 h-10 bg-purple-500/10 hover:bg-purple-500/20 rounded-lg flex items-center justify-center transition-all duration-300 text-purple-400 border border-purple-500/30"
              >
                {sidebarOpen ? <FiChevronLeft /> : <FiMenu />}
              </motion.button>
              <h1 className="text-2xl font-bold text-white bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
                {getPageTitle()}
              </h1>
            </div>

            <div className="flex items-center space-x-4">
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="w-10 h-10 bg-purple-500/10 hover:bg-purple-500/20 rounded-lg flex items-center justify-center transition-all duration-300 text-purple-400 border border-purple-500/30 relative"
              >
                <FiBell />
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-[#111113]"></span>
              </motion.button>
              <div className="flex items-center space-x-3">
                <div className="text-right hidden sm:block">
                  <p className="text-white font-medium text-sm">{hrData?.fullName || 'HR Manager'}</p>
                  <p className="text-gray-400 text-xs">{hrData?.companyName || 'Company'}</p>
                </div>
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full flex items-center justify-center border-2 border-purple-400/30 shadow-lg">
                  {user?.photoURL ? (
                    <img src={user.photoURL} alt="Profile" className="w-10 h-10 rounded-full" />
                  ) : (
                    <FiUser className="text-white" />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-auto">
          <div className="py-6">
            {renderContent()}
          </div>
        </div>
      </div>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}