// app/role-selection/page.js
'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';

export default function RoleSelection() {
  const [selectedRole, setSelectedRole] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [hoveredCard, setHoveredCard] = useState(null);
  const [shouldRedirect, setShouldRedirect] = useState(false);
  const [redirectPath, setRedirectPath] = useState('');
  
  const { user, userData, updateRole, checkAuthState, loading: authLoading } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    setIsMounted(true);
    // Set up auth state listener
    const unsubscribe = checkAuthState();
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [checkAuthState]);

  // Handle redirects in useEffect instead of during render
  useEffect(() => {
    if (!isMounted || authLoading) return;

    // Redirect to login if no user
    if (!user) {
      console.log('No user found, redirecting to signin');
      router.push('/auth/signin');
      return;
    }

    // Redirect if user already completed role selection
    if (userData?.hasCompletedRoleSelection && userData?.role) {
      console.log('User already completed role selection, redirecting to dashboard');
      router.push(`/dashboard/${userData.role}`);
      return;
    }
  }, [user, userData, authLoading, isMounted, router]);

  useEffect(() => {
    console.log('Auth state changed:', { 
      user, 
      userData, 
      authLoading,
      hasUser: !!user,
      hasUserData: !!userData 
    });
  }, [user, userData, authLoading]);

  const handleRoleSelect = (role) => {
    console.log('Role selected:', role);
    setSelectedRole(role);
  };

  const handleContinue = async () => {
    console.log('Continue clicked - Current state:', { 
      user, 
      userData, 
      selectedRole,
      userUid: user?.uid 
    });
    
    if (!selectedRole) {
      console.error('No role selected');
      return;
    }

    if (!user) {
      console.error('User not authenticated - redirecting to login');
      router.push('/auth/signin');
      return;
    }
    
    setLoading(true);
    try {
      console.log('Updating role for user:', user.uid);
      const result = await updateRole(user.uid, selectedRole);
      console.log('Update role result:', result);
      
      if (result && result.success) {
        console.log('Redirecting to onboarding:', selectedRole);
        router.push(`/onboarding/${selectedRole}`);
      } else {
        console.error('Failed to update role:', result?.error);
        // Fallback - try direct redirect
        console.log('Fallback: Direct redirect to onboarding');
        router.push(`/onboarding/${selectedRole}`);
      }
    } catch (error) {
      console.error('Error in handleContinue:', error);
      // Fallback - try direct redirect
      console.log('Error fallback: Direct redirect to onboarding');
      router.push(`/onboarding/${selectedRole}`);
    } finally {
      setLoading(false);
    }
  };

  const roles = [
    {
      value: 'candidate',
      icon: '💼',
      title: 'Candidate',
      description: 'Practice interviews and get AI insights to improve your skills.',
      features: ['AI-Powered Mock Interviews', 'Personalized Feedback', 'Skill Analytics', 'Career Growth Tools'],
      gradient: 'from-purple-600 to-purple-800',
      lightGradient: 'from-purple-900/30 to-purple-700/20',
      buttonGradient: 'from-purple-600 to-purple-800',
      accentColor: '#8B5CF6',
    },
    {
      value: 'hr',
      icon: '📊',
      title: 'HR / Recruiter',
      description: 'Host AI interviews and assess candidates efficiently.',
      features: ['Automated Screening', 'Candidate Analytics', 'Team Collaboration', 'Performance Insights'],
      gradient: 'from-purple-500 to-purple-700',
      lightGradient: 'from-purple-800/30 to-purple-600/20',
      buttonGradient: 'from-purple-500 to-purple-700',
      accentColor: '#A78BFA',
    },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
        duration: 0.8
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        ease: "easeOut"
      }
    }
  };

  const cardVariants = {
    initial: { scale: 1 },
    hover: { 
      scale: 1.03,
      y: -8,
      transition: { duration: 0.3, ease: "easeInOut" }
    },
    tap: { scale: 0.98 }
  };

  // Show loading while checking auth or mounting
  if (!isMounted || authLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="w-16 h-16 rounded-full bg-gradient-to-r from-purple-600 to-purple-800 flex items-center justify-center"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full"
          />
        </motion.div>
      </div>
    );
  }

  // Don't render if redirecting
  if (!user || (userData?.hasCompletedRoleSelection && userData?.role)) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="w-16 h-16 rounded-full bg-gradient-to-r from-purple-600 to-purple-800 flex items-center justify-center"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full"
          />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black relative overflow-hidden py-8 md:py-12 px-4 flex items-center">
      {/* Animated Background */}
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

      <div className="max-w-6xl mx-auto relative z-10 w-full">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="w-full"
        >
          {/* Header Section */}
          <motion.div variants={itemVariants} className="text-center mb-12 md:mb-16">
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="mb-6"
            >
              <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white mb-4">
                Choose Your
                <span className="block bg-gradient-to-r from-purple-400 to-purple-600 bg-clip-text text-transparent">
                  Path
                </span>
              </h1>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
            >
              <p className="text-lg md:text-xl lg:text-2xl text-gray-300 max-w-3xl mx-auto leading-relaxed backdrop-blur-sm bg-gray-900/50 px-6 py-4 rounded-2xl border border-gray-800 shadow-2xl">
                Begin your journey with Prashne. Select your role to unlock personalized features.
              </p>
            </motion.div>
          </motion.div>

          {/* Role Cards Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8 max-w-5xl mx-auto mb-12 md:mb-16">
            {roles.map((role, index) => (
              <motion.div
                key={role.value}
                variants={itemVariants}
                custom={index}
                whileHover="hover"
                whileTap="tap"
                initial="initial"
                onHoverStart={() => setHoveredCard(role.value)}
                onHoverEnd={() => setHoveredCard(null)}
                className="h-full"
              >
                <div
                  className={`
                    relative cursor-pointer border rounded-3xl transition-all duration-400 backdrop-blur-xl
                    ${selectedRole === role.value 
                      ? 'border-purple-500 shadow-2xl shadow-purple-500/20' 
                      : 'border-gray-800 shadow-xl hover:border-purple-400/50'
                    }
                    bg-gray-900/80 hover:bg-gray-900/90
                    h-full min-h-[500px] md:min-h-[550px]
                    overflow-hidden group
                  `}
                  onClick={() => handleRoleSelect(role.value)}
                >
                  {/* Selection Checkmark */}
                  <AnimatePresence>
                    {selectedRole === role.value && (
                      <motion.div
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        transition={{ duration: 0.3, type: "spring" }}
                        className="absolute -top-4 -right-4 z-20"
                      >
                        <div className={`w-12 h-12 rounded-full bg-gradient-to-r ${role.gradient} flex items-center justify-center shadow-2xl border-2 border-gray-900`}>
                          <span className="text-white text-lg">✓</span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Hover Glow Effect */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: hoveredCard === role.value ? 1 : 0 }}
                    transition={{ duration: 0.3 }}
                    className={`absolute inset-0 bg-gradient-to-br ${role.lightGradient} opacity-30`}
                  />

                  <div className="relative z-10 p-6 md:p-8 h-full flex flex-col">
                    {/* Icon Container */}
                    <motion.div
                      animate={{ 
                        rotate: hoveredCard === role.value ? [0, -5, 5, 0] : 0,
                        scale: hoveredCard === role.value ? 1.1 : 1,
                      }}
                      transition={{ duration: 0.5 }}
                      className="mb-8"
                    >
                      <div className={`w-24 h-24 md:w-28 md:h-28 rounded-full bg-gradient-to-r ${role.gradient} flex items-center justify-center mx-auto shadow-2xl border-4 border-gray-900 relative`}>
                        <span className="text-3xl md:text-4xl">{role.icon}</span>
                        {/* Glow Effect */}
                        <div className={`absolute inset-0 rounded-full bg-gradient-to-r ${role.gradient} opacity-30 blur-lg`}></div>
                      </div>
                    </motion.div>

                    {/* Title */}
                    <h2 className={`text-2xl md:text-3xl lg:text-4xl font-bold text-center mb-4 bg-gradient-to-r ${role.gradient} bg-clip-text text-transparent`}>
                      {role.title}
                    </h2>

                    {/* Description */}
                    <p className="text-gray-300 text-center text-lg md:text-xl leading-relaxed mb-8 font-medium">
                      {role.description}
                    </p>

                    {/* Features List */}
                    <div className="flex-1 space-y-3 mb-8">
                      {role.features.map((feature, featureIndex) => (
                        <motion.div
                          key={feature}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.1 * featureIndex }}
                          className="flex items-center p-3 rounded-xl transition-all duration-300 hover:bg-gray-800/50 hover:translate-x-1 border border-transparent hover:border-purple-500/20"
                        >
                          <div className={`w-8 h-8 rounded-full bg-gradient-to-r ${role.gradient} flex items-center justify-center mr-3 flex-shrink-0 shadow-md`}>
                            <span className="text-white text-sm">✓</span>
                          </div>
                          <span className="text-gray-200 font-semibold text-sm md:text-base">
                            {feature}
                          </span>
                        </motion.div>
                      ))}
                    </div>

                    {/* Role Indicator Bar */}
                    <div className={`h-1 rounded-full transition-all duration-300 mt-auto ${
                      selectedRole === role.value 
                        ? `bg-gradient-to-r ${role.gradient} shadow-lg shadow-purple-500/30` 
                        : 'bg-gray-800'
                    }`} />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Continue Button */}
          <motion.div
            variants={itemVariants}
            className="text-center"
          >
            <AnimatePresence>
              {selectedRole && (
                <motion.div
                  initial={{ opacity: 0, y: 30, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 30, scale: 0.9 }}
                  transition={{ duration: 0.5, type: "spring", stiffness: 200 }}
                  className="flex justify-center"
                >
                  <button
                    disabled={!selectedRole || loading}
                    onClick={handleContinue}
                    className={`
                      relative px-8 py-4 rounded-2xl font-bold text-lg md:text-xl text-white
                      bg-gradient-to-r ${roles.find(r => r.value === selectedRole)?.buttonGradient}
                      shadow-2xl hover:shadow-3xl transform hover:-translate-y-1
                      transition-all duration-300 min-w-[280px]
                      disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none
                      overflow-hidden group border border-purple-500/30
                    `}
                  >
                    {/* Shine Effect */}
                    <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                    
                    <div className="relative z-10 flex items-center justify-center gap-3">
                      {loading ? (
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                          className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full"
                        />
                      ) : (
                        <>
                          <span>
                            Continue as {selectedRole === 'candidate' ? 'Candidate' : 'HR Professional'}
                          </span>
                          <motion.span
                            animate={{ x: [0, 8, 0] }}
                            transition={{ 
                              duration: 1.5, 
                              repeat: Infinity,
                              ease: "easeInOut" 
                            }}
                          >
                            →
                          </motion.span>
                        </>
                      )}
                    </div>

                    {/* Pulse Effect */}
                    <motion.div
                      animate={{ scale: [1, 1.05, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="absolute inset-0 rounded-2xl border-2 border-purple-400/30"
                    />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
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