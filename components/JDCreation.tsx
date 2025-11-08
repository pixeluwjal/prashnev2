// components/JDCreation.js
'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/authStore';
import { collection, addDoc, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import toast from 'react-hot-toast';

const defaultSkills = [
  'JavaScript', 'React', 'Node.js', 'Python', 'Java', 'AWS', 'Docker', 'Kubernetes',
  'SQL', 'MongoDB', 'TypeScript', 'GraphQL', 'Redis', 'Git', 'CI/CD', 'Agile'
];

const AISuggestions = [
  "Create a senior full-stack developer role with React and Node.js",
  "Generate a product manager JD for fintech startup",
  "Make a data scientist position with Python and ML experience",
  "Create a DevOps engineer role with AWS and Kubernetes"
];

export default function JDCreation({ jds, onJDCreate }) {
  const [open, setOpen] = useState(false);
  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const [editingJD, setEditingJD] = useState(null);
  const [activeStep, setActiveStep] = useState(0);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    department: '',
    location: '',
    salary: '',
    description: '',
    requirements: '',
    skills: [],
    experience: '',
    education: '',
  });
  const [customSkill, setCustomSkill] = useState('');
  const { user } = useAuthStore();

  const steps = ['Basic Info', 'Details', 'Skills & Requirements'];

  const handleOpen = (jd = null) => {
    if (jd) {
      setEditingJD(jd);
      setFormData({
        title: jd.title || '',
        department: jd.department || '',
        location: jd.location || '',
        salary: jd.salary || '',
        description: jd.description || '',
        requirements: jd.requirements || '',
        skills: jd.skills || [],
        experience: jd.experience || '',
        education: jd.education || '',
      });
    } else {
      setEditingJD(null);
      setFormData({
        title: '',
        department: '',
        location: '',
        salary: '',
        description: '',
        requirements: '',
        skills: [],
        experience: '',
        education: '',
      });
    }
    setActiveStep(0);
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setEditingJD(null);
    setActiveStep(0);
    setFormData({
      title: '',
      department: '',
      location: '',
      salary: '',
      description: '',
      requirements: '',
      skills: [],
      experience: '',
      education: '',
    });
  };

  const handleNext = () => {
    setActiveStep((prev) => prev + 1);
  };

  const handleBack = () => {
    setActiveStep((prev) => prev - 1);
  };

  const handleAddSkill = (skill) => {
    if (!formData.skills.includes(skill) && formData.skills.length < 10) {
      setFormData(prev => ({
        ...prev,
        skills: [...prev.skills, skill]
      }));
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setFormData(prev => ({
      ...prev,
      skills: prev.skills.filter(skill => skill !== skillToRemove)
    }));
  };

  const handleAddCustomSkill = () => {
    if (customSkill.trim() && !formData.skills.includes(customSkill.trim())) {
      setFormData(prev => ({
        ...prev,
        skills: [...prev.skills, customSkill.trim()]
      }));
      setCustomSkill('');
    }
  };

  const generateJDWithAI = async (prompt) => {
    if (!prompt.trim()) {
      toast.error('Please enter a prompt');
      return;
    }

    setIsGenerating(true);
    setAiError('');

    try {
      const response = await fetch('/api/generate-jd', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate JD');
      }

      if (data.success && data.data) {
        const jdData = data.data;
        setFormData(prev => ({
          ...prev,
          title: jdData.title || prev.title,
          department: jdData.department || prev.department,
          location: jdData.location || prev.location,
          salary: jdData.salary || prev.salary,
          experience: jdData.experience || prev.experience,
          education: jdData.education || prev.education,
          description: jdData.description || prev.description,
          requirements: jdData.requirements || prev.requirements,
          skills: [...new Set([...prev.skills, ...(jdData.skills || [])])].slice(0, 10)
        }));
        
        toast.success('JD generated successfully!');
        setAiDialogOpen(false);
        setAiPrompt('');
        setOpen(true);
      } else {
        throw new Error('Invalid response from AI');
      }
    } catch (error) {
      console.error('Error generating JD:', error);
      setAiError(error.message);
      toast.error('Failed to generate JD. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.description) {
      toast.error('Please fill in title and description');
      return;
    }

    try {
      const jdData = {
        ...formData,
        hrId: user.uid,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      if (editingJD) {
        await updateDoc(doc(db, 'jds', editingJD.id), jdData);
        toast.success('Job description updated successfully!');
      } else {
        await addDoc(collection(db, 'jds'), jdData);
        toast.success('Job description created successfully!');
      }

      handleClose();
      onJDCreate?.();
    } catch (error) {
      console.error('Error saving JD:', error);
      toast.error('Failed to save job description');
    }
  };

  const handleDelete = async (jd) => {
    if (confirm('Are you sure you want to delete this job description?')) {
      try {
        await deleteDoc(doc(db, 'jds', jd.id));
        toast.success('Job description deleted successfully!');
        onJDCreate?.();
      } catch (error) {
        console.error('Error deleting JD:', error);
        toast.error('Failed to delete job description');
      }
    }
  };

  const renderStepContent = (step) => {
    switch (step) {
      case 0:
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Job Title *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-4 py-3 bg-[#111113] border border-gray-700 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                  placeholder="e.g., Senior Frontend Developer"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Department</label>
                <input
                  type="text"
                  value={formData.department}
                  onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value }))}
                  className="w-full px-4 py-3 bg-[#111113] border border-gray-700 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                  placeholder="e.g., Engineering"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Location</label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                  className="w-full px-4 py-3 bg-[#111113] border border-gray-700 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                  placeholder="e.g., Remote, San Francisco, etc."
                />
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Salary Range</label>
                <input
                  type="text"
                  value={formData.salary}
                  onChange={(e) => setFormData(prev => ({ ...prev, salary: e.target.value }))}
                  className="w-full px-4 py-3 bg-[#111113] border border-gray-700 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                  placeholder="e.g., $100,000 - $150,000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Experience Required</label>
                <input
                  type="text"
                  value={formData.experience}
                  onChange={(e) => setFormData(prev => ({ ...prev, experience: e.target.value }))}
                  className="w-full px-4 py-3 bg-[#111113] border border-gray-700 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                  placeholder="e.g., 3-5 years"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Education Required</label>
                <input
                  type="text"
                  value={formData.education}
                  onChange={(e) => setFormData(prev => ({ ...prev, education: e.target.value }))}
                  className="w-full px-4 py-3 bg-[#111113] border border-gray-700 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                  placeholder="e.g., Bachelor's Degree"
                />
              </div>
            </div>
          </div>
        );
      case 1:
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Job Description *</label>
              <textarea
                rows={4}
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                className="w-full px-4 py-3 bg-[#111113] border border-gray-700 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all resize-none"
                placeholder="Describe the role, responsibilities, and what makes this position exciting..."
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Requirements & Qualifications</label>
              <textarea
                rows={3}
                value={formData.requirements}
                onChange={(e) => setFormData(prev => ({ ...prev, requirements: e.target.value }))}
                className="w-full px-4 py-3 bg-[#111113] border border-gray-700 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all resize-none"
                placeholder="List the key qualifications, certifications, and requirements..."
              />
            </div>
          </div>
        );
      case 2:
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-white mb-4">Required Skills</h3>
              
              <div className="flex flex-wrap gap-2 mb-6 min-h-10">
                {formData.skills.map((skill, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-3 py-2 rounded-full bg-purple-500/20 border border-purple-500/30 text-purple-300 text-sm"
                  >
                    {skill}
                    <button
                      onClick={() => handleRemoveSkill(skill)}
                      className="ml-2 hover:text-white transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </span>
                ))}
                {formData.skills.length === 0 && (
                  <span className="text-gray-400 text-sm">No skills added yet</span>
                )}
              </div>
              
              <div className="mb-6">
                <p className="text-gray-400 text-sm mb-3">Quick Add Skills:</p>
                <div className="flex flex-wrap gap-2">
                  {defaultSkills.map((skill) => (
                    <button
                      key={skill}
                      onClick={() => handleAddSkill(skill)}
                      className={`px-3 py-2 rounded-full border text-sm transition-all ${
                        formData.skills.includes(skill)
                          ? 'bg-purple-500/20 border-purple-500/50 text-purple-300'
                          : 'bg-gray-800/50 border-gray-600 text-gray-300 hover:border-purple-500/50'
                      }`}
                    >
                      {skill}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  placeholder="Add custom skill"
                  value={customSkill}
                  onChange={(e) => setCustomSkill(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddCustomSkill()}
                  className="flex-1 px-4 py-2 bg-[#111113] border border-gray-700 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                />
                <button
                  onClick={handleAddCustomSkill}
                  disabled={!customSkill.trim()}
                  className="px-4 py-2 border border-purple-500/30 text-purple-300 rounded-xl hover:bg-purple-500/10 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  Add
                </button>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#111113] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8">
          <div className="mb-6 lg:mb-0">
            <h1 className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent mb-2">
              Job Descriptions
            </h1>
            <p className="text-gray-400 text-lg">
              Create and manage your job descriptions
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-4">
            <button
              onClick={() => {
                setAiDialogOpen(true);
                setAiError('');
                setAiPrompt('');
              }}
              className="flex items-center gap-2 px-6 py-3 border border-purple-500/30 text-purple-300 rounded-2xl hover:bg-purple-500/10 transition-all"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              AI Generate
            </button>
            <button
              onClick={() => handleOpen()}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-2xl hover:shadow-2xl hover:shadow-purple-500/25 hover:scale-105 transform transition-all border border-purple-500/30"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Create JD
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* JD List */}
          <div className="lg:col-span-3">
            {jds.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <div className="bg-[#1A1A1D] border-2 border-dashed border-gray-800 rounded-2xl p-12 text-center">
                  <div className="w-20 h-20 bg-purple-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
                    <svg className="w-10 h-10 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <h2 className="text-2xl font-semibold text-gray-300 mb-3">
                    No Job Descriptions Yet
                  </h2>
                  <p className="text-gray-400 mb-8 max-w-md mx-auto">
                    Create your first job description to start matching with qualified candidates
                  </p>
                  <div className="flex flex-col sm:flex-row gap-4 justify-center">
                    <button
                      onClick={() => handleOpen()}
                      className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-2xl hover:shadow-2xl hover:shadow-purple-500/25 transition-all"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      Create Manually
                    </button>
                    <button
                      onClick={() => setAiDialogOpen(true)}
                      className="flex items-center gap-2 px-6 py-3 border border-purple-500/30 text-purple-300 rounded-2xl hover:bg-purple-500/10 transition-all"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      Generate with AI
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="grid gap-6">
                <AnimatePresence>
                  {jds.map((jd, index) => (
                    <motion.div
                      key={jd.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, delay: index * 0.1 }}
                    >
                      <div className="bg-[#1A1A1D] border border-gray-800 rounded-2xl p-6 hover:border-purple-500/30 transition-all duration-300 hover:shadow-2xl hover:shadow-purple-500/10">
                        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 mb-4">
                          <div className="flex-1">
                            <h3 className="text-xl font-bold text-white mb-3">
                              {jd.title}
                            </h3>
                            <div className="flex flex-wrap gap-2 mb-4">
                              <span className="inline-flex items-center gap-1 px-3 py-1 bg-purple-500/10 border border-purple-500/30 text-purple-300 rounded-full text-sm">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                                {jd.department}
                              </span>
                              <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-500/10 border border-blue-500/30 text-blue-300 rounded-full text-sm">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                {jd.location}
                              </span>
                              <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-500/10 border border-green-500/30 text-green-300 rounded-full text-sm">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                                </svg>
                                {jd.salary}
                              </span>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleOpen(jd)}
                              className="p-2 bg-purple-500/10 hover:bg-purple-500/20 rounded-xl transition-colors"
                              title="Edit"
                            >
                              <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => handleDelete(jd)}
                              className="p-2 bg-red-500/10 hover:bg-red-500/20 rounded-xl transition-colors"
                              title="Delete"
                            >
                              <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </div>

                        <p className="text-gray-300 mb-4 leading-relaxed">
                          {jd.description}
                        </p>

                        <div className="mb-4">
                          <h4 className="text-sm font-semibold text-white mb-2">Required Skills:</h4>
                          <div className="flex flex-wrap gap-2">
                            {jd.skills?.slice(0, 6).map((skill, index) => (
                              <span
                                key={index}
                                className="inline-flex items-center px-3 py-1 rounded-full text-xs border border-purple-500/30 text-purple-300 bg-purple-500/10"
                              >
                                {skill}
                              </span>
                            ))}
                            {jd.skills?.length > 6 && (
                              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs border border-gray-600 text-gray-400 bg-gray-800/50">
                                +{jd.skills.length - 6} more
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="border-t border-gray-800 pt-4">
                          <div className="flex flex-wrap gap-6 text-sm">
                            <div className="flex items-center gap-2 text-gray-400">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              <span><strong>Experience:</strong> {jd.experience}</span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-400">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" />
                              </svg>
                              <span><strong>Education:</strong> {jd.education}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Stats Sidebar */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="space-y-6"
            >
              {/* Stats Card */}
              <div className="bg-gradient-to-br from-purple-600/20 to-purple-800/20 border border-purple-500/30 rounded-2xl p-6 backdrop-blur-sm">
                <h2 className="text-xl font-bold text-white mb-6">JD Statistics</h2>
                
                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center">
                      <svg className="w-6 h-6 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-gray-300 text-sm">Total JDs</p>
                      <p className="text-2xl font-bold text-white">{jds.length}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
                      <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-gray-300 text-sm">Active Matches</p>
                      <p className="text-2xl font-bold text-white">
                        {jds.filter(jd => jd.matchedCandidates && jd.matchedCandidates.length > 0).length}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                      <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-gray-300 text-sm">Avg. Skills per JD</p>
                      <p className="text-2xl font-bold text-white">
                        {jds.length > 0 ? (jds.reduce((acc, jd) => acc + (jd.skills?.length || 0), 0) / jds.length).toFixed(1) : 0}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Pro Tips Card */}
              <div className="bg-[#1A1A1D] border border-gray-800 rounded-2xl p-6">
                <h3 className="text-lg font-bold text-white mb-4">Pro Tips</h3>
                <div className="space-y-3">
                  {[
                    "Use specific skills for better candidate matching",
                    "Include clear experience and education requirements",
                    "Add competitive salary ranges to attract top talent",
                    "Use AI generation for quick JD creation"
                  ].map((tip, index) => (
                    <div key={index} className="flex items-start gap-3">
                      <div className="w-5 h-5 bg-green-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <svg className="w-3 h-3 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <p className="text-gray-400 text-sm leading-relaxed">{tip}</p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Create/Edit JD Dialog */}
      {open && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#1A1A1D] border border-gray-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-purple-600/20 to-purple-800/20 border-b border-purple-500/30 text-white p-6">
              <h2 className="text-2xl font-bold">
                {editingJD ? 'Edit Job Description' : 'Create Job Description'}
              </h2>
              <p className="text-gray-300 mt-1">
                {editingJD ? 'Update your job description details' : 'Fill in the details to create a new job description'}
              </p>
            </div>

            {/* Stepper */}
            <div className="border-b border-gray-800 p-6">
              <div className="flex items-center justify-between max-w-2xl mx-auto">
                {steps.map((step, index) => (
                  <div key={step} className="flex items-center">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold border-2 transition-all ${
                      index === activeStep
                        ? 'bg-purple-500 border-purple-500 text-white'
                        : index < activeStep
                        ? 'bg-green-500 border-green-500 text-white'
                        : 'bg-gray-800 border-gray-600 text-gray-400'
                    }`}>
                      {index < activeStep ? (
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      ) : (
                        index + 1
                      )}
                    </div>
                    <span className={`ml-2 text-sm font-medium ${
                      index === activeStep ? 'text-purple-400' : 
                      index < activeStep ? 'text-green-400' : 'text-gray-400'
                    }`}>
                      {step}
                    </span>
                    {index < steps.length - 1 && (
                      <div className={`w-12 h-0.5 mx-4 ${
                        index < activeStep ? 'bg-green-500' : 'bg-gray-600'
                      }`} />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Content */}
            <div className="p-6 max-h-96 overflow-y-auto">
              {renderStepContent(activeStep)}
            </div>

            {/* Footer */}
            <div className="border-t border-gray-800 p-6">
              <div className="flex justify-between items-center">
                <button
                  onClick={handleBack}
                  disabled={activeStep === 0}
                  className="px-6 py-2 border border-gray-600 text-gray-300 rounded-xl hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  Back
                </button>
                
                <div className="flex gap-3">
                  <button
                    onClick={handleClose}
                    className="px-6 py-2 border border-gray-600 text-gray-300 rounded-xl hover:bg-gray-800 transition-all"
                  >
                    Cancel
                  </button>
                  
                  {activeStep === steps.length - 1 ? (
                    <button
                      onClick={handleSubmit}
                      disabled={!formData.title || !formData.description}
                      className="px-6 py-2 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-xl hover:shadow-2xl hover:shadow-purple-500/25 disabled:opacity-50 disabled:cursor-not-allowed transition-all border border-purple-500/30"
                    >
                      {editingJD ? 'Update JD' : 'Create JD'}
                    </button>
                  ) : (
                    <button
                      onClick={handleNext}
                      className="px-6 py-2 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-xl hover:shadow-2xl hover:shadow-purple-500/25 transition-all border border-purple-500/30"
                    >
                      Next
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* AI Generation Dialog */}
      {aiDialogOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#1A1A1D] border border-gray-800 rounded-2xl max-w-2xl w-full"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-purple-600/20 to-purple-800/20 border-b border-purple-500/30 text-white p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-2xl font-bold">AI JD Generator</h2>
                  <p className="text-gray-300 mt-1">Let AI create a professional job description for you</p>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="p-6">
              <p className="text-gray-300 mb-4">
                Describe the role you want to create:
              </p>

              <textarea
                rows={3}
                placeholder="e.g., Create a senior full-stack developer role with React, Node.js, and AWS experience for a fast-growing startup..."
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                disabled={isGenerating}
                className="w-full px-4 py-3 bg-[#111113] border border-gray-700 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all resize-none mb-4"
              />

              {aiError && (
                <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl mb-4">
                  <p className="text-red-400 text-sm">{aiError}</p>
                </div>
              )}

              <p className="text-gray-400 text-sm mb-3">Try these examples:</p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                {AISuggestions.map((suggestion, index) => (
                  <div
                    key={index}
                    onClick={() => !isGenerating && setAiPrompt(suggestion)}
                    className={`p-3 border rounded-xl cursor-pointer transition-all ${
                      isGenerating 
                        ? 'border-gray-700 bg-gray-800/50' 
                        : 'border-gray-600 bg-gray-800/30 hover:border-purple-500/50 hover:bg-purple-500/10'
                    }`}
                  >
                    <p className="text-gray-400 text-sm">{suggestion}</p>
                  </div>
                ))}
              </div>

              {isGenerating && (
                <div className="flex items-center gap-3 justify-center py-4">
                  <div className="w-5 h-5 border-2 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-gray-400 text-sm">AI is generating your job description...</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t border-gray-800 p-6">
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setAiDialogOpen(false)}
                  disabled={isGenerating}
                  className="px-6 py-2 border border-gray-600 text-gray-300 rounded-xl hover:bg-gray-800 disabled:opacity-50 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={() => generateJDWithAI(aiPrompt)}
                  disabled={!aiPrompt.trim() || isGenerating}
                  className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-xl hover:shadow-2xl hover:shadow-purple-500/25 disabled:opacity-50 disabled:cursor-not-allowed transition-all border border-purple-500/30"
                >
                  {isGenerating ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Generating...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      Generate JD
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Floating AI Button */}
      <button
        onClick={() => {
          setAiDialogOpen(true);
          setAiError('');
          setAiPrompt('');
        }}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-2xl flex items-center justify-center hover:shadow-2xl hover:shadow-purple-500/25 hover:scale-110 transform transition-all border border-purple-500/30"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      </button>
    </div>
  );
}