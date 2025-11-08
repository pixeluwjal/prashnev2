// app/onboarding/hr/page.js
'use client';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { 
  FaBuilding, 
  FaUser, 
  FaBriefcase, 
  FaGlobe, 
  FaMapMarkerAlt,
  FaUsers,
  FaIndustry,
  FaFileAlt,
  FaCheck,
  FaUpload,
  FaTimes,
  FaRocket
} from 'react-icons/fa';

const companySizes = [
  { value: 'startup', label: 'Startup (1-50)', color: 'from-purple-500 to-purple-600' },
  { value: 'small', label: 'Small (51-200)', color: 'from-purple-600 to-purple-700' },
  { value: 'medium', label: 'Medium (201-1000)', color: 'from-purple-700 to-purple-800' },
  { value: 'large', label: 'Large (1000+)', color: 'from-purple-800 to-purple-900' },
  { value: 'enterprise', label: 'Enterprise', color: 'from-purple-900 to-purple-950' }
];

const industries = [
  'Technology', 'Healthcare', 'Finance', 'Education', 'E-commerce',
  'Manufacturing', 'Consulting', 'Media & Entertainment', 'Real Estate',
  'Hospitality', 'Transportation', 'Energy', 'Retail', 'Other'
];

export default function HROnboarding() {
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isMounted, setIsMounted] = useState(false);
  const [selectedCompanySize, setSelectedCompanySize] = useState('');
  const [selectedIndustries, setSelectedIndustries] = useState([]);
  const fileInputRef = useRef(null);
  
  const [formData, setFormData] = useState({
    fullName: '',
    companyName: '',
    companyLogo: '',
    designation: '',
    description: '',
    companySize: '',
    industries: [],
    website: '',
    location: '',
  });

  const { user, completeOnboarding } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setFormData(prev => ({ 
      ...prev, 
      [field]: value 
    }));
  };

  const handleIndustrySelect = (industry) => {
    setSelectedIndustries(prev => {
      const newIndustries = prev.includes(industry) 
        ? prev.filter(i => i !== industry)
        : [...prev, industry];
      
      setFormData(prevData => ({ 
        ...prevData, 
        industries: newIndustries 
      }));
      
      return newIndustries;
    });
  };

  const handleCompanySizeSelect = (size) => {
    setSelectedCompanySize(size);
    setFormData(prev => ({ ...prev, companySize: size }));
  };

  const validateForm = () => {
    if (!formData.fullName.trim()) {
      toast.error('Please enter your full name');
      return false;
    }
    if (!formData.companyName.trim()) {
      toast.error('Please enter company name');
      return false;
    }
    if (!formData.designation.trim()) {
      toast.error('Please enter your designation');
      return false;
    }
    if (!formData.description.trim() || formData.description.length < 30) {
      toast.error('Please write a company description of at least 30 characters');
      return false;
    }
    if (!formData.companySize) {
      toast.error('Please select company size');
      return false;
    }
    if (formData.industries.length === 0) {
      toast.error('Please select at least one industry');
      return false;
    }
    return true;
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Logo size should be less than 5MB');
      return;
    }

    setLoading(true);
    setUploadProgress(0);

    try {
      const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
      const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', uploadPreset);
      formData.append('folder', 'hr-logos');

      const xhr = new XMLHttpRequest();
      
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const percentComplete = (e.loaded / e.total) * 100;
          setUploadProgress(Math.round(percentComplete));
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status === 200) {
          const response = JSON.parse(xhr.responseText);
          setFormData(prev => ({ ...prev, companyLogo: response.secure_url }));
          toast.success('Company logo uploaded successfully! 🎉');
        } else {
          throw new Error('Upload failed');
        }
        setLoading(false);
        setUploadProgress(0);
      });

      xhr.addEventListener('error', () => {
        toast.error('Failed to upload logo');
        setLoading(false);
        setUploadProgress(0);
      });

      xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`);
      xhr.send(formData);

    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload logo');
      setLoading(false);
      setUploadProgress(0);
    }
  };

  const removeCompanyLogo = () => {
    setFormData(prev => ({ ...prev, companyLogo: '' }));
  };

  const handleSubmit = async () => {
    console.log('Form data:', formData);
    console.log('User:', user);
    
    if (!user) {
      toast.error('User not authenticated');
      return;
    }

    if (!validateForm()) return;
    
    setLoading(true);
    try {
      console.log('Submitting HR onboarding data...');
      
      const hrData = {
        fullName: formData.fullName,
        companyName: formData.companyName,
        companyLogo: formData.companyLogo,
        designation: formData.designation,
        description: formData.description,
        companySize: formData.companySize,
        industries: formData.industries,
        website: formData.website,
        location: formData.location,
      };

      console.log('HR Data to submit:', hrData);
      
      const result = await completeOnboarding(user.uid, hrData, 'hr');
      console.log('Onboarding result:', result);
      
      if (result.success) {
        toast.success('Profile setup completed! 🎉');
        router.push('/dashboard/hr');
      } else {
        toast.error(result.error || 'Failed to complete onboarding');
      }
    } catch (error) {
      console.error('Onboarding error:', error);
      toast.error('An error occurred. Please try again.');
    }
    setLoading(false);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05,
        duration: 0.4
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.3,
        ease: "easeOut"
      }
    }
  };

  if (!isMounted) {
    return (
      <div className="min-h-screen bg-[#111113] flex items-center justify-center" />
    );
  }

  return (
    <div className="min-h-screen bg-[#111113] relative overflow-hidden py-4 md:py-8 px-2 md:px-0">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Grid Pattern */}
        <div className="absolute inset-0 opacity-20">
          <div 
            className="absolute inset-0"
            style={{
              backgroundImage: `linear-gradient(#111113 1px, transparent 1px), linear-gradient(90deg, #111113 1px, transparent 1px)`,
              backgroundSize: '50px 50px',
            }}
          />
        </div>

        {/* Floating Gradient Orbs */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-purple-400/5 rounded-full blur-2xl animate-pulse delay-500"></div>
        
        {/* Animated Shimmer */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-purple-500 to-transparent animate-shimmer"></div>
        </div>
      </div>

      {/* Floating Particles */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-purple-400/40 rounded-full"
            style={{
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
            }}
            animate={{
              y: [0, -100, 0],
              x: [0, Math.random() * 50 - 25, 0],
              opacity: [0, 1, 0],
              scale: [0, 1, 0],
            }}
            transition={{
              duration: Math.random() * 3 + 2,
              repeat: Infinity,
              delay: Math.random() * 2,
            }}
          />
        ))}
      </div>

      <div className="max-w-6xl mx-auto relative z-10">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <div className="bg-[#111113]/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-purple-500/20 p-4 md:p-8">
            
            {/* Header */}
            <motion.div variants={itemVariants}>
              <div className="text-center mb-8">
                <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold bg-gradient-to-r from-purple-400 to-purple-600 bg-clip-text text-transparent mb-4">
                  Welcome to HR Suite
                </h1>
                <p className="text-gray-300 text-base md:text-lg max-w-2xl mx-auto leading-relaxed">
                  Set up your company profile and start finding the perfect candidates with AI-powered recruitment
                </p>
              </div>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column - Logo & Basic Info */}
              <div className="lg:col-span-5">
                <motion.div variants={itemVariants}>
                  <div className="bg-[#1a1a1d] border border-purple-500/20 rounded-2xl p-6 h-full">
                    
                    {/* Logo Upload Section */}
                    <div className="text-center mb-6">
                      <input
                        accept="image/*"
                        className="hidden"
                        id="company-logo-upload"
                        type="file"
                        onChange={handleLogoUpload}
                        ref={fileInputRef}
                      />
                      
                      <div
                        className={`relative inline-block ${loading ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                        onClick={() => !loading && fileInputRef.current?.click()}
                      >
                        <div className={`
                          w-24 h-24 md:w-32 md:h-32 mx-auto mb-3 rounded-2xl flex items-center justify-center
                          ${formData.companyLogo 
                            ? 'border-2 border-purple-500' 
                            : 'border-2 border-dashed border-purple-400/50 bg-[#1a1a1d]'
                          }
                          transition-all duration-200
                        `}>
                          {formData.companyLogo ? (
                            <img 
                              src={formData.companyLogo} 
                              alt="Company Logo" 
                              className="w-full h-full rounded-2xl object-cover"
                            />
                          ) : (
                            <div className="text-4xl text-purple-400">
                              <FaBuilding />
                            </div>
                          )}
                        </div>

                        {!formData.companyLogo && !loading && (
                          <div className="absolute bottom-1 right-1 w-7 h-7 rounded-full bg-gradient-to-r from-purple-500 to-purple-600 flex items-center justify-center">
                            <span className="text-white text-xs">
                              <FaUpload />
                            </span>
                          </div>
                        )}

                        {formData.companyLogo && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              removeCompanyLogo();
                            }}
                            className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                          >
                            <FaTimes className="text-xs" />
                          </button>
                        )}
                      </div>

                      {uploadProgress > 0 && (
                        <div className="mt-2">
                          <div className="w-full bg-purple-900/50 rounded-full h-1.5">
                            <div 
                              className="bg-gradient-to-r from-purple-500 to-purple-400 h-1.5 rounded-full transition-all duration-300"
                              style={{ width: `${uploadProgress}%` }}
                            ></div>
                          </div>
                          <p className="text-xs text-gray-400 mt-1">
                            Uploading... {uploadProgress}%
                          </p>
                        </div>
                      )}

                      <p className="text-sm text-gray-300 mt-2">
                        {formData.companyLogo ? 'Click to change logo' : 'Upload Company Logo'}
                      </p>
                      <p className="text-xs text-gray-500">
                        PNG, JPG up to 5MB
                      </p>
                    </div>

                    {/* Basic Info */}
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2 flex items-center gap-2">
                          <FaUser className="text-purple-400" />
                          Your Full Name *
                        </label>
                        <input
                          type="text"
                          value={formData.fullName}
                          onChange={handleChange('fullName')}
                          className="w-full px-4 py-3 bg-[#1a1a1d] border border-gray-700 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white transition-all duration-200 placeholder-gray-500"
                          placeholder="Enter your full name"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2 flex items-center gap-2">
                          <FaBriefcase className="text-purple-400" />
                          Designation *
                        </label>
                        <input
                          type="text"
                          value={formData.designation}
                          onChange={handleChange('designation')}
                          className="w-full px-4 py-3 bg-[#1a1a1d] border border-gray-700 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white transition-all duration-200 placeholder-gray-500"
                          placeholder="e.g., HR Manager, Talent Acquisition"
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Right Column - Company Details */}
              <div className="lg:col-span-7">
                <motion.div variants={itemVariants}>
                  <div className="bg-[#1a1a1d] border border-gray-700 rounded-2xl p-6 h-full">
                    
                    {/* Company Name & Basic Info */}
                    <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Company Name *
                      </label>
                      <input
                        type="text"
                        value={formData.companyName}
                        onChange={handleChange('companyName')}
                        className="w-full px-4 py-3 bg-[#111113] border border-gray-700 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white transition-all duration-200 placeholder-gray-500"
                        placeholder="Enter your company name"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2 flex items-center gap-2">
                          <FaGlobe className="text-purple-400" />
                          Website
                        </label>
                        <input
                          type="url"
                          value={formData.website}
                          onChange={handleChange('website')}
                          className="w-full px-4 py-3 bg-[#111113] border border-gray-700 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white transition-all duration-200 placeholder-gray-500"
                          placeholder="https://company.com"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2 flex items-center gap-2">
                          <FaMapMarkerAlt className="text-purple-400" />
                          Location
                        </label>
                        <input
                          type="text"
                          value={formData.location}
                          onChange={handleChange('location')}
                          className="w-full px-4 py-3 bg-[#111113] border border-gray-700 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white transition-all duration-200 placeholder-gray-500"
                          placeholder="City, Country"
                        />
                      </div>
                    </div>

                    {/* Company Size */}
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold text-gray-300 mb-3 flex items-center gap-2">
                        <FaUsers className="text-purple-400" />
                        Company Size *
                      </h3>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        {companySizes.map((size) => (
                          <div
                            key={size.value}
                            className={`
                              border rounded-xl p-4 text-center cursor-pointer transition-all duration-200
                              ${selectedCompanySize === size.value 
                                ? `border-2 bg-gradient-to-r ${size.color} text-white shadow-lg transform scale-105` 
                                : 'border-gray-700 bg-[#111113] hover:border-purple-500 hover:shadow-md text-gray-300'
                              }
                            `}
                            onClick={() => handleCompanySizeSelect(size.value)}
                          >
                            <div className="text-2xl mb-2">
                              <FaUsers className="mx-auto" />
                            </div>
                            <div className={`text-sm font-semibold ${
                              selectedCompanySize === size.value ? 'text-white' : 'text-gray-300'
                            }`}>
                              {size.label}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Industries */}
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold text-gray-300 mb-2 flex items-center gap-2">
                        <FaIndustry className="text-purple-400" />
                        Industries *
                      </h3>
                      <p className="text-sm text-gray-400 mb-3">
                        Select industries your company operates in
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {industries.map((industry) => (
                          <button
                            key={industry}
                            onClick={() => handleIndustrySelect(industry)}
                            className={`
                              px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200
                              ${selectedIndustries.includes(industry)
                                ? 'bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-md'
                                : 'bg-[#111113] text-gray-300 border border-gray-700 hover:border-purple-500'
                              }
                            `}
                          >
                            {industry}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Company Description */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-300 mb-2 flex items-center gap-2">
                        <FaFileAlt className="text-purple-400" />
                        Company Description *
                      </h3>
                      <textarea
                        rows={4}
                        value={formData.description}
                        onChange={handleChange('description')}
                        className="w-full px-4 py-3 bg-[#111113] border border-gray-700 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white transition-all duration-200 resize-none placeholder-gray-500"
                        placeholder="Describe your company culture, mission, values..."
                      />
                      
                      <div className="flex items-center gap-2 mt-2">
                        <span className={`text-sm ${
                          formData.description.length >= 30 ? 'text-green-400' : 'text-gray-400'
                        }`}>
                          {formData.description.length}/30 characters
                        </span>
                        {formData.description.length >= 30 && (
                          <FaCheck className="text-green-400 text-sm" />
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>

            {/* Submit Button */}
            <motion.div variants={itemVariants}>
              <div className="text-center mt-8 pt-6 border-t border-gray-700">
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className={`
                    w-full md:w-auto px-8 py-4 rounded-xl font-bold text-lg
                    bg-gradient-to-r from-purple-500 to-purple-600 text-white
                    hover:from-purple-600 hover:to-purple-700 transform hover:-translate-y-0.5
                    transition-all duration-200 shadow-lg hover:shadow-xl
                    disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none
                    min-w-[240px] group
                  `}
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Setting up...
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      <FaRocket className="group-hover:translate-x-1 transition-transform duration-200" />
                      Launch HR Dashboard
                    </span>
                  )}
                </button>
                
                <p className="text-sm text-gray-400 mt-3">
                  You can modify these details later in settings
                </p>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>

      {/* Background Animation Styles */}
      <style jsx>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        .animate-shimmer {
          animation: shimmer 3s infinite;
        }
      `}</style>
    </div>
  );
}