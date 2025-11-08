// components/HRProfile.tsx
'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';
import { FiUser, FiBriefcase, FiMapPin, FiGlobe, FiUsers, FiSave, FiEdit, FiX } from 'react-icons/fi';

interface HRProfileData {
  fullName: string;
  designation: string;
  companyName: string;
  companyLogo: string;
  companySize: string;
  industries: string[];
  location: string;
  website: string;
  description: string;
  userId: string;
  createdAt?: any;
  updatedAt?: any;
}

interface HRProfileProps {
  hrData?: HRProfileData | null;
  onProfileUpdate?: () => void;
}

const industryOptions = [
  'Technology',
  'Finance',
  'Healthcare',
  'Education',
  'E-commerce',
  'Manufacturing',
  'Retail',
  'Real Estate',
  'Entertainment',
  'Transportation',
  'Energy',
  'Agriculture',
  'Telecommunications',
  'Hospitality',
  'Consulting'
];

const companySizeOptions = [
  'startup',
  'small',
  'medium',
  'large',
  'enterprise'
];

export default function HRProfile({ hrData: propHrData, onProfileUpdate }: HRProfileProps) {
  const [hrData, setHrData] = useState<HRProfileData>({
    fullName: '',
    designation: '',
    companyName: '',
    companyLogo: '',
    companySize: 'small',
    industries: [],
    location: '',
    website: '',
    description: '',
    userId: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [newIndustry, setNewIndustry] = useState('');
  
  const { user } = useAuthStore();

  useEffect(() => {
    if (propHrData) {
      setHrData(propHrData);
      setLoading(false);
    } else {
      fetchHRData();
    }
  }, [propHrData]);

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
        setHrData(hrDoc.data() as HRProfileData);
      } else {
        // Create initial profile if doesn't exist
        const initialData: HRProfileData = {
          fullName: user.displayName || '',
          designation: '',
          companyName: '',
          companyLogo: '',
          companySize: 'small',
          industries: [],
          location: '',
          website: '',
          description: '',
          userId: user.uid,
          createdAt: new Date(),
          updatedAt: new Date()
        };
        setHrData(initialData);
        setIsEditing(true); // Auto-open edit mode for new profiles
      }
    } catch (error) {
      console.error('Error fetching HR data:', error);
      toast.error('Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    try {
      setSaving(true);
      if (!user?.uid) {
        toast.error('User not authenticated');
        return;
      }

      const hrDocRef = doc(db, 'hr', user.uid);
      const profileData = {
        ...hrData,
        updatedAt: new Date(),
        userId: user.uid
      };

      if (!hrData.createdAt) {
        profileData.createdAt = new Date();
      }

      await setDoc(hrDocRef, profileData, { merge: true });
      
      toast.success('Profile updated successfully!');
      setIsEditing(false);
      onProfileUpdate?.();
    } catch (error) {
      console.error('Error saving HR profile:', error);
      toast.error('Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: keyof HRProfileData, value: any) => {
    setHrData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const addIndustry = () => {
    if (newIndustry.trim() && !hrData.industries.includes(newIndustry.trim())) {
      setHrData(prev => ({
        ...prev,
        industries: [...prev.industries, newIndustry.trim()]
      }));
      setNewIndustry('');
    }
  };

  const removeIndustry = (industry: string) => {
    setHrData(prev => ({
      ...prev,
      industries: prev.industries.filter(i => i !== industry)
    }));
  };

  const handleIndustryKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addIndustry();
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
              <FiUser className="text-5xl" />
            </motion.div>
            <p className="text-gray-400 mt-4 text-lg">Loading profile...</p>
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
            <h2 className="text-3xl font-bold text-white mb-2">Profile Settings</h2>
            <p className="text-gray-400">Manage your HR profile and company information</p>
          </div>
          <div className="flex items-center space-x-4 mt-4 lg:mt-0">
            {!isEditing ? (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsEditing(true)}
                className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl transition-all duration-300 flex items-center font-medium"
              >
                <FiEdit className="mr-2" />
                Edit Profile
              </motion.button>
            ) : (
              <div className="flex space-x-3">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setIsEditing(false)}
                  className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-3 rounded-xl transition-all duration-300 flex items-center font-medium"
                >
                  <FiX className="mr-2" />
                  Cancel
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleSaveProfile}
                  disabled={saving}
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-xl transition-all duration-300 flex items-center font-medium disabled:opacity-50"
                >
                  <FiSave className="mr-2" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </motion.button>
              </div>
            )}
          </div>
        </div>

        {/* Profile Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Personal Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Personal Information Card */}
            <div className="bg-gray-900/50 rounded-2xl p-6 border border-gray-700/50">
              <h3 className="text-xl font-bold text-white mb-6 flex items-center">
                <FiUser className="mr-3 text-purple-400" />
                Personal Information
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-gray-400 text-sm font-medium mb-2">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={hrData.fullName}
                    onChange={(e) => handleInputChange('fullName', e.target.value)}
                    disabled={!isEditing}
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
                    placeholder="Enter your full name"
                  />
                </div>

                <div>
                  <label className="block text-gray-400 text-sm font-medium mb-2">
                    Designation *
                  </label>
                  <input
                    type="text"
                    value={hrData.designation}
                    onChange={(e) => handleInputChange('designation', e.target.value)}
                    disabled={!isEditing}
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
                    placeholder="e.g., HR Manager"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-gray-400 text-sm font-medium mb-2">
                    About You
                  </label>
                  <textarea
                    value={hrData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    disabled={!isEditing}
                    rows={4}
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 resize-none"
                    placeholder="Tell us about your role and experience..."
                  />
                </div>
              </div>
            </div>

            {/* Company Information Card */}
            <div className="bg-gray-900/50 rounded-2xl p-6 border border-gray-700/50">
              <h3 className="text-xl font-bold text-white mb-6 flex items-center">
                <FiBriefcase className="mr-3 text-blue-400" />
                Company Information
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-gray-400 text-sm font-medium mb-2">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    value={hrData.companyName}
                    onChange={(e) => handleInputChange('companyName', e.target.value)}
                    disabled={!isEditing}
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
                    placeholder="Enter company name"
                  />
                </div>

                <div>
                  <label className="block text-gray-400 text-sm font-medium mb-2">
                    Company Size *
                  </label>
                  <select
                    value={hrData.companySize}
                    onChange={(e) => handleInputChange('companySize', e.target.value)}
                    disabled={!isEditing}
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
                  >
                    {companySizeOptions.map(size => (
                      <option key={size} value={size}>
                        {size.charAt(0).toUpperCase() + size.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-400 text-sm font-medium mb-2">
                    <FiMapPin className="inline mr-2 text-green-400" />
                    Location
                  </label>
                  <input
                    type="text"
                    value={hrData.location}
                    onChange={(e) => handleInputChange('location', e.target.value)}
                    disabled={!isEditing}
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
                    placeholder="City, Country"
                  />
                </div>

                <div>
                  <label className="block text-gray-400 text-sm font-medium mb-2">
                    <FiGlobe className="inline mr-2 text-amber-400" />
                    Website
                  </label>
                  <input
                    type="url"
                    value={hrData.website}
                    onChange={(e) => handleInputChange('website', e.target.value)}
                    disabled={!isEditing}
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
                    placeholder="https://example.com"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-gray-400 text-sm font-medium mb-2">
                    Company Logo URL
                  </label>
                  <input
                    type="url"
                    value={hrData.companyLogo}
                    onChange={(e) => handleInputChange('companyLogo', e.target.value)}
                    disabled={!isEditing}
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
                    placeholder="https://example.com/logo.png"
                  />
                </div>
              </div>
            </div>

            {/* Industries Card */}
            <div className="bg-gray-900/50 rounded-2xl p-6 border border-gray-700/50">
              <h3 className="text-xl font-bold text-white mb-6 flex items-center">
                <FiUsers className="mr-3 text-green-400" />
                Industries
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-gray-400 text-sm font-medium mb-2">
                    Add Industries
                  </label>
                  <div className="flex space-x-3">
                    <input
                      type="text"
                      value={newIndustry}
                      onChange={(e) => setNewIndustry(e.target.value)}
                      onKeyPress={handleIndustryKeyPress}
                      disabled={!isEditing}
                      className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
                      placeholder="Type industry and press Enter"
                      list="industryOptions"
                    />
                    <datalist id="industryOptions">
                      {industryOptions.map(industry => (
                        <option key={industry} value={industry} />
                      ))}
                    </datalist>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={addIndustry}
                      disabled={!isEditing || !newIndustry.trim()}
                      className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                    >
                      Add
                    </motion.button>
                  </div>
                </div>

                {/* Selected Industries */}
                <div>
                  <label className="block text-gray-400 text-sm font-medium mb-2">
                    Selected Industries ({hrData.industries.length})
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {hrData.industries.map((industry, index) => (
                      <motion.span
                        key={industry}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="bg-purple-500/20 text-purple-400 px-3 py-2 rounded-lg border border-purple-500/30 flex items-center space-x-2"
                      >
                        <span>{industry}</span>
                        {isEditing && (
                          <button
                            onClick={() => removeIndustry(industry)}
                            className="text-purple-300 hover:text-white transition-colors duration-200"
                          >
                            <FiX size={14} />
                          </button>
                        )}
                      </motion.span>
                    ))}
                    {hrData.industries.length === 0 && (
                      <span className="text-gray-500 text-sm">No industries selected</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Profile Preview */}
          <div className="space-y-6">
            {/* Profile Preview Card */}
            <div className="bg-gradient-to-br from-purple-900/30 to-blue-900/20 rounded-2xl p-6 border border-purple-500/30">
              <h3 className="text-xl font-bold text-white mb-6 text-center">
                Profile Preview
              </h3>
              
              <div className="text-center">
                <div className="w-24 h-24 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4 border-2 border-purple-400 shadow-lg">
                  {hrData.companyLogo ? (
                    <img 
                      src={hrData.companyLogo} 
                      alt="Company Logo" 
                      className="w-20 h-20 rounded-full object-cover"
                    />
                  ) : (
                    <FiBriefcase className="text-2xl text-white" />
                  )}
                </div>
                
                <h4 className="text-white font-bold text-lg mb-2">
                  {hrData.fullName || 'Your Name'}
                </h4>
                <p className="text-purple-300 mb-3">
                  {hrData.designation || 'Your Designation'}
                </p>
                <p className="text-gray-300 font-medium mb-4">
                  {hrData.companyName || 'Company Name'}
                </p>

                <div className="space-y-3 text-sm text-gray-400">
                  {hrData.location && (
                    <div className="flex items-center justify-center space-x-2">
                      <FiMapPin className="text-green-400" />
                      <span>{hrData.location}</span>
                    </div>
                  )}
                  
                  {hrData.website && (
                    <div className="flex items-center justify-center space-x-2">
                      <FiGlobe className="text-amber-400" />
                      <span className="truncate">{hrData.website}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-center space-x-2">
                    <FiUsers className="text-blue-400" />
                    <span className="capitalize">{hrData.companySize}</span>
                  </div>
                </div>

                {hrData.industries.length > 0 && (
                  <div className="mt-4">
                    <p className="text-gray-400 text-sm font-medium mb-2">Industries</p>
                    <div className="flex flex-wrap gap-1 justify-center">
                      {hrData.industries.slice(0, 3).map(industry => (
                        <span
                          key={industry}
                          className="bg-purple-500/20 text-purple-400 px-2 py-1 rounded text-xs border border-purple-500/30"
                        >
                          {industry}
                        </span>
                      ))}
                      {hrData.industries.length > 3 && (
                        <span className="bg-gray-600 text-gray-300 px-2 py-1 rounded text-xs">
                          +{hrData.industries.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Stats Card */}
            <div className="bg-gray-900/50 rounded-2xl p-6 border border-gray-700/50">
              <h3 className="text-lg font-bold text-white mb-4">Profile Completion</h3>
              
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm text-gray-400 mb-1">
                    <span>Basic Information</span>
                    <span>{
                      [hrData.fullName, hrData.designation, hrData.companyName].filter(Boolean).length / 3 * 100
                    }%</span>
                  </div>
                  <div className="w-full bg-gray-700 rounded-full h-2">
                    <div 
                      className="bg-green-500 h-2 rounded-full transition-all duration-500"
                      style={{ 
                        width: `${[hrData.fullName, hrData.designation, hrData.companyName].filter(Boolean).length / 3 * 100}%` 
                      }}
                    ></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-sm text-gray-400 mb-1">
                    <span>Company Details</span>
                    <span>{
                      [hrData.location, hrData.website, hrData.industries.length > 0].filter(Boolean).length / 3 * 100
                    }%</span>
                  </div>
                  <div className="w-full bg-gray-700 rounded-full h-2">
                    <div 
                      className="bg-blue-500 h-2 rounded-full transition-all duration-500"
                      style={{ 
                        width: `${[hrData.location, hrData.website, hrData.industries.length > 0].filter(Boolean).length / 3 * 100}%` 
                      }}
                    ></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-sm text-gray-400 mb-1">
                    <span>Additional Info</span>
                    <span>{hrData.description ? '100%' : '0%'}</span>
                  </div>
                  <div className="w-full bg-gray-700 rounded-full h-2">
                    <div 
                      className="bg-purple-500 h-2 rounded-full transition-all duration-500"
                      style={{ width: hrData.description ? '100%' : '0%' }}
                    ></div>
                  </div>
                </div>
              </div>

              <div className="mt-6 p-4 bg-purple-500/10 rounded-xl border border-purple-500/20">
                <p className="text-purple-300 text-sm text-center">
                  Complete your profile to unlock all features and improve candidate matching.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}