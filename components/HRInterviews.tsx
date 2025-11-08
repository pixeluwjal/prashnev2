// components/HRInterviews.tsx
'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  collection, 
  getDocs, 
  doc, 
  updateDoc, 
  deleteDoc,
  query,
  where,
  orderBy 
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';
import { 
  FiCalendar, 
  FiVideo, 
  FiEdit, 
  FiTrash2, 
  FiEye, 
  FiPlus, 
  FiSearch, 
  FiFilter,
  FiX,
  FiClock,
  FiUser,
  FiBriefcase,
  FiBarChart2,
  FiRefreshCw,
  FiMail,
  FiSave,
  FiList,
  FiExternalLink,
  FiCopy,
  FiAward,
  FiBook,
  FiCode
} from 'react-icons/fi';

interface Interview {
  id: string;
  candidateId: string;
  candidate: {
    name: string;
    email: string;
    education?: string[];
    experience?: number;
    skills?: string[];
    summary?: string;
  };
  hrId: string;
  jobRole: string;
  difficulty: string;
  duration: number;
  experienceLevel: string;
  status: 'scheduled' | 'in-progress' | 'completed' | 'cancelled';
  interviewLink: string;
  keyFocusAreas: string[];
  keySkills: string[];
  customQuestions: string[];
  uniqueId: string;
  createdAt: any;
  vapiCallId?: string;
  videoRecordingUrl?: string;
}

interface HRInterviewsProps {
  interviews?: Interview[];
  onInterviewsUpdate?: () => void;
}

const difficultyOptions = ['beginner', 'intermediate', 'advanced'];
const experienceLevelOptions = ['entry', 'mid', 'senior', 'executive'];
const durationOptions = [15, 30, 45, 60, 90, 120];
const focusAreaOptions = [
  'Technical Skills',
  'Communication',
  'Problem Solving',
  'Teamwork',
  'Leadership',
  'Cultural Fit',
  'Project Management',
  'Critical Thinking',
  'Creativity',
  'Adaptability'
];

const skillOptions = [
  'JavaScript', 'TypeScript', 'React', 'Vue', 'Angular', 'Node.js', 'Python',
  'Java', 'Spring Boot', 'SQL', 'MongoDB', 'AWS', 'Docker', 'Kubernetes',
  'Git', 'CI/CD', 'REST API', 'GraphQL', 'Machine Learning', 'Data Analysis',
  'UI/UX Design', 'Agile Methodology', 'Scrum', 'Project Management'
];

