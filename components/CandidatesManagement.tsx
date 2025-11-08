// components/CandidatesManagement.tsx
'use client';
import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

interface Candidate {
  id: string;
  name: string;
  email: string;
  phone: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  uploadedAt: any;
  parsed: boolean;
  parsedData: {
    name?: string;
    email?: string;
    phone?: string;
    skills?: string[];
    experience?: number;
    education?: string[];
    summary?: string;
    location?: string;
    [key: string]: any;
  };
  skills: string[];
  experience: number;
  education: string[];
  summary: string;
  status: string;
  matchedJDs: any[];
  location?: string;
}

interface CandidatesManagementProps {
  candidates: Candidate[];
  onCandidatesUpdate: () => void;
}

export default function CandidatesManagement({ candidates, onCandidatesUpdate }: CandidatesManagementProps) {
  const [filteredCandidates, setFilteredCandidates] = useState<Candidate[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState<Partial<Candidate> | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const { user } = useAuthStore();

  useEffect(() => {
    filterCandidates();
  }, [candidates, searchTerm, statusFilter]);

  const filterCandidates = () => {
    let filtered = candidates;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(candidate =>
        candidate.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        candidate.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        candidate.skills?.some(skill => skill.toLowerCase().includes(searchTerm.toLowerCase())) ||
        candidate.parsedData?.skills?.some((skill: string) => skill.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(candidate => candidate.status === statusFilter);
    }

    setFilteredCandidates(filtered);
  };

  const handleView = (candidate: Candidate) => {
    setSelectedCandidate(candidate);
    setViewDialogOpen(true);
    setActiveTab('overview');
  };

  const handleEdit = (candidate: Candidate) => {
    setSelectedCandidate(candidate);
    setEditingCandidate({
      ...candidate,
      name: candidate.name || candidate.parsedData?.name || '',
      email: candidate.email || candidate.parsedData?.email || '',
      phone: candidate.phone || candidate.parsedData?.phone || '',
      skills: candidate.skills || candidate.parsedData?.skills || [],
      education: candidate.education || candidate.parsedData?.education || [],
      experience: candidate.experience || candidate.parsedData?.experience || 0,
      summary: candidate.summary || candidate.parsedData?.summary || '',
      location: candidate.location || candidate.parsedData?.location || '',
      status: candidate.status || 'new',
    });
    setEditDialogOpen(true);
  };

  const handleDelete = (candidate: Candidate) => {
    setSelectedCandidate(candidate);
    setDeleteDialogOpen(true);
  };

  const handleEditChange = (field: string, value: any) => {
    if (editingCandidate) {
      setEditingCandidate(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  const saveEdit = async () => {
    if (!editingCandidate || !selectedCandidate) return;

    try {
      setLoading(true);
      
      const updateData: any = {
        name: editingCandidate.name?.trim() || '',
        email: editingCandidate.email?.trim() || '',
        phone: editingCandidate.phone?.trim() || '',
        skills: editingCandidate.skills || [],
        experience: parseInt(editingCandidate.experience as any) || 0,
        education: editingCandidate.education || [],
        summary: editingCandidate.summary?.trim() || '',
        status: editingCandidate.status || 'new',
        location: editingCandidate.location?.trim() || '',
        updatedAt: new Date(),
      };

      // Update parsedData as well
      updateData.parsedData = {
        ...selectedCandidate.parsedData,
        name: updateData.name,
        email: updateData.email,
        phone: updateData.phone,
        skills: updateData.skills,
        experience: updateData.experience,
        education: updateData.education,
        summary: updateData.summary,
        location: updateData.location,
      };

      await updateDoc(doc(db, 'candidates', selectedCandidate.id), updateData);
      
      toast.success('Candidate updated successfully!');
      onCandidatesUpdate();
      setEditDialogOpen(false);
      setEditingCandidate(null);
    } catch (error) {
      console.error('Error updating candidate:', error);
      toast.error('Failed to update candidate');
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!selectedCandidate) return;

    try {
      setLoading(true);
      await deleteDoc(doc(db, 'candidates', selectedCandidate.id));
      toast.success('Candidate deleted successfully!');
      onCandidatesUpdate();
      setDeleteDialogOpen(false);
    } catch (error) {
      console.error('Error deleting candidate:', error);
      toast.error('Failed to delete candidate');
    } finally {
      setLoading(false);
    }
  };

  const updateCandidateStatus = async (candidateId: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'candidates', candidateId), {
        status: newStatus,
        updatedAt: new Date(),
      });
      toast.success('Candidate status updated!');
      onCandidatesUpdate();
    } catch (error) {
      console.error('Error updating candidate status:', error);
      toast.error('Failed to update candidate status');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new': return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
      case 'reviewed': return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      case 'shortlisted': return 'bg-green-500/20 text-green-300 border-green-500/30';
      case 'rejected': return 'bg-red-500/20 text-red-300 border-red-500/30';
      case 'interviewed': return 'bg-orange-500/20 text-orange-300 border-orange-500/30';
      default: return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'new': return '⭐';
      case 'reviewed': return '👀';
      case 'shortlisted': return '✅';
      case 'interviewed': return '📅';
      case 'rejected': return '❌';
      default: return '👤';
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getExperienceLevel = (years: number) => {
    if (years < 2) return 'Junior';
    if (years < 5) return 'Mid-Level';
    if (years < 10) return 'Senior';
    return 'Expert';
  };

  const getExperienceColor = (years: number) => {
    if (years < 2) return 'bg-green-500/20 text-green-300 border-green-500/30';
    if (years < 5) return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
    if (years < 10) return 'bg-orange-500/20 text-orange-300 border-orange-500/30';
    return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
  };

  const getStatusFlow = (currentStatus: string) => {
    const flow: { [key: string]: string } = {
      'new': 'reviewed',
      'reviewed': 'shortlisted',
      'shortlisted': 'interviewed',
      'interviewed': 'rejected',
      'rejected': 'new'
    };
    return flow[currentStatus] || 'new';
  };

  return (
    <div className="min-h-screen bg-[#111113] py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="bg-gradient-to-r from-purple-600/20 to-purple-800/20 border border-purple-500/30 rounded-2xl p-6 text-white mb-6 relative overflow-hidden backdrop-blur-sm">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h1 className="text-3xl lg:text-4xl font-bold mb-2 bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
                  Candidates Management
                </h1>
                <p className="text-gray-300 text-lg">Manage and review all uploaded candidate resumes</p>
              </div>
              <div className="mt-4 lg:mt-0 text-center lg:text-right">
                <div className="text-4xl lg:text-5xl font-bold text-purple-400">{candidates.length}</div>
                <div className="text-gray-300">Total Candidates</div>
              </div>
            </div>
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-purple-500/10 rounded-full"></div>
            <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-purple-700/10 rounded-full"></div>
          </div>
        </motion.div>

        {/* Filters and Search */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <div className="bg-[#1A1A1D] border border-gray-800 rounded-2xl shadow-2xl p-6 mb-6">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
              <div className="lg:col-span-2">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  <input
                    type="text"
                    placeholder="Search by name, email, or skills..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-700 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-[#111113] text-white placeholder-gray-400 transition-all"
                  />
                </div>
              </div>
              <div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-700 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-[#111113] text-white transition-all"
                >
                  <option value="all" className="bg-[#111113]">All Status</option>
                  <option value="new" className="bg-[#111113]">New</option>
                  <option value="reviewed" className="bg-[#111113]">Reviewed</option>
                  <option value="shortlisted" className="bg-[#111113]">Shortlisted</option>
                  <option value="rejected" className="bg-[#111113]">Rejected</option>
                  <option value="interviewed" className="bg-[#111113]">Interviewed</option>
                </select>
              </div>
              <div>
                <button className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-xl hover:shadow-lg transform hover:scale-105 transition-all duration-200 border border-purple-500/30">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Export Data
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Candidates Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <div className="bg-[#1A1A1D] border border-gray-800 rounded-2xl shadow-2xl overflow-hidden">
            {/* Desktop Table */}
            <div className="hidden lg:block">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-[#111113] border-b border-gray-800">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Candidate</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Contact</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Experience</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Skills</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Uploaded</th>
                      <th className="px-6 py-4 text-center text-xs font-semibold text-gray-400 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {filteredCandidates.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-6 py-12 text-center">
                          <div className="flex flex-col items-center">
                            <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mb-4">
                              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                              </svg>
                            </div>
                            <h3 className="text-lg font-semibold text-white mb-1">No candidates found</h3>
                            <p className="text-gray-400">
                              {searchTerm || statusFilter !== 'all' 
                                ? 'Try adjusting your search or filters' 
                                : 'Upload some resumes to get started'}
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filteredCandidates.map((candidate, index) => (
                        <motion.tr
                          key={candidate.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3, delay: index * 0.05 }}
                          className="hover:bg-gray-800/50 transition-colors"
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center space-x-3">
                              <div className="relative">
                                <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-purple-400 rounded-full flex items-center justify-center text-white font-bold text-lg">
                                  {candidate.name?.charAt(0)?.toUpperCase() || '?'}
                                </div>
                                <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-[#1A1A1D] ${
                                  candidate.status === 'new' ? 'bg-purple-500' :
                                  candidate.status === 'reviewed' ? 'bg-blue-500' :
                                  candidate.status === 'shortlisted' ? 'bg-green-500' :
                                  candidate.status === 'interviewed' ? 'bg-orange-500' : 'bg-red-500'
                                }`}></div>
                              </div>
                              <div>
                                <div className="font-semibold text-white">{candidate.name || 'Unknown Candidate'}</div>
                                <div className="text-sm text-gray-400 truncate max-w-xs">{candidate.fileName}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="space-y-1">
                              {candidate.email && (
                                <div className="flex items-center space-x-2">
                                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                  </svg>
                                  <span className="text-sm text-gray-300 truncate max-w-xs">{candidate.email}</span>
                                </div>
                              )}
                              {candidate.phone && (
                                <div className="flex items-center space-x-2">
                                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                  </svg>
                                  <span className="text-sm text-gray-300">{candidate.phone}</span>
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="space-y-2">
                              <div className="flex items-center space-x-2">
                                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                                <span className="font-semibold text-white">
                                  {candidate.experience || candidate.parsedData?.experience || 0} years
                                </span>
                              </div>
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getExperienceColor(candidate.experience || candidate.parsedData?.experience || 0)}`}>
                                {getExperienceLevel(candidate.experience || candidate.parsedData?.experience || 0)}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap gap-1 max-w-xs">
                              {(candidate.skills || candidate.parsedData?.skills || []).slice(0, 3).map((skill, skillIndex) => (
                                <span
                                  key={skillIndex}
                                  className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-500/20 text-purple-300 border border-purple-500/30"
                                >
                                  {skill}
                                </span>
                              ))}
                              {(candidate.skills || candidate.parsedData?.skills || []).length > 3 && (
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-800 text-gray-400 border border-gray-700">
                                  +{(candidate.skills || candidate.parsedData?.skills || []).length - 3}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <button
                              onClick={() => updateCandidateStatus(candidate.id, getStatusFlow(candidate.status || 'new'))}
                              className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-sm font-semibold border transition-all hover:scale-105 ${getStatusColor(candidate.status || 'new')}`}
                            >
                              <span>{getStatusIcon(candidate.status || 'new')}</span>
                              <span className="capitalize">{candidate.status || 'new'}</span>
                            </button>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center space-x-2">
                              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              <span className="text-sm text-gray-300">
                                {candidate.uploadedAt?.toDate?.()?.toLocaleDateString() || 'Unknown date'}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex justify-center space-x-2">
                              <button
                                onClick={() => handleView(candidate)}
                                className="p-2 text-gray-400 hover:text-purple-400 hover:bg-purple-500/10 rounded-lg transition-all"
                                title="View Details"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                              </button>
                              <button
                                onClick={() => handleEdit(candidate)}
                                className="p-2 text-gray-400 hover:text-green-400 hover:bg-green-500/10 rounded-lg transition-all"
                                title="Edit"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              </button>
                              <button
                                onClick={() => handleDelete(candidate)}
                                className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                                title="Delete"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
                            </div>
                          </td>
                        </motion.tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Cards */}
            <div className="lg:hidden">
              <div className="p-4 space-y-4">
                {filteredCandidates.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-white mb-1">No candidates found</h3>
                    <p className="text-gray-400">
                      {searchTerm || statusFilter !== 'all' 
                        ? 'Try adjusting your search or filters' 
                        : 'Upload some resumes to get started'}
                    </p>
                  </div>
                ) : (
                  filteredCandidates.map((candidate, index) => (
                    <motion.div
                      key={candidate.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: index * 0.05 }}
                      className="bg-[#111113] border border-gray-800 rounded-xl p-4 space-y-3"
                    >
                      {/* Header */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="relative">
                            <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-purple-400 rounded-full flex items-center justify-center text-white font-bold text-lg">
                              {candidate.name?.charAt(0)?.toUpperCase() || '?'}
                            </div>
                            <div className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-[#111113] ${
                              candidate.status === 'new' ? 'bg-purple-500' :
                              candidate.status === 'reviewed' ? 'bg-blue-500' :
                              candidate.status === 'shortlisted' ? 'bg-green-500' :
                              candidate.status === 'interviewed' ? 'bg-orange-500' : 'bg-red-500'
                            }`}></div>
                          </div>
                          <div>
                            <div className="font-semibold text-white">{candidate.name || 'Unknown Candidate'}</div>
                            <div className="text-sm text-gray-400">{candidate.email}</div>
                          </div>
                        </div>
                        <button
                          onClick={() => updateCandidateStatus(candidate.id, getStatusFlow(candidate.status || 'new'))}
                          className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-semibold border ${getStatusColor(candidate.status || 'new')}`}
                        >
                          <span>{getStatusIcon(candidate.status || 'new')}</span>
                          <span className="capitalize">{candidate.status || 'new'}</span>
                        </button>
                      </div>

                      {/* Details */}
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <div className="text-gray-400">Experience</div>
                          <div className="font-semibold text-white">{candidate.experience || 0} years</div>
                        </div>
                        <div>
                          <div className="text-gray-400">Phone</div>
                          <div className="font-semibold text-white">{candidate.phone || 'N/A'}</div>
                        </div>
                      </div>

                      {/* Skills */}
                      <div>
                        <div className="text-gray-400 text-sm mb-1">Skills</div>
                        <div className="flex flex-wrap gap-1">
                          {(candidate.skills || []).slice(0, 3).map((skill, skillIndex) => (
                            <span
                              key={skillIndex}
                              className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-500/20 text-purple-300 border border-purple-500/30"
                            >
                              {skill}
                            </span>
                          ))}
                          {(candidate.skills || []).length > 3 && (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-800 text-gray-400 border border-gray-700">
                              +{(candidate.skills || []).length - 3}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex justify-between pt-2 border-t border-gray-800">
                        <button
                          onClick={() => handleView(candidate)}
                          className="flex items-center space-x-1 text-purple-400 hover:text-purple-300 text-sm font-medium"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                          <span>View</span>
                        </button>
                        <button
                          onClick={() => handleEdit(candidate)}
                          className="flex items-center space-x-1 text-green-400 hover:text-green-300 text-sm font-medium"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDelete(candidate)}
                          className="flex items-center space-x-1 text-red-400 hover:text-red-300 text-sm font-medium"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                          <span>Delete</span>
                        </button>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* View Candidate Modal */}
      {viewDialogOpen && selectedCandidate && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#1A1A1D] border border-gray-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-purple-600/20 to-purple-800/20 border-b border-purple-500/30 text-white p-6">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center text-2xl font-bold border border-purple-500/30">
                  {selectedCandidate.name?.charAt(0)?.toUpperCase() || '?'}
                </div>
                <div className="flex-1">
                  <h2 className="text-2xl font-bold text-white">{selectedCandidate.name || 'Unknown Candidate'}</h2>
                  <div className="flex items-center space-x-2 mt-1">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold border ${getStatusColor(selectedCandidate.status || 'new')}`}>
                      {getStatusIcon(selectedCandidate.status || 'new')} {selectedCandidate.status || 'new'}
                    </span>
                    {selectedCandidate.location && (
                      <span className="text-gray-300 flex items-center space-x-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>{selectedCandidate.location}</span>
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => setViewDialogOpen(false)}
                  className="text-gray-400 hover:text-white hover:bg-white/10 rounded-full p-2 transition-all"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="border-b border-gray-800">
              <div className="flex overflow-x-auto">
                {['overview', 'skills', 'education', 'file'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`flex-1 px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                      activeTab === tab
                        ? 'border-purple-500 text-purple-400'
                        : 'border-transparent text-gray-400 hover:text-gray-300'
                    }`}
                  >
                    {tab === 'overview' && 'Overview'}
                    {tab === 'skills' && 'Skills & Experience'}
                    {tab === 'education' && 'Education & Summary'}
                    {tab === 'file' && 'File Details'}
                  </button>
                ))}
              </div>
            </div>

            {/* Content */}
            <div className="p-6 max-h-96 overflow-y-auto">
              {activeTab === 'overview' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-[#111113] border border-gray-800 rounded-xl p-6">
                    <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2 text-white">
                      <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      <span>Contact Information</span>
                    </h3>
                    <div className="space-y-3">
                      <div>
                        <div className="text-sm text-gray-400">Email</div>
                        <div className="font-medium text-white">{selectedCandidate.email || 'Not provided'}</div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-400">Phone</div>
                        <div className="font-medium text-white">{selectedCandidate.phone || 'Not provided'}</div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#111113] border border-gray-800 rounded-xl p-6">
                    <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2 text-white">
                      <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      <span>Experience</span>
                    </h3>
                    <div className="text-center py-2">
                      <div className="text-4xl font-bold text-purple-400">
                        {selectedCandidate.experience || selectedCandidate.parsedData?.experience || 0}
                      </div>
                      <div className="text-gray-400 mt-1">Years of Experience</div>
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium mt-2 border ${getExperienceColor(selectedCandidate.experience || selectedCandidate.parsedData?.experience || 0)}`}>
                        {getExperienceLevel(selectedCandidate.experience || selectedCandidate.parsedData?.experience || 0)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'skills' && (
                <div className="bg-[#111113] border border-gray-800 rounded-xl p-6">
                  <h3 className="text-lg font-semibold mb-4 text-white">Technical Skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {(selectedCandidate.skills || selectedCandidate.parsedData?.skills || []).map((skill, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-3 py-2 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-300 font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'education' && (
                <div className="space-y-6">
                  <div className="bg-[#111113] border border-gray-800 rounded-xl p-6">
                    <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2 text-white">
                      <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" />
                      </svg>
                      <span>Education</span>
                    </h3>
                    <div className="space-y-2">
                      {(selectedCandidate.education || selectedCandidate.parsedData?.education || []).map((edu, index) => (
                        <div key={index} className="flex items-center space-x-3 py-2 border-b border-gray-800 last:border-b-0">
                          <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                          <span className="text-gray-300">{edu}</span>
                        </div>
                      ))}
                      {(!selectedCandidate.education || selectedCandidate.education.length === 0) && 
                       (!selectedCandidate.parsedData?.education || selectedCandidate.parsedData.education.length === 0) && (
                        <div className="text-gray-500 italic">No education information provided</div>
                      )}
                    </div>
                  </div>

                  {selectedCandidate.summary && (
                    <div className="bg-[#111113] border border-gray-800 rounded-xl p-6">
                      <h3 className="text-lg font-semibold mb-4 text-white">Professional Summary</h3>
                      <p className="text-gray-300 leading-relaxed">{selectedCandidate.summary}</p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'file' && (
                <div className="bg-[#111113] border border-gray-800 rounded-xl p-6">
                  <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2 text-white">
                    <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <span>File Information</span>
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-gray-400">File Name</div>
                      <div className="font-medium text-white">{selectedCandidate.fileName}</div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-400">File Size</div>
                      <div className="font-medium text-white">{formatFileSize(selectedCandidate.fileSize)}</div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-400">Upload Date</div>
                      <div className="font-medium text-white">
                        {selectedCandidate.uploadedAt?.toDate?.()?.toLocaleDateString() || 'Unknown date'}
                      </div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-400">Parsing Status</div>
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${
                        selectedCandidate.parsed ? 'bg-green-500/20 text-green-300 border-green-500/30' : 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30'
                      }`}>
                        {selectedCandidate.parsed ? 'Successfully Parsed' : 'Not Parsed'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t border-gray-800 p-6 flex justify-end space-x-3">
              <button
                onClick={() => setViewDialogOpen(false)}
                className="px-6 py-2 border border-gray-700 rounded-xl text-gray-300 hover:bg-gray-800 transition-all"
              >
                Close
              </button>
              <button
                onClick={() => {
                  setViewDialogOpen(false);
                  handleEdit(selectedCandidate);
                }}
                className="px-6 py-2 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-xl hover:shadow-lg transition-all border border-purple-500/30"
              >
                Edit Candidate
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Edit Candidate Modal */}
      {editDialogOpen && editingCandidate && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#1A1A1D] border border-gray-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-purple-600/20 to-purple-800/20 border-b border-purple-500/30 text-white p-6">
              <h2 className="text-2xl font-bold">Edit Candidate</h2>
              <p className="text-gray-300 mt-1">Update candidate information and details</p>
            </div>

            {/* Form */}
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Full Name</label>
                  <input
                    type="text"
                    value={editingCandidate.name || ''}
                    onChange={(e) => handleEditChange('name', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-700 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-[#111113] text-white placeholder-gray-400 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Email Address</label>
                  <input
                    type="email"
                    value={editingCandidate.email || ''}
                    onChange={(e) => handleEditChange('email', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-700 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-[#111113] text-white placeholder-gray-400 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Phone Number</label>
                  <input
                    type="text"
                    value={editingCandidate.phone || ''}
                    onChange={(e) => handleEditChange('phone', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-700 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-[#111113] text-white placeholder-gray-400 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Location</label>
                  <input
                    type="text"
                    value={editingCandidate.location || ''}
                    onChange={(e) => handleEditChange('location', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-700 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-[#111113] text-white placeholder-gray-400 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Experience (years)</label>
                  <input
                    type="number"
                    value={editingCandidate.experience || 0}
                    onChange={(e) => handleEditChange('experience', parseInt(e.target.value) || 0)}
                    className="w-full px-4 py-3 border border-gray-700 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-[#111113] text-white placeholder-gray-400 transition-all"
                    min="0"
                    max="50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Status</label>
                  <select
                    value={editingCandidate.status || 'new'}
                    onChange={(e) => handleEditChange('status', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-700 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-[#111113] text-white transition-all"
                  >
                    <option value="new" className="bg-[#111113]">New</option>
                    <option value="reviewed" className="bg-[#111113]">Reviewed</option>
                    <option value="shortlisted" className="bg-[#111113]">Shortlisted</option>
                    <option value="interviewed" className="bg-[#111113]">Interviewed</option>
                    <option value="rejected" className="bg-[#111113]">Rejected</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Skills (comma separated)</label>
                <input
                  type="text"
                  value={(editingCandidate.skills || []).join(', ')}
                  onChange={(e) => handleEditChange('skills', e.target.value.split(',').map(s => s.trim()).filter(s => s))}
                  placeholder="JavaScript, React, Node.js, Python"
                  className="w-full px-4 py-3 border border-gray-700 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-[#111113] text-white placeholder-gray-400 transition-all"
                />
                <p className="text-sm text-gray-400 mt-1">Separate skills with commas</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Education (comma separated)</label>
                <textarea
                  value={(editingCandidate.education || []).join(', ')}
                  onChange={(e) => handleEditChange('education', e.target.value.split(',').map(e => e.trim()).filter(e => e))}
                  placeholder="Bachelor of Science in Computer Science, Master of Business Administration"
                  rows={2}
                  className="w-full px-4 py-3 border border-gray-700 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-[#111113] text-white placeholder-gray-400 transition-all resize-none"
                />
                <p className="text-sm text-gray-400 mt-1">Separate education entries with commas</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Professional Summary</label>
                <textarea
                  value={editingCandidate.summary || ''}
                  onChange={(e) => handleEditChange('summary', e.target.value)}
                  placeholder="Describe the candidate's professional background, achievements, and career objectives..."
                  rows={4}
                  className="w-full px-4 py-3 border border-gray-700 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-[#111113] text-white placeholder-gray-400 transition-all resize-none"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="border-t border-gray-800 p-6 flex justify-end space-x-3">
              <button
                onClick={() => setEditDialogOpen(false)}
                disabled={loading}
                className="px-6 py-2 border border-gray-700 rounded-xl text-gray-300 hover:bg-gray-800 transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={saveEdit}
                disabled={loading}
                className="px-6 py-2 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-xl hover:shadow-lg transition-all disabled:opacity-50 flex items-center space-x-2 border border-purple-500/30"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteDialogOpen && selectedCandidate && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#1A1A1D] border border-gray-800 rounded-2xl max-w-md w-full p-6 text-center"
          >
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-500/30">
              <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Delete Candidate</h3>
            <p className="text-gray-400 mb-4">
              Are you sure you want to delete <strong className="text-white">{selectedCandidate.name || 'this candidate'}</strong>?
            </p>
            <p className="text-sm text-gray-500 mb-6">
              This action cannot be undone and all candidate data will be permanently removed.
            </p>
            <div className="flex space-x-3 justify-center">
              <button
                onClick={() => setDeleteDialogOpen(false)}
                disabled={loading}
                className="px-6 py-2 border border-gray-700 rounded-xl text-gray-300 hover:bg-gray-800 transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={loading}
                className="px-6 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-all disabled:opacity-50 flex items-center space-x-2 border border-red-500/30"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    <span>Delete</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}