// app/onboarding/candidate/page.js
'use client';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Box,
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Stepper,
  Step,
  StepLabel,
  Avatar,
  Chip,
  Autocomplete,
  MenuItem,
  IconButton,
  LinearProgress,
  useTheme,
  useMediaQuery,
  alpha,
  Card,
  CardContent,
} from '@mui/material';
import { 
  CloudUpload, 
  Add, 
  ArrowBack, 
  ArrowForward, 
  CheckCircle,
  EmojiEmotions,
  Work,
  Person,
  Description,
  CameraAlt,
  Cancel,
} from '@mui/icons-material';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

const steps = [
  { label: 'Personal Info', icon: Person },
  { label: 'Skills & Experience', icon: Work },
  { label: 'Bio & Summary', icon: Description }
];

const experienceLevels = [
  { value: 'entry', label: 'Entry Level (0-2 years)', color: '#10B981' },
  { value: 'junior', label: 'Junior (2-4 years)', color: '#3B82F6' },
  { value: 'mid', label: 'Mid Level (4-6 years)', color: '#8B5CF6' },
  { value: 'senior', label: 'Senior (6-8 years)', color: '#F59E0B' },
  { value: 'lead', label: 'Lead (8+ years)', color: '#EF4444' },
  { value: 'executive', label: 'Executive', color: '#7C3AED' }
];

const popularSkills = [
  'JavaScript', 'React', 'Node.js', 'Python', 'Java', 'TypeScript',
  'HTML/CSS', 'AWS', 'Docker', 'Kubernetes', 'SQL', 'MongoDB',
  'GraphQL', 'REST APIs', 'Git', 'Agile', 'Scrum', 'UI/UX Design',
  'Machine Learning', 'Data Analysis', 'Project Management', 'Communication'
];