export default function HRInterviews({ interviews: propInterviews, onInterviewsUpdate }: HRInterviewsProps) {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedInterview, setSelectedInterview] = useState<Interview | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingInterview, setEditingInterview] = useState<Interview | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [newSkill, setNewSkill] = useState('');
  const [newEducation, setNewEducation] = useState('');
  const [newQuestion, setNewQuestion] = useState('');

  const { user } = useAuthStore();

  const statusColors = {
    scheduled: 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
    'in-progress': 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
    completed: 'bg-green-500/20 text-green-400 border border-green-500/30',
    cancelled: 'bg-red-500/20 text-red-400 border border-red-500/30'
  };

  const difficultyColors = {
    beginner: 'bg-green-500/20 text-green-400 border border-green-500/30',
    intermediate: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
    advanced: 'bg-red-500/20 text-red-400 border border-red-500/30'
  };

  const statusActions = {
    scheduled: [
      { label: 'Start Interview', status: 'in-progress', color: 'bg-amber-500 hover:bg-amber-600' }
    ],
    'in-progress': [
      { label: 'Mark Completed', status: 'completed', color: 'bg-green-500 hover:bg-green-600' },
      { label: 'Cancel Interview', status: 'cancelled', color: 'bg-red-500 hover:bg-red-600' }
    ],
    completed: [
      { label: 'Reopen Interview', status: 'in-progress', color: 'bg-blue-500 hover:bg-blue-600' }
    ],
    cancelled: [
      { label: 'Reschedule', status: 'scheduled', color: 'bg-purple-500 hover:bg-purple-600' }
    ]
  };

  const getInterviewLink = (interviewId: string) => {
    const baseUrl = window.location.origin;
    return `${baseUrl}/interview/${interviewId}`;
  };

  const copyInterviewLink = (interviewId: string) => {
    const link = getInterviewLink(interviewId);
    navigator.clipboard.writeText(link).then(() => {
      toast.success('Interview link copied to clipboard!');
    }).catch(() => {
      toast.error('Failed to copy link');
    });
  };

  const fetchInterviews = async () => {
    try {
      setLoading(true);
      if (!user?.uid) {
        toast.error('User not authenticated');
        return;
      }

      const interviewsQuery = query(
        collection(db, 'interviews'),
        where('hrId', '==', user.uid),
        orderBy('createdAt', 'desc')
      );
      
      const querySnapshot = await getDocs(interviewsQuery);
      const interviewsData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        interviewLink: getInterviewLink(doc.id)
      })) as Interview[];

      setInterviews(interviewsData);
    } catch (error) {
      console.error('Error fetching interviews:', error);
      toast.error('Failed to load interviews');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (propInterviews) {
      const interviewsWithLinks = propInterviews.map(interview => ({
        ...interview,
        interviewLink: getInterviewLink(interview.id)
      }));
      setInterviews(interviewsWithLinks);
      setLoading(false);
    } else {
      fetchInterviews();
    }
  }, [propInterviews]);

  const updateInterviewStatus = async (interviewId: string, newStatus: Interview['status']) => {
    try {
      const interviewRef = doc(db, 'interviews', interviewId);
      await updateDoc(interviewRef, {
        status: newStatus,
        updatedAt: new Date()
      });

      setInterviews(prev => prev.map(interview => 
        interview.id === interviewId 
          ? { ...interview, status: newStatus }
          : interview
      ));

      toast.success(`Interview marked as ${newStatus}`);
      onInterviewsUpdate?.();
    } catch (error) {
      console.error('Error updating interview status:', error);
      toast.error('Failed to update interview status');
    }
  };

  const deleteInterview = async (interviewId: string) => {
    try {
      await deleteDoc(doc(db, 'interviews', interviewId));
      
      setInterviews(prev => prev.filter(interview => interview.id !== interviewId));
      setDeleteConfirm(null);
      
      toast.success('Interview deleted successfully');
      onInterviewsUpdate?.();
    } catch (error) {
      console.error('Error deleting interview:', error);
      toast.error('Failed to delete interview');
    }
  };

  const updateInterviewDetails = async (updatedData: Partial<Interview>) => {
    if (!editingInterview) return;

    try {
      setSaving(true);
      const interviewRef = doc(db, 'interviews', editingInterview.id);
      await updateDoc(interviewRef, {
        ...updatedData,
        updatedAt: new Date()
      });

      setInterviews(prev => prev.map(interview => 
        interview.id === editingInterview.id 
          ? { ...interview, ...updatedData }
          : interview
      ));

      setIsEditModalOpen(false);
      setEditingInterview(null);
      toast.success('Interview updated successfully');
      onInterviewsUpdate?.();
    } catch (error) {
      console.error('Error updating interview:', error);
      toast.error('Failed to update interview');
    } finally {
      setSaving(false);
    }
  };

  const handleEditInputChange = (field: string, value: any) => {
    if (!editingInterview) return;
    
    setEditingInterview(prev => {
      if (!prev) return null;
      
      if (field.includes('.')) {
        const [parent, child] = field.split('.');
        return {
          ...prev,
          [parent]: {
            ...prev[parent as keyof Interview],
            [child]: value
          }
        };
      }
      
      return {
        ...prev,
        [field]: value
      };
    });
  };

  const handleFocusAreaChange = (area: string, isChecked: boolean) => {
    if (!editingInterview) return;

    setEditingInterview(prev => {
      if (!prev) return null;

      const currentAreas = prev.keyFocusAreas || [];
      let newAreas;

      if (isChecked) {
        newAreas = [...currentAreas, area];
      } else {
        newAreas = currentAreas.filter(a => a !== area);
      }

      return {
        ...prev,
        keyFocusAreas: newAreas
      };
    });
  };

  const handleSkillChange = (skill: string, isChecked: boolean) => {
    if (!editingInterview) return;

    setEditingInterview(prev => {
      if (!prev) return null;

      const currentSkills = prev.keySkills || [];
      let newSkills;

      if (isChecked) {
        newSkills = [...currentSkills, skill];
      } else {
        newSkills = currentSkills.filter(s => s !== skill);
      }

      return {
        ...prev,
        keySkills: newSkills
      };
    });
  };

  const addCustomSkill = () => {
    if (!editingInterview || !newSkill.trim()) return;

    setEditingInterview(prev => {
      if (!prev) return null;

      const currentSkills = prev.keySkills || [];
      const updatedSkills = [...currentSkills, newSkill.trim()];

      return {
        ...prev,
        keySkills: updatedSkills
      };
    });

    setNewSkill('');
  };

  const removeSkill = (skillToRemove: string) => {
    if (!editingInterview) return;

    setEditingInterview(prev => {
      if (!prev) return null;

      const updatedSkills = prev.keySkills.filter(skill => skill !== skillToRemove);

      return {
        ...prev,
        keySkills: updatedSkills
      };
    });
  };

  const addEducation = () => {
    if (!editingInterview || !newEducation.trim()) return;

    setEditingInterview(prev => {
      if (!prev) return null;

      const currentEducation = prev.candidate.education || [];
      const updatedEducation = [...currentEducation, newEducation.trim()];

      return {
        ...prev,
        candidate: {
          ...prev.candidate,
          education: updatedEducation
        }
      };
    });

    setNewEducation('');
  };

  const removeEducation = (educationToRemove: string) => {
    if (!editingInterview) return;

    setEditingInterview(prev => {
      if (!prev) return null;

      const updatedEducation = prev.candidate.education?.filter(edu => edu !== educationToRemove) || [];

      return {
        ...prev,
        candidate: {
          ...prev.candidate,
          education: updatedEducation
        }
      };
    });
  };

  const addCustomQuestion = () => {
    if (!editingInterview || !newQuestion.trim()) return;

    setEditingInterview(prev => {
      if (!prev) return null;

      const currentQuestions = prev.customQuestions || [];
      const updatedQuestions = [...currentQuestions, newQuestion.trim()];

      return {
        ...prev,
        customQuestions: updatedQuestions
      };
    });

    setNewQuestion('');
  };

  const removeCustomQuestion = (questionToRemove: string) => {
    if (!editingInterview) return;

    setEditingInterview(prev => {
      if (!prev) return null;

      const updatedQuestions = prev.customQuestions.filter(question => question !== questionToRemove);

      return {
        ...prev,
        customQuestions: updatedQuestions
      };
    });
  };

  const filteredInterviews = interviews.filter(interview => {
    const matchesSearch = 
      interview.candidate.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      interview.jobRole.toLowerCase().includes(searchTerm.toLowerCase()) ||
      interview.candidate.email.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || interview.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const getStatusCounts = () => {
    const counts = {
      all: interviews.length,
      scheduled: interviews.filter(i => i.status === 'scheduled').length,
      'in-progress': interviews.filter(i => i.status === 'in-progress').length,
      completed: interviews.filter(i => i.status === 'completed').length,
      cancelled: interviews.filter(i => i.status === 'cancelled').length
    };
    return counts;
  };

  const openInterviewModal = (interview: Interview) => {
    setSelectedInterview(interview);
    setIsModalOpen(true);
  };

  const openEditModal = (interview: Interview) => {
    setEditingInterview(JSON.parse(JSON.stringify(interview)));
    setIsEditModalOpen(true);
  };

  const closeModals = () => {
    setIsModalOpen(false);
    setIsEditModalOpen(false);
    setSelectedInterview(null);
    setEditingInterview(null);
    setDeleteConfirm(null);
    setNewSkill('');
    setNewEducation('');
    setNewQuestion('');
  };

  const formatDate = (date: any) => {
    if (!date) return 'Unknown date';
    try {
      if (date.toDate) {
        return date.toDate().toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
      }
      return new Date(date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return 'Invalid date';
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
              <FiCalendar className="text-5xl" />
            </motion.div>
            <p className="text-gray-400 mt-4 text-lg">Loading interviews...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full px-4">
      <div className="bg-[#111113] border border-gray-800 rounded-2xl p-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold text-white mb-2 bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
              Interviews Management
            </h2>
            <p className="text-gray-400">Manage and track all candidate interviews</p>
          </div>
          <div className="flex items-center space-x-4 mt-4 lg:mt-0">
            <div className="text-right">
              <div className="text-2xl font-bold text-white">{interviews.length}</div>
              <div className="text-gray-400 text-sm">Total Interviews</div>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500/20 to-purple-600/30 rounded-xl flex items-center justify-center border border-purple-500/30">
              <FiCalendar className="text-2xl text-purple-400" />
            </div>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={fetchInterviews}
              className="w-12 h-12 bg-gradient-to-br from-blue-500/20 to-blue-600/30 hover:from-blue-500/30 hover:to-blue-600/40 rounded-xl flex items-center justify-center border border-blue-500/30 transition-all duration-300"
              title="Refresh interviews"
            >
              <FiRefreshCw className="text-2xl text-blue-400" />
            </motion.button>
          </div>
        </div>

        {/* Stats and Filters */}
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
          {Object.entries(getStatusCounts()).map(([status, count]) => (
            <motion.button
              key={status}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setStatusFilter(status)}
              className={`p-4 rounded-2xl border-2 transition-all duration-300 backdrop-blur-sm ${
                statusFilter === status 
                  ? 'bg-gradient-to-br from-purple-500/20 to-purple-600/20 border-purple-500 text-purple-400 shadow-lg shadow-purple-500/10' 
                  : 'bg-gradient-to-br from-gray-900/50 to-gray-800/50 border-gray-700 text-gray-400 hover:border-purple-500/50 hover:shadow-lg hover:shadow-purple-500/5'
              }`}
            >
              <div className="text-2xl font-bold text-white mb-1">{count}</div>
              <div className="text-sm font-medium capitalize">{status.replace('-', ' ')}</div>
            </motion.button>
          ))}
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col lg:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <FiSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by candidate name, job role, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-gradient-to-br from-gray-900/50 to-gray-800/50 border border-gray-700 rounded-xl pl-12 pr-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all duration-300 backdrop-blur-sm"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all duration-300 backdrop-blur-sm"
            >
              <option value="all">All Status</option>
              <option value="scheduled">Scheduled</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {/* Interviews Grid */}
        {filteredInterviews.length === 0 ? (
          <div className="text-center py-16">
            <div className="relative inline-block mb-4">
              <FiCalendar className="text-6xl text-gray-500 mb-4 mx-auto" />
              <div className="absolute inset-0 bg-purple-500/10 rounded-full blur-sm"></div>
            </div>
            <h3 className="text-xl text-gray-400 mb-2 font-medium">No interviews found</h3>
            <p className="text-gray-500 mb-6 max-w-md mx-auto">
              {interviews.length === 0 
                ? "Create your first interview to get started with AI-powered candidate assessments"
                : "No interviews match your search criteria"
              }
            </p>
            {interviews.length === 0 && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => window.location.href = '/dashboard/hr?tab=create-interview'}
                className="bg-gradient-to-br from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white px-8 py-3 rounded-xl transition-all duration-300 flex items-center mx-auto font-medium shadow-lg shadow-purple-500/20"
              >
                <FiPlus className="mr-2" />
                Create Interview
              </motion.button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredInterviews.map((interview, index) => (
              <motion.div
                key={interview.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 rounded-2xl p-6 border border-gray-700 hover:border-purple-500/50 transition-all duration-300 group hover:shadow-xl hover:shadow-purple-500/10 backdrop-blur-sm"
              >
                {/* Header */}
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <h3 className="text-white font-bold text-lg mb-1 truncate">
                      {interview.candidate.name}
                    </h3>
                    <p className="text-purple-300 text-sm font-medium truncate">
                      {interview.jobRole}
                    </p>
                  </div>
                  <div className="flex space-x-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium border backdrop-blur-sm ${statusColors[interview.status]}`}>
                      {interview.status.replace('-', ' ')}
                    </span>
                  </div>
                </div>

                {/* Candidate Info */}
                <div className="space-y-3 mb-4">
                  <div className="flex items-center space-x-3 text-sm text-gray-400">
                    <FiMail className="text-blue-400" />
                    <span className="truncate">{interview.candidate.email}</span>
                  </div>
                  <div className="flex items-center space-x-3 text-sm text-gray-400">
                    <FiClock className="text-green-400" />
                    <span>{interview.duration} minutes</span>
                    <span className={`px-2 py-1 rounded text-xs border backdrop-blur-sm ${difficultyColors[interview.difficulty as keyof typeof difficultyColors]}`}>
                      {interview.difficulty}
                    </span>
                  </div>
                  {interview.candidate.experience && (
                    <div className="flex items-center space-x-3 text-sm text-gray-400">
                      <FiBarChart2 className="text-amber-400" />
                      <span>{interview.candidate.experience} years experience</span>
                    </div>
                  )}
                </div>

                {/* Key Focus Areas */}
                <div className="mb-4">
                  <p className="text-gray-400 text-sm font-medium mb-2">Focus Areas</p>
                  <div className="flex flex-wrap gap-1">
                    {interview.keyFocusAreas.slice(0, 3).map((area, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 bg-gradient-to-br from-purple-500/20 to-purple-600/20 text-purple-400 rounded-lg text-xs border border-purple-500/30 backdrop-blur-sm"
                      >
                        {area}
                      </span>
                    ))}
                    {interview.keyFocusAreas.length > 3 && (
                      <span className="px-2 py-1 bg-gradient-to-br from-gray-700 to-gray-600 text-gray-300 rounded-lg text-xs backdrop-blur-sm">
                        +{interview.keyFocusAreas.length - 3} more
                      </span>
                    )}
                  </div>
                </div>

                {/* Created Date */}
                <div className="text-gray-500 text-xs mb-4">
                  Created: {formatDate(interview.createdAt)}
                </div>

                {/* Actions */}
                <div className="flex flex-col space-y-3">
                  {/* Status Actions */}
                  <div className="flex space-x-2">
                    {(statusActions[interview.status] || []).map((action, index) => (
                      <motion.button
                        key={index}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => updateInterviewStatus(interview.id, action.status as Interview['status'])}
                        className={`flex-1 ${action.color} text-white py-2 px-3 rounded-lg transition-all duration-300 text-sm font-medium flex items-center justify-center shadow-lg`}
                      >
                        {action.label}
                      </motion.button>
                    ))}
                  </div>

                  {/* View/Edit/Delete Actions */}
                  <div className="flex space-x-2">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => openInterviewModal(interview)}
                      className="flex-1 bg-gradient-to-br from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white py-2 px-3 rounded-lg transition-all duration-300 text-sm font-medium flex items-center justify-center shadow-lg shadow-blue-500/20"
                    >
                      <FiEye className="mr-1" />
                      View
                    </motion.button>
                    
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => openEditModal(interview)}
                      className="flex-1 bg-gradient-to-br from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white py-2 px-3 rounded-lg transition-all duration-300 text-sm font-medium flex items-center justify-center shadow-lg shadow-amber-500/20"
                    >
                      <FiEdit className="mr-1" />
                      Edit
                    </motion.button>
                    
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setDeleteConfirm(interview.id)}
                      className="flex-1 bg-gradient-to-br from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white py-2 px-3 rounded-lg transition-all duration-300 text-sm font-medium flex items-center justify-center shadow-lg shadow-red-500/20"
                    >
                      <FiTrash2 className="mr-1" />
                      Delete
                    </motion.button>
                  </div>

                  {/* Interview Link - Only for scheduled interviews */}
                  {interview.status === 'scheduled' && (
                    <div className="pt-3 border-t border-gray-700/50">
                      <div className="flex space-x-2">
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => window.open(getInterviewLink(interview.id), '_blank')}
                          className="flex-1 bg-gradient-to-br from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white py-2 px-3 rounded-lg transition-all duration-300 text-sm font-medium flex items-center justify-center shadow-lg shadow-purple-500/20"
                        >
                          <FiExternalLink className="mr-1" />
                          Open Interview
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => copyInterviewLink(interview.id)}
                          className="bg-gradient-to-br from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white py-2 px-3 rounded-lg transition-all duration-300 text-sm font-medium flex items-center justify-center shadow-lg shadow-gray-500/20"
                        >
                          <FiCopy className="text-lg" />
                        </motion.button>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Interview Details Modal */}
        <AnimatePresence>
          {isModalOpen && selectedInterview && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              onClick={closeModals}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="bg-[#111113] border border-gray-800 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-800 bg-gradient-to-r from-gray-900/50 to-purple-900/10">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-2xl font-bold text-white truncate">
                      {selectedInterview.candidate.name}
                    </h3>
                    <p className="text-purple-300 font-medium">{selectedInterview.jobRole}</p>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.1, rotate: 90 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={closeModals}
                    className="text-gray-400 hover:text-white transition-colors duration-300 p-2 hover:bg-gray-800 rounded-xl ml-4"
                  >
                    <FiX className="text-2xl" />
                  </motion.button>
                </div>

                {/* Modal Content */}
                <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Left Column */}
                    <div className="space-y-6">
                      {/* Candidate Information */}
                      <div className="bg-gradient-to-br from-gray-900/30 to-gray-800/30 rounded-2xl p-5 border border-gray-700/50 backdrop-blur-sm">
                        <h4 className="text-white font-semibold mb-4 flex items-center text-lg">
                          <FiUser className="mr-3 text-blue-400" />
                          Candidate Information
                        </h4>
                        <div className="space-y-3 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-400">Name:</span>
                            <span className="text-white font-medium">{selectedInterview.candidate.name}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Email:</span>
                            <span className="text-white font-medium">{selectedInterview.candidate.email}</span>
                          </div>
                          {selectedInterview.candidate.experience && (
                            <div className="flex justify-between">
                              <span className="text-gray-400">Experience:</span>
                              <span className="text-white font-medium">{selectedInterview.candidate.experience} years</span>
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span className="text-gray-400">Status:</span>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium backdrop-blur-sm ${statusColors[selectedInterview.status]}`}>
                              {selectedInterview.status.replace('-', ' ')}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Interview Details */}
                      <div className="bg-gradient-to-br from-gray-900/30 to-gray-800/30 rounded-2xl p-5 border border-gray-700/50 backdrop-blur-sm">
                        <h4 className="text-white font-semibold mb-4 flex items-center text-lg">
                          <FiBriefcase className="mr-3 text-green-400" />
                          Interview Details
                        </h4>
                        <div className="space-y-3 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-400">Job Role:</span>
                            <span className="text-white font-medium">{selectedInterview.jobRole}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Difficulty:</span>
                            <span className={`px-2 py-1 rounded text-xs backdrop-blur-sm ${difficultyColors[selectedInterview.difficulty as keyof typeof difficultyColors]}`}>
                              {selectedInterview.difficulty}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Duration:</span>
                            <span className="text-white font-medium">{selectedInterview.duration} minutes</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Experience Level:</span>
                            <span className="text-white font-medium capitalize">{selectedInterview.experienceLevel}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right Column */}
                    <div className="space-y-6">
                      {/* Key Focus Areas */}
                      <div className="bg-gradient-to-br from-gray-900/30 to-gray-800/30 rounded-2xl p-5 border border-gray-700/50 backdrop-blur-sm">
                        <h4 className="text-white font-semibold mb-4 flex items-center text-lg">
                          <FiList className="mr-3 text-purple-400" />
                          Key Focus Areas
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {selectedInterview.keyFocusAreas.map((area, index) => (
                            <span
                              key={index}
                              className="px-3 py-2 bg-gradient-to-br from-purple-500/20 to-purple-600/20 text-purple-400 rounded-lg border border-purple-500/30 backdrop-blur-sm text-sm"
                            >
                              {area}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Key Skills */}
                      {selectedInterview.keySkills && selectedInterview.keySkills.length > 0 && (
                        <div className="bg-gradient-to-br from-gray-900/30 to-gray-800/30 rounded-2xl p-5 border border-gray-700/50 backdrop-blur-sm">
                          <h4 className="text-white font-semibold mb-4 flex items-center text-lg">
                            <FiAward className="mr-3 text-amber-400" />
                            Key Skills
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {selectedInterview.keySkills.map((skill, index) => (
                              <span
                                key={index}
                                className="px-3 py-2 bg-gradient-to-br from-amber-500/20 to-amber-600/20 text-amber-400 rounded-lg border border-amber-500/30 backdrop-blur-sm text-sm"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Interview Link */}
                      {selectedInterview.status === 'scheduled' && (
                        <div className="bg-gradient-to-br from-gray-900/30 to-gray-800/30 rounded-2xl p-5 border border-gray-700/50 backdrop-blur-sm">
                          <h4 className="text-white font-semibold mb-4 flex items-center text-lg">
                            <FiVideo className="mr-3 text-amber-400" />
                            Interview Link
                          </h4>
                          <div className="space-y-3">
                            <div className="flex space-x-3">
                              <input
                                type="text"
                                value={getInterviewLink(selectedInterview.id)}
                                readOnly
                                className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm"
                              />
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => copyInterviewLink(selectedInterview.id)}
                                className="bg-gradient-to-br from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white px-4 py-3 rounded-xl transition-all duration-300 font-medium flex items-center justify-center"
                              >
                                <FiCopy className="text-lg" />
                              </motion.button>
                            </div>
                            <motion.button
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => window.open(getInterviewLink(selectedInterview.id), '_blank')}
                              className="w-full bg-gradient-to-br from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white py-3 rounded-xl transition-all duration-300 font-medium flex items-center justify-center shadow-lg shadow-purple-500/20"
                            >
                              <FiExternalLink className="mr-2" />
                              Open Interview Page
                            </motion.button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Edit Interview Modal */}
        <AnimatePresence>
          {isEditModalOpen && editingInterview && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              onClick={closeModals}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="bg-[#111113] border border-gray-800 rounded-2xl w-full max-w-6xl max-h-[95vh] overflow-hidden shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-800 bg-gradient-to-r from-gray-900/50 to-purple-900/10">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-2xl font-bold text-white truncate">
                      Edit Interview - {editingInterview.candidate.name}
                    </h3>
                    <p className="text-purple-300 font-medium">{editingInterview.jobRole}</p>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.1, rotate: 90 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={closeModals}
                    className="text-gray-400 hover:text-white transition-colors duration-300 p-2 hover:bg-gray-800 rounded-xl ml-4"
                  >
                    <FiX className="text-2xl" />
                  </motion.button>
                </div>

                {/* Edit Form */}
                <div className="p-6 overflow-y-auto max-h-[calc(95vh-120px)]">
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                    {/* Left Column */}
                    <div className="space-y-6">
                      {/* Candidate Information */}
                      <div className="bg-gradient-to-br from-gray-900/30 to-gray-800/30 rounded-2xl p-6 border border-gray-700/50 backdrop-blur-sm">
                        <h4 className="text-white font-semibold mb-4 flex items-center text-lg">
                          <FiUser className="mr-3 text-blue-400" />
                          Candidate Information
                        </h4>
                        <div className="space-y-4">
                          <div>
                            <label className="block text-gray-400 text-sm font-medium mb-2">
                              Candidate Name
                            </label>
                            <input
                              type="text"
                              value={editingInterview.candidate.name}
                              onChange={(e) => handleEditInputChange('candidate.name', e.target.value)}
                              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all duration-300"
                            />
                          </div>
                          <div>
                            <label className="block text-gray-400 text-sm font-medium mb-2">
                              Candidate Email
                            </label>
                            <input
                              type="email"
                              value={editingInterview.candidate.email}
                              onChange={(e) => handleEditInputChange('candidate.email', e.target.value)}
                              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all duration-300"
                            />
                          </div>
                          <div>
                            <label className="block text-gray-400 text-sm font-medium mb-2">
                              Experience (years)
                            </label>
                            <input
                              type="number"
                              value={editingInterview.candidate.experience || ''}
                              onChange={(e) => handleEditInputChange('candidate.experience', parseInt(e.target.value) || 0)}
                              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all duration-300"
                            />
                          </div>
                          <div>
                            <label className="block text-gray-400 text-sm font-medium mb-2">
                              Candidate Summary
                            </label>
                            <textarea
                              value={editingInterview.candidate.summary || ''}
                              onChange={(e) => handleEditInputChange('candidate.summary', e.target.value)}
                              rows={3}
                              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all duration-300 resize-none"
                              placeholder="Enter candidate background and summary..."
                            />
                          </div>
                        </div>
                      </div>

                      {/* Education */}
                      <div className="bg-gradient-to-br from-gray-900/30 to-gray-800/30 rounded-2xl p-6 border border-gray-700/50 backdrop-blur-sm">
                        <h4 className="text-white font-semibold mb-4 flex items-center text-lg">
                          <FiBook className="mr-3 text-green-400" />
                          Education
                        </h4>
                        <div className="space-y-3">
                          <div className="flex space-x-2">
                            <input
                              type="text"
                              value={newEducation}
                              onChange={(e) => setNewEducation(e.target.value)}
                              placeholder="Add education entry..."
                              className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all duration-300 text-sm"
                            />
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={addEducation}
                              className="bg-gradient-to-br from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white px-4 py-2 rounded-xl transition-all duration-300 text-sm font-medium"
                            >
                              Add
                            </motion.button>
                          </div>
                          <div className="space-y-2 max-h-32 overflow-y-auto">
                            {editingInterview.candidate.education?.map((edu, index) => (
                              <div key={index} className="flex items-center justify-between bg-gray-800/50 rounded-lg p-3">
                                <span className="text-white text-sm flex-1">{edu}</span>
                                <motion.button
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                  onClick={() => removeEducation(edu)}
                                  className="text-red-400 hover:text-red-300 ml-2"
                                >
                                  <FiX className="text-lg" />
                                </motion.button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right Column */}
                    <div className="space-y-6">
                      {/* Interview Settings */}
                      <div className="bg-gradient-to-br from-gray-900/30 to-gray-800/30 rounded-2xl p-6 border border-gray-700/50 backdrop-blur-sm">
                        <h4 className="text-white font-semibold mb-4 flex items-center text-lg">
                          <FiBriefcase className="mr-3 text-amber-400" />
                          Interview Settings
                        </h4>
                        <div className="space-y-4">
                          <div>
                            <label className="block text-gray-400 text-sm font-medium mb-2">
                              Job Role
                            </label>
                            <input
                              type="text"
                              value={editingInterview.jobRole}
                              onChange={(e) => handleEditInputChange('jobRole', e.target.value)}
                              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all duration-300"
                            />
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-gray-400 text-sm font-medium mb-2">
                                Difficulty
                              </label>
                              <select
                                value={editingInterview.difficulty}
                                onChange={(e) => handleEditInputChange('difficulty', e.target.value)}
                                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all duration-300"
                              >
                                {difficultyOptions.map(level => (
                                  <option key={level} value={level}>{level}</option>
                                ))}
                              </select>
                            </div>
                            
                            <div>
                              <label className="block text-gray-400 text-sm font-medium mb-2">
                                Duration (minutes)
                              </label>
                              <select
                                value={editingInterview.duration}
                                onChange={(e) => handleEditInputChange('duration', parseInt(e.target.value))}
                                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all duration-300"
                              >
                                {durationOptions.map(duration => (
                                  <option key={duration} value={duration}>{duration}</option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-gray-400 text-sm font-medium mb-2">
                                Experience Level
                              </label>
                              <select
                                value={editingInterview.experienceLevel}
                                onChange={(e) => handleEditInputChange('experienceLevel', e.target.value)}
                                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all duration-300"
                              >
                                {experienceLevelOptions.map(level => (
                                  <option key={level} value={level}>{level}</option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-gray-400 text-sm font-medium mb-2">
                                Interview Status
                              </label>
                              <select
                                value={editingInterview.status}
                                onChange={(e) => handleEditInputChange('status', e.target.value)}
                                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all duration-300"
                              >
                                <option value="scheduled">Scheduled</option>
                                <option value="in-progress">In Progress</option>
                                <option value="completed">Completed</option>
                                <option value="cancelled">Cancelled</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Key Focus Areas */}
                      <div className="bg-gradient-to-br from-gray-900/30 to-gray-800/30 rounded-2xl p-6 border border-gray-700/50 backdrop-blur-sm">
                        <h4 className="text-white font-semibold mb-4 flex items-center text-lg">
                          <FiList className="mr-3 text-purple-400" />
                          Key Focus Areas
                        </h4>
                        <div className="space-y-3">
                          <p className="text-gray-400 text-sm">
                            Select the key areas to focus on during this interview:
                          </p>
                          <div className="grid grid-cols-1 gap-3 max-h-40 overflow-y-auto">
                            {focusAreaOptions.map((area) => (
                              <label key={area} className="flex items-center space-x-3 p-3 rounded-lg border border-gray-700 hover:border-purple-500/50 transition-all duration-200 cursor-pointer bg-gray-800/50">
                                <input
                                  type="checkbox"
                                  checked={editingInterview.keyFocusAreas.includes(area)}
                                  onChange={(e) => handleFocusAreaChange(area, e.target.checked)}
                                  className="w-4 h-4 text-purple-500 bg-gray-800 border-gray-700 rounded focus:ring-purple-500 focus:ring-2"
                                />
                                <span className="text-white text-sm">{area}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Full Width Sections */}
                    <div className="xl:col-span-2 space-y-6">
                      {/* Key Skills */}
                      <div className="bg-gradient-to-br from-gray-900/30 to-gray-800/30 rounded-2xl p-6 border border-gray-700/50 backdrop-blur-sm">
                        <h4 className="text-white font-semibold mb-4 flex items-center text-lg">
                          <FiCode className="mr-3 text-amber-400" />
                          Key Skills
                        </h4>
                        <div className="space-y-4">
                          <div className="flex space-x-2">
                            <input
                              type="text"
                              value={newSkill}
                              onChange={(e) => setNewSkill(e.target.value)}
                              placeholder="Add custom skill..."
                              className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all duration-300 text-sm"
                            />
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={addCustomSkill}
                              className="bg-gradient-to-br from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white px-4 py-2 rounded-xl transition-all duration-300 text-sm font-medium"
                            >
                              Add Skill
                            </motion.button>
                          </div>
                          
                          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 max-h-40 overflow-y-auto">
                            {skillOptions.map((skill) => (
                              <label key={skill} className="flex items-center space-x-3 p-3 rounded-lg border border-gray-700 hover:border-amber-500/50 transition-all duration-200 cursor-pointer bg-gray-800/50">
                                <input
                                  type="checkbox"
                                  checked={editingInterview.keySkills.includes(skill)}
                                  onChange={(e) => handleSkillChange(skill, e.target.checked)}
                                  className="w-4 h-4 text-amber-500 bg-gray-800 border-gray-700 rounded focus:ring-amber-500 focus:ring-2"
                                />
                                <span className="text-white text-sm">{skill}</span>
                              </label>
                            ))}
                          </div>
                          
                          {/* Selected Skills */}
                          <div>
                            <p className="text-gray-400 text-sm font-medium mb-2">Selected Skills:</p>
                            <div className="flex flex-wrap gap-2">
                              {editingInterview.keySkills.map((skill, index) => (
                                <span
                                  key={index}
                                  className="px-3 py-2 bg-gradient-to-br from-amber-500/20 to-amber-600/20 text-amber-400 rounded-lg border border-amber-500/30 backdrop-blur-sm text-sm flex items-center"
                                >
                                  {skill}
                                  <button
                                    onClick={() => removeSkill(skill)}
                                    className="ml-2 text-amber-300 hover:text-amber-200"
                                  >
                                    <FiX className="text-sm" />
                                  </button>
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Custom Questions */}
                      <div className="bg-gradient-to-br from-gray-900/30 to-gray-800/30 rounded-2xl p-6 border border-gray-700/50 backdrop-blur-sm">
                        <h4 className="text-white font-semibold mb-4 flex items-center text-lg">
                          <FiList className="mr-3 text-blue-400" />
                          Custom Questions
                        </h4>
                        <div className="space-y-3">
                          <div className="flex space-x-2">
                            <input
                              type="text"
                              value={newQuestion}
                              onChange={(e) => setNewQuestion(e.target.value)}
                              placeholder="Add custom question..."
                              className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all duration-300 text-sm"
                            />
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={addCustomQuestion}
                              className="bg-gradient-to-br from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white px-4 py-2 rounded-xl transition-all duration-300 text-sm font-medium"
                            >
                              Add Question
                            </motion.button>
                          </div>
                          <div className="space-y-2 max-h-32 overflow-y-auto">
                            {editingInterview.customQuestions.map((question, index) => (
                              <div key={index} className="flex items-center justify-between bg-gray-800/50 rounded-lg p-3">
                                <span className="text-white text-sm flex-1">{question || `Custom Question ${index + 1}`}</span>
                                <motion.button
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                  onClick={() => removeCustomQuestion(question)}
                                  className="text-red-400 hover:text-red-300 ml-2"
                                >
                                  <FiX className="text-lg" />
                                </motion.button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex space-x-3 mt-8 pt-6 border-t border-gray-800">
                    <button
                      onClick={closeModals}
                      className="flex-1 bg-gradient-to-br from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white py-3 rounded-xl transition-all duration-300 font-medium shadow-lg shadow-gray-500/20"
                    >
                      Cancel
                    </button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => updateInterviewDetails(editingInterview)}
                      disabled={saving}
                      className="flex-1 bg-gradient-to-br from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white py-3 rounded-xl transition-all duration-300 font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center shadow-lg shadow-purple-500/20"
                    >
                      <FiSave className="mr-2" />
                      {saving ? 'Saving...' : 'Save All Changes'}
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Delete Confirmation Modal */}
        <AnimatePresence>
          {deleteConfirm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              onClick={() => setDeleteConfirm(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="bg-[#111113] border border-gray-800 rounded-2xl p-6 max-w-md w-full shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <h3 className="text-xl font-bold text-white mb-2">Delete Interview</h3>
                <p className="text-gray-400 mb-6">
                  Are you sure you want to delete this interview? This action cannot be undone.
                </p>
                <div className="flex space-x-3">
                  <button
                    onClick={() => setDeleteConfirm(null)}
                    className="flex-1 bg-gradient-to-br from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white py-3 rounded-xl transition-all duration-300 font-medium shadow-lg shadow-gray-500/20"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => deleteInterview(deleteConfirm)}
                    className="flex-1 bg-gradient-to-br from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white py-3 rounded-xl transition-all duration-300 font-medium shadow-lg shadow-red-500/20"
                  >
                    Delete
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}