export default function CandidateOnboarding() {
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isMounted, setIsMounted] = useState(false);
  const fileInputRef = useRef(null);
  
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isTablet = useMediaQuery(theme.breakpoints.down('lg'));

  const [formData, setFormData] = useState({
    fullName: '',
    profileImage: '',
    skills: [],
    experienceLevel: '',
    bio: '',
  });

  const { user, completeOnboarding } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleNext = () => {
    if (validateStep(activeStep)) {
      setActiveStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    setActiveStep((prev) => prev - 1);
  };

  const handleChange = (field) => (e) => {
    setFormData(prev => ({ ...prev, [field]: e.target.value }));
  };

  const validateStep = (step) => {
    switch (step) {
      case 0:
        if (!formData.fullName.trim()) {
          toast.error('Please enter your full name');
          return false;
        }
        return true;
      case 1:
        if (formData.skills.length === 0) {
          toast.error('Please add at least one skill');
          return false;
        }
        if (!formData.experienceLevel) {
          toast.error('Please select your experience level');
          return false;
        }
        return true;
      case 2:
        if (!formData.bio.trim() || formData.bio.length < 50) {
          toast.error('Please write a bio of at least 50 characters');
          return false;
        }
        return true;
      default:
        return true;
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size should be less than 5MB');
      return;
    }

    setLoading(true);
    setUploadProgress(0);

    try {
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 100);

      // Simulate Cloudinary upload
      const imageUrl = await simulateCloudinaryUpload(file);
      
      clearInterval(progressInterval);
      setUploadProgress(100);
      
      setFormData(prev => ({ ...prev, profileImage: imageUrl }));
      toast.success('Profile picture uploaded successfully! 🎉');
      
      setTimeout(() => setUploadProgress(0), 1000);
    } catch (error) {
      toast.error('Failed to upload image');
      setUploadProgress(0);
    }
    
    setLoading(false);
  };

  const simulateCloudinaryUpload = (file) => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.readAsDataURL(file);
      }, 1500);
    });
  };

  const removeProfileImage = () => {
    setFormData(prev => ({ ...prev, profileImage: '' }));
  };

  const handleSubmit = async () => {
    if (!user || !validateStep(activeStep)) return;
    
    setLoading(true);
    const result = await completeOnboarding(user.uid, formData, 'candidate');
    if (result.success) {
      router.push('/dashboard/candidate');
    }
    setLoading(false);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        duration: 0.6
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: "easeOut"
      }
    }
  };

  const stepVariants = {
    enter: { opacity: 0, x: 50 },
    center: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -50 }
  };

  const renderStepContent = (step) => {
    switch (step) {
      case 0:
        return (
          <motion.div
            variants={itemVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.5 }}
          >
            <Box textAlign="center" mb={4}>
              <input
                accept="image/*"
                style={{ display: 'none' }}
                id="profile-image-upload"
                type="file"
                onChange={handleImageUpload}
                ref={fileInputRef}
              />
              
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Box
                  sx={{
                    position: 'relative',
                    display: 'inline-block',
                    cursor: 'pointer',
                  }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Avatar
                    sx={{
                      width: { xs: 120, md: 140 },
                      height: { xs: 120, md: 140 },
                      margin: '0 auto 16px',
                      border: formData.profileImage ? 
                        `4px solid ${alpha('#7B3AED', 0.8)}` : 
                        `3px dashed ${alpha('#A78BFA', 0.6)}`,
                      background: formData.profileImage ? 'transparent' : 
                        `linear-gradient(135deg, ${alpha('#7B3AED', 0.1)}, ${alpha('#9D6BFF', 0.1)})`,
                      transition: 'all 0.3s ease',
                      boxShadow: formData.profileImage ? 
                        `0 12px 32px ${alpha('#7B3AED', 0.3)}` : 
                        '0 4px 20px rgba(0,0,0,0.1)',
                    }}
                    src={formData.profileImage}
                  >
                    {!formData.profileImage && (
                      <CloudUpload sx={{ fontSize: 40, color: '#A78BFA' }} />
                    )}
                  </Avatar>

                  {!formData.profileImage && (
                    <Box
                      sx={{
                        position: 'absolute',
                        bottom: 8,
                        right: 8,
                        width: 32,
                        height: 32,
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #7B3AED, #9D6BFF)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 4px 12px rgba(123, 58, 237, 0.4)',
                      }}
                    >
                      <CameraAlt sx={{ fontSize: 16, color: 'white' }} />
                    </Box>
                  )}

                  {formData.profileImage && (
                    <IconButton
                      onClick={(e) => {
                        e.stopPropagation();
                        removeProfileImage();
                      }}
                      sx={{
                        position: 'absolute',
                        top: -8,
                        right: -8,
                        background: theme.palette.error.main,
                        color: 'white',
                        width: 32,
                        height: 32,
                        '&:hover': {
                          background: theme.palette.error.dark,
                        },
                      }}
                    >
                      <Cancel sx={{ fontSize: 16 }} />
                    </IconButton>
                  )}
                </Box>
              </motion.div>

              {uploadProgress > 0 && (
                <LinearProgress 
                  variant="determinate" 
                  value={uploadProgress} 
                  sx={{ 
                    mt: 2, 
                    maxWidth: 200, 
                    margin: '0 auto',
                    height: 6,
                    borderRadius: 3,
                    background: alpha('#A78BFA', 0.2),
                    '& .MuiLinearProgress-bar': {
                      background: 'linear-gradient(135deg, #7B3AED, #9D6BFF)',
                      borderRadius: 3,
                    }
                  }}
                />
              )}

              <Typography variant="body2" color="text.secondary" mt={1}>
                {formData.profileImage ? 'Click to change photo' : 'Click to upload profile picture'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                PNG, JPG up to 5MB
              </Typography>
            </Box>

            <motion.div variants={itemVariants}>
              <TextField
                fullWidth
                label="Full Name"
                value={formData.fullName}
                onChange={handleChange('fullName')}
                margin="normal"
                required
                variant="outlined"
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 3,
                    background: alpha('#FFFFFF', 0.8),
                  }
                }}
                placeholder="Enter your full name as you'd like it to appear"
              />
            </motion.div>
          </motion.div>
        );

      case 1:
        return (
          <motion.div
            variants={itemVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.5 }}
          >
            <motion.div variants={itemVariants}>
              <Typography variant="h6" gutterBottom color="primary" fontWeight="600">
                Your Skills
              </Typography>
              <Autocomplete
                multiple
                freeSolo
                options={popularSkills}
                value={formData.skills}
                onChange={(event, newValue) => {
                  setFormData(prev => ({ ...prev, skills: newValue }));
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Add your skills"
                    placeholder="Type and press Enter to add skills"
                    margin="normal"
                    variant="outlined"
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: 3,
                        background: alpha('#FFFFFF', 0.8),
                      }
                    }}
                  />
                )}
                renderTags={(value, getTagProps) =>
                  value.map((option, index) => (
                    <Chip
                      label={option}
                      {...getTagProps({ index })}
                      key={index}
                      sx={{
                        background: `linear-gradient(135deg, ${alpha('#7B3AED', 0.1)}, ${alpha('#9D6BFF', 0.1)})`,
                        border: `1px solid ${alpha('#7B3AED', 0.2)}`,
                        color: '#7B3AED',
                        fontWeight: 500,
                        borderRadius: 2,
                        '&:hover': {
                          background: `linear-gradient(135deg, ${alpha('#7B3AED', 0.2)}, ${alpha('#9D6BFF', 0.2)})`,
                        }
                      }}
                    />
                  ))
                }
              />
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                Add at least 3 skills that best describe your expertise
              </Typography>
            </motion.div>

            <motion.div variants={itemVariants} style={{ marginTop: 24 }}>
              <Typography variant="h6" gutterBottom color="primary" fontWeight="600">
                Experience Level
              </Typography>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: '1fr',
                    sm: '1fr 1fr',
                    md: '1fr 1fr 1fr'
                  },
                  gap: 2,
                  mt: 2,
                }}
              >
                {experienceLevels.map((level) => (
                  <Card
                    key={level.value}
                    sx={{
                      cursor: 'pointer',
                      border: formData.experienceLevel === level.value ? 
                        `2px solid ${level.color}` : 
                        `1px solid ${alpha('#E5E7EB', 0.8)}`,
                      background: formData.experienceLevel === level.value ? 
                        alpha(level.color, 0.1) : 'white',
                      transition: 'all 0.3s ease',
                      borderRadius: 3,
                      '&:hover': {
                        transform: 'translateY(-2px)',
                        boxShadow: `0 8px 24px ${alpha(level.color, 0.2)}`,
                        border: `2px solid ${alpha(level.color, 0.5)}`,
                      },
                    }}
                    onClick={() => setFormData(prev => ({ ...prev, experienceLevel: level.value }))}
                  >
                    <CardContent sx={{ p: 2, textAlign: 'center' }}>
                      <Box
                        sx={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          background: level.color,
                          margin: '0 auto 8px',
                        }}
                      />
                      <Typography 
                        variant="body2" 
                        fontWeight="600"
                        color={formData.experienceLevel === level.value ? level.color : 'text.primary'}
                      >
                        {level.label}
                      </Typography>
                    </CardContent>
                  </Card>
                ))}
              </Box>
            </motion.div>
          </motion.div>
        );

      case 2:
        return (
          <motion.div
            variants={itemVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.5 }}
          >
            <Typography variant="h6" gutterBottom color="primary" fontWeight="600">
              About You
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Share your story, career goals, and what makes you unique
            </Typography>

            <TextField
              fullWidth
              multiline
              rows={6}
              label="Professional Bio"
              placeholder="Tell us about your professional journey, achievements, and aspirations. What drives you? What are you passionate about in your field?"
              value={formData.bio}
              onChange={handleChange('bio')}
              margin="normal"
              variant="outlined"
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 3,
                  background: alpha('#FFFFFF', 0.8),
                }
              }}
            />
            
            <Box sx={{ display: 'flex', alignItems: 'center', mt: 1, gap: 1 }}>
              <EmojiEmotions sx={{ fontSize: 20, color: formData.bio.length >= 50 ? '#10B981' : '#6B7280' }} />
              <Typography 
                variant="caption" 
                color={formData.bio.length >= 50 ? 'success.main' : 'text.secondary'}
              >
                {formData.bio.length}/50 characters minimum
              </Typography>
              {formData.bio.length >= 50 && (
                <CheckCircle sx={{ fontSize: 16, color: '#10B981' }} />
              )}
            </Box>

            {formData.bio.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                transition={{ duration: 0.3 }}
              >
                <Card sx={{ mt: 3, background: alpha('#7B3AED', 0.05), border: `1px solid ${alpha('#7B3AED', 0.1)}` }}>
                  <CardContent>
                    <Typography variant="subtitle2" color="primary" gutterBottom>
                      Preview:
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {formData.bio}
                    </Typography>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </motion.div>
        );

      default:
        return null;
    }
  };

  if (!isMounted) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #7B3AED 0%, #9D6BFF 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      />
    );
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        background: `linear-gradient(135deg, 
          ${alpha('#667eea', 0.9)} 0%, 
          ${alpha('#764ba2', 0.9)} 50%, 
          ${alpha('#7B3AED', 0.8)} 100%)`,
        position: 'relative',
        overflow: 'hidden',
        py: { xs: 2, md: 4 },
        px: { xs: 1, md: 0 },
      }}
    >
      {/* Animated Background */}
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: `
            radial-gradient(circle at 10% 20%, ${alpha('#7B3AED', 0.15)} 0%, transparent 50%),
            radial-gradient(circle at 90% 80%, ${alpha('#06B6D4', 0.15)} 0%, transparent 50%)
          `,
        }}
      />

      <Container maxWidth="md" sx={{ position: 'relative', zIndex: 1 }}>
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <Paper
            elevation={24}
            sx={{
              p: { xs: 3, md: 6 },
              borderRadius: 4,
              background: `linear-gradient(135deg, 
                ${alpha('#FFFFFF', 0.95)} 0%, 
                ${alpha('#F8FAFC', 0.95)} 100%)`,
              backdropFilter: 'blur(20px)',
              border: `1px solid ${alpha('#FFFFFF', 0.2)}`,
              boxShadow: `0 25px 50px -12px ${alpha('#7B3AED', 0.25)}`,
            }}
          >
            {/* Header */}
            <motion.div variants={itemVariants}>
              <Box textAlign="center" mb={6}>
                <Typography 
                  variant={isMobile ? "h4" : "h3"} 
                  component="h1" 
                  fontWeight="bold" 
                  gutterBottom
                  sx={{
                    background: 'linear-gradient(135deg, #7B3AED 0%, #9D6BFF 100%)',
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    color: 'transparent',
                  }}
                >
                  Build Your Profile
                </Typography>
                <Typography 
                  variant={isMobile ? "body1" : "h6"} 
                  color="text.secondary"
                  sx={{ maxWidth: '500px', margin: '0 auto' }}
                >
                  Let's create an amazing candidate profile that stands out to employers
                </Typography>
              </Box>
            </motion.div>

            {/* Enhanced Stepper */}
            <motion.div variants={itemVariants}>
              <Stepper 
                activeStep={activeStep} 
                sx={{ 
                  mb: 6,
                  '& .MuiStepLabel-root': {
                    padding: 1,
                  }
                }}
              >
                {steps.map((step, index) => (
                  <Step key={step.label}>
                    <StepLabel
                      StepIconComponent={(props) => (
                        <Box
                          sx={{
                            width: 40,
                            height: 40,
                            borderRadius: '50%',
                            background: props.active || props.completed ? 
                              'linear-gradient(135deg, #7B3AED, #9D6BFF)' : 
                              alpha('#6B7280', 0.2),
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: props.active || props.completed ? 'white' : '#6B7280',
                            fontWeight: 'bold',
                            transition: 'all 0.3s ease',
                            boxShadow: props.active ? 
                              `0 8px 24px ${alpha('#7B3AED', 0.4)}` : 'none',
                          }}
                        >
                          {props.completed ? (
                            <CheckCircle sx={{ fontSize: 20 }} />
                          ) : (
                            <step.icon sx={{ fontSize: 20 }} />
                          )}
                        </Box>
                      )}
                    >
                      <Typography 
                        variant="body2" 
                        fontWeight="600"
                        color={activeStep >= index ? 'primary' : 'text.secondary'}
                        sx={{ display: { xs: 'none', sm: 'block' } }}
                      >
                        {step.label}
                      </Typography>
                    </StepLabel>
                  </Step>
                ))}
              </Stepper>
            </motion.div>

            {/* Step Content */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStep}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.3 }}
              >
                {renderStepContent(activeStep)}
              </motion.div>
            </AnimatePresence>

            {/* Navigation Buttons */}
            <motion.div variants={itemVariants}>
              <Box sx={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                mt: 6,
                gap: 2,
                flexDirection: { xs: 'column-reverse', sm: 'row' }
              }}>
                <Button
                  onClick={handleBack}
                  disabled={activeStep === 0 || loading}
                  startIcon={<ArrowBack />}
                  variant="outlined"
                  sx={{
                    borderRadius: 3,
                    minWidth: { xs: '100%', sm: 120 },
                    py: 1.5,
                  }}
                >
                  Back
                </Button>
                
                <Box sx={{ 
                  display: 'flex', 
                  gap: 2,
                  width: { xs: '100%', sm: 'auto' }
                }}>
                  {activeStep === steps.length - 1 ? (
                    <Button
                      variant="contained"
                      onClick={handleSubmit}
                      disabled={loading}
                      endIcon={!loading && <CheckCircle />}
                      sx={{
                        borderRadius: 3,
                        minWidth: { xs: '100%', sm: 200 },
                        py: 1.5,
                        background: 'linear-gradient(135deg, #7B3AED, #9D6BFF)',
                        boxShadow: '0 8px 24px rgba(123, 58, 237, 0.4)',
                        '&:hover': {
                          boxShadow: '0 12px 32px rgba(123, 58, 237, 0.6)',
                          transform: 'translateY(-2px)',
                        },
                        transition: 'all 0.3s ease',
                      }}
                    >
                      {loading ? (
                        <motion.span
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        >
                          ⏳
                        </motion.span>
                      ) : (
                        'Complete Profile'
                      )}
                    </Button>
                  ) : (
                    <Button
                      variant="contained"
                      onClick={handleNext}
                      endIcon={<ArrowForward />}
                      sx={{
                        borderRadius: 3,
                        minWidth: { xs: '100%', sm: 120 },
                        py: 1.5,
                        background: 'linear-gradient(135deg, #7B3AED, #9D6BFF)',
                        boxShadow: '0 8px 24px rgba(123, 58, 237, 0.4)',
                        '&:hover': {
                          boxShadow: '0 12px 32px rgba(123, 58, 237, 0.6)',
                          transform: 'translateY(-2px)',
                        },
                        transition: 'all 0.3s ease',
                      }}
                    >
                      Next
                    </Button>
                  )}
                </Box>
              </Box>
            </motion.div>

            {/* Progress Indicator */}
            <motion.div variants={itemVariants}>
              <Box sx={{ mt: 4, textAlign: 'center' }}>
                <Typography variant="caption" color="text.secondary">
                  Step {activeStep + 1} of {steps.length}
                </Typography>
                <LinearProgress 
                  variant="determinate" 
                  value={((activeStep + 1) / steps.length) * 100} 
                  sx={{ 
                    mt: 1,
                    height: 4,
                    borderRadius: 2,
                    background: alpha('#A78BFA', 0.2),
                    '& .MuiLinearProgress-bar': {
                      background: 'linear-gradient(135deg, #7B3AED, #9D6BFF)',
                      borderRadius: 2,
                    }
                  }}
                />
              </Box>
            </motion.div>
          </Paper>
        </motion.div>
      </Container>
    </Box>
  );
}