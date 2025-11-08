// app/dashboard/candidate/page.js
'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Box,
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Avatar,
  Chip,
  LinearProgress,
  IconButton,
  useTheme,
  useMediaQuery,
  alpha,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Drawer,
  AppBar,
  Toolbar,
  Menu,
  MenuItem,
} from '@mui/material';
import {
  PlayArrow,
  TrendingUp,
  EmojiEvents,
  Person,
  Work,
  Star,
  MoreVert,
  Add,
  VideoCall,
  Analytics,
  Article,
  Quiz,
  Lightbulb,
  CheckCircle,
  Circle,
  Menu as MenuIcon,
  Logout,
  Settings,
  Dashboard,
  Assessment,
  School,
  Help,
} from '@mui/icons-material';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import DashboardSidebar from '@/components/Dashboard/DashboardSidebar';

export default function CandidateDashboard() {
  const [isMounted, setIsMounted] = useState(false);
  const [skillStats, setSkillStats] = useState({});
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileAnchorEl, setProfileAnchorEl] = useState(null);
  
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isTablet = useMediaQuery(theme.breakpoints.down('lg'));
  
  const { user, userData, signOut } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    setIsMounted(true);
    
    // Check if user is authenticated and onboarded
    if (!user) {
      router.push('/login');
      return;
    }
    if (userData && !userData.isOnboarded) {
      router.push('/role-selection');
      return;
    }

    // Mock data
    setSkillStats({
      'JavaScript': 85,
      'React': 78,
      'Node.js': 72,
      'Communication': 90,
      'Problem Solving': 88,
      'System Design': 65
    });
  }, [user, userData, router]);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleProfileMenuOpen = (event) => {
    setProfileAnchorEl(event.currentTarget);
  };

  const handleProfileMenuClose = () => {
    setProfileAnchorEl(null);
  };

  const handleLogout = async () => {
    await signOut();
    handleProfileMenuClose();
    router.push('/login');
  };

  const mockStats = {
    interviewsCompleted: 12,
    averageScore: 4.2,
    skillsImproved: 8,
    jobMatches: 15
  };

  const recommendedInterviews = [
    {
      id: 1,
      title: 'Senior React Developer',
      company: 'Meta',
      type: 'Technical',
      duration: '60 mins',
      difficulty: 'Hard',
      skills: ['React', 'TypeScript', 'System Design']
    },
    {
      id: 2,
      title: 'Full Stack Developer',
      company: 'Google',
      type: 'Comprehensive',
      duration: '45 mins',
      difficulty: 'Medium',
      skills: ['JavaScript', 'Node.js', 'AWS']
    },
    {
      id: 3,
      title: 'Frontend Engineer',
      company: 'Netflix',
      type: 'Technical',
      duration: '50 mins',
      difficulty: 'Hard',
      skills: ['React', 'CSS', 'Performance']
    }
  ];

  const recentActivity = [
    {
      id: 1,
      type: 'interview',
      title: 'Completed JavaScript Interview',
      score: 4.5,
      time: '2 hours ago',
      improvement: '+12%'
    },
    {
      id: 2,
      type: 'skill',
      title: 'React skills improved',
      score: 4.2,
      time: '1 day ago',
      improvement: '+8%'
    },
    {
      id: 3,
      type: 'achievement',
      title: 'Fast Learner Badge Earned',
      score: null,
      time: '2 days ago',
      improvement: null
    }
  ];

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

  const statsCards = [
    {
      title: 'Interviews Completed',
      value: mockStats.interviewsCompleted,
      icon: VideoCall,
      color: '#7C3AED',
      gradient: 'linear-gradient(135deg, #7C3AED, #9D6BFF)',
      description: 'Total practice sessions'
    },
    {
      title: 'Average Score',
      value: mockStats.averageScore,
      icon: Star,
      color: '#F59E0B',
      gradient: 'linear-gradient(135deg, #F59E0B, #FBBF24)',
      description: 'Out of 5.0'
    },
    {
      title: 'Skills Improved',
      value: mockStats.skillsImproved,
      icon: TrendingUp,
      color: '#10B981',
      gradient: 'linear-gradient(135deg, #10B981, #34D399)',
      description: 'Areas of growth'
    },
    {
      title: 'Job Matches',
      value: mockStats.jobMatches,
      icon: Work,
      color: '#3B82F6',
      gradient: 'linear-gradient(135deg, #3B82F6, #60A5FA)',
      description: 'Based on profile'
    }
  ];

  const quickActions = [
    {
      title: 'Start New Interview',
      description: 'Practice with AI interviewer',
      icon: Add,
      color: '#7C3AED',
      action: () => router.push('/interview/new')
    },
    {
      title: 'View Analytics',
      description: 'See your progress',
      icon: Analytics,
      color: '#3B82F6',
      action: () => router.push('/analytics')
    },
    {
      title: 'Skill Assessment',
      description: 'Test your skills',
      icon: Quiz,
      color: '#10B981',
      action: () => router.push('/assessment')
    },
    {
      title: 'Career Tips',
      description: 'Get expert advice',
      icon: Lightbulb,
      color: '#F59E0B',
      action: () => router.push('/tips')
    }
  ];

  if (!isMounted) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      />
    );
  }

  return (
    <Box sx={{ display: 'flex' }}>
      {/* Sidebar */}
      <DashboardSidebar 
        mobileOpen={mobileOpen} 
        onDrawerToggle={handleDrawerToggle} 
        userData={userData}
      />

      {/* Main Content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minHeight: '100vh',
          background: `linear-gradient(135deg, 
            ${alpha('#F8FAFC', 0.95)} 0%, 
            ${alpha('#F1F5F9', 0.95)} 100%)`,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Background Pattern */}
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: `
              radial-gradient(circle at 15% 50%, ${alpha('#7C3AED', 0.03)} 0%, transparent 50%),
              radial-gradient(circle at 85% 30%, ${alpha('#3B82F6', 0.03)} 0%, transparent 50%),
              radial-gradient(circle at 50% 80%, ${alpha('#10B981', 0.03)} 0%, transparent 50%)
            `,
          }}
        />

        {/* App Bar for Mobile */}
        <AppBar
          position="fixed"
          sx={{
            width: { md: `calc(100% - 280px)` },
            ml: { md: `280px` },
            background: 'rgba(255, 255, 255, 0.9)',
            backdropFilter: 'blur(20px)',
            boxShadow: 'none',
            borderBottom: `1px solid ${alpha('#E5E7EB', 0.3)}`,
          }}
        >
          <Toolbar>
            <IconButton
              color="inherit"
              aria-label="open drawer"
              edge="start"
              onClick={handleDrawerToggle}
              sx={{ mr: 2, display: { md: 'none' }, color: 'text.primary' }}
            >
              <MenuIcon />
            </IconButton>
            
            <Box sx={{ flexGrow: 1 }} />
            
            {/* Profile Menu */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Button
                variant="contained"
                startIcon={<VideoCall />}
                sx={{
                  borderRadius: 3,
                  background: 'linear-gradient(135deg, #7C3AED, #9D6BFF)',
                  boxShadow: '0 4px 12px rgba(123, 58, 237, 0.3)',
                  display: { xs: 'none', sm: 'flex' },
                }}
                onClick={() => router.push('/interview/new')}
              >
                New Interview
              </Button>
              
              <IconButton onClick={handleProfileMenuOpen}>
                <Avatar
                  sx={{
                    width: 40,
                    height: 40,
                    border: `2px solid ${alpha('#7C3AED', 0.2)}`,
                    background: 'linear-gradient(135deg, #7C3AED, #9D6BFF)',
                  }}
                  src={userData?.profileImage}
                >
                  <Person />
                </Avatar>
              </IconButton>
            </Box>

            <Menu
              anchorEl={profileAnchorEl}
              open={Boolean(profileAnchorEl)}
              onClose={handleProfileMenuClose}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            >
              <MenuItem onClick={handleProfileMenuClose}>
                <ListItemIcon>
                  <Person fontSize="small" />
                </ListItemIcon>
                Profile
              </MenuItem>
              <MenuItem onClick={handleProfileMenuClose}>
                <ListItemIcon>
                  <Settings fontSize="small" />
                </ListItemIcon>
                Settings
              </MenuItem>
              <Divider />
              <MenuItem onClick={handleLogout}>
                <ListItemIcon>
                  <Logout fontSize="small" />
                </ListItemIcon>
                Logout
              </MenuItem>
            </Menu>
          </Toolbar>
        </AppBar>

        <Container maxWidth="xl" sx={{ position: 'relative', zIndex: 1, py: 4, mt: 8 }}>
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {/* Header Section */}
            <motion.div variants={itemVariants}>
              <Box sx={{ mb: 6 }}>
                <Grid container spacing={3} alignItems="center">
                  <Grid item xs={12} md={8}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                      <Avatar
                        sx={{
                          width: { xs: 60, md: 80 },
                          height: { xs: 60, md: 80 },
                          border: `4px solid ${alpha('#7C3AED', 0.2)}`,
                          background: 'linear-gradient(135deg, #7C3AED, #9D6BFF)',
                          display: { xs: 'none', md: 'flex' },
                        }}
                        src={userData?.profileImage}
                      >
                        <Person sx={{ fontSize: { xs: 30, md: 40 } }} />
                      </Avatar>
                      <Box>
                        <Typography 
                          variant={isMobile ? "h4" : "h3"} 
                          fontWeight="bold" 
                          gutterBottom
                          sx={{
                            background: 'linear-gradient(135deg, #1F2937 0%, #4B5563 100%)',
                            backgroundClip: 'text',
                            WebkitBackgroundClip: 'text',
                            color: 'transparent',
                          }}
                        >
                          Welcome back, {userData?.name || 'Candidate'}! 👋
                        </Typography>
                        <Typography 
                          variant="h6" 
                          color="text.secondary"
                          sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                        >
                          <Circle sx={{ fontSize: 8, color: '#10B981' }} />
                          Ready for your next interview practice
                        </Typography>
                      </Box>
                    </Box>
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <Box sx={{ 
                      display: 'flex', 
                      gap: 2, 
                      justifyContent: { xs: 'flex-start', md: 'flex-end' },
                      flexWrap: 'wrap'
                    }}>
                      <Button
                        variant="outlined"
                        startIcon={<Article />}
                        sx={{
                          borderRadius: 3,
                          px: 3,
                          borderColor: alpha('#7C3AED', 0.3),
                          color: '#7C3AED',
                          '&:hover': {
                            borderColor: '#7C3AED',
                            background: alpha('#7C3AED', 0.04),
                          }
                        }}
                      >
                        Resume
                      </Button>
                    </Box>
                  </Grid>
                </Grid>
              </Box>
            </motion.div>

            {/* Stats Overview */}
            <motion.div variants={itemVariants}>
              <Grid container spacing={3} sx={{ mb: 6 }}>
                {statsCards.map((stat, index) => (
                  <Grid item xs={12} sm={6} lg={3} key={stat.title}>
                    <Card
                      sx={{
                        background: `linear-gradient(135deg, 
                          ${alpha('#FFFFFF', 0.9)} 0%, 
                          ${alpha('#F8FAFC', 0.9)} 100%)`,
                        backdropFilter: 'blur(10px)',
                        border: `1px solid ${alpha(stat.color, 0.1)}`,
                        borderRadius: 4,
                        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          transform: 'translateY(-4px)',
                          boxShadow: `0 12px 32px ${alpha(stat.color, 0.15)}`,
                        },
                        position: 'relative',
                        overflow: 'visible',
                      }}
                    >
                      <CardContent sx={{ p: 3 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                          <Box
                            sx={{
                              width: 48,
                              height: 48,
                              borderRadius: 3,
                              background: stat.gradient,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              boxShadow: `0 6px 16px ${alpha(stat.color, 0.3)}`,
                            }}
                          >
                            <stat.icon sx={{ fontSize: 24, color: 'white' }} />
                          </Box>
                          <IconButton size="small" sx={{ color: 'text.secondary' }}>
                            <MoreVert />
                          </IconButton>
                        </Box>
                        
                        <Typography variant="h3" fontWeight="bold" color="text.primary" gutterBottom>
                          {stat.value}
                        </Typography>
                        
                        <Typography variant="h6" color="text.primary" fontWeight="600" gutterBottom>
                          {stat.title}
                        </Typography>
                        
                        <Typography variant="body2" color="text.secondary">
                          {stat.description}
                        </Typography>

                        {/* Progress Indicator */}
                        <Box sx={{ mt: 2 }}>
                          <LinearProgress 
                            variant="determinate" 
                            value={75} 
                            sx={{ 
                              height: 4,
                              borderRadius: 2,
                              background: alpha(stat.color, 0.2),
                              '& .MuiLinearProgress-bar': {
                                background: stat.gradient,
                                borderRadius: 2,
                              }
                            }}
                          />
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </motion.div>

            <Grid container spacing={4}>
              {/* Left Column - Quick Actions & Recommended Interviews */}
              <Grid item xs={12} xl={8}>
                {/* Quick Actions */}
                <motion.div variants={itemVariants}>
                  <Card
                    sx={{
                      background: `linear-gradient(135deg, 
                        ${alpha('#FFFFFF', 0.95)} 0%, 
                        ${alpha('#F8FAFC', 0.95)} 100%)`,
                      backdropFilter: 'blur(10px)',
                      border: `1px solid ${alpha('#E5E7EB', 0.8)}`,
                      borderRadius: 4,
                      boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
                      mb: 4,
                    }}
                  >
                    <CardContent sx={{ p: 3 }}>
                      <Typography variant="h5" fontWeight="bold" gutterBottom sx={{ mb: 3 }}>
                        Quick Actions 🚀
                      </Typography>
                      <Grid container spacing={2}>
                        {quickActions.map((action, index) => (
                          <Grid item xs={12} sm={6} key={action.title}>
                            <Card
                              sx={{
                                cursor: 'pointer',
                                background: 'transparent',
                                border: `1px solid ${alpha(action.color, 0.2)}`,
                                borderRadius: 3,
                                transition: 'all 0.3s ease',
                                '&:hover': {
                                  transform: 'translateY(-2px)',
                                  boxShadow: `0 8px 24px ${alpha(action.color, 0.15)}`,
                                  border: `1px solid ${alpha(action.color, 0.4)}`,
                                  background: alpha(action.color, 0.03),
                                },
                              }}
                              onClick={action.action}
                            >
                              <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                  <Box
                                    sx={{
                                      width: 40,
                                      height: 40,
                                      borderRadius: 2,
                                      background: `linear-gradient(135deg, ${alpha(action.color, 0.1)}, ${alpha(action.color, 0.2)})`,
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                    }}
                                  >
                                    <action.icon sx={{ fontSize: 20, color: action.color }} />
                                  </Box>
                                  <Box>
                                    <Typography variant="subtitle1" fontWeight="600" color="text.primary">
                                      {action.title}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                      {action.description}
                                    </Typography>
                                  </Box>
                                </Box>
                              </CardContent>
                            </Card>
                          </Grid>
                        ))}
                      </Grid>
                    </CardContent>
                  </Card>
                </motion.div>

                {/* Recommended Interviews */}
                <motion.div variants={itemVariants}>
                  <Card
                    sx={{
                      background: `linear-gradient(135deg, 
                        ${alpha('#FFFFFF', 0.95)} 0%, 
                        ${alpha('#F8FAFC', 0.95)} 100%)`,
                      backdropFilter: 'blur(10px)',
                      border: `1px solid ${alpha('#E5E7EB', 0.8)}`,
                      borderRadius: 4,
                      boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
                    }}
                  >
                    <CardContent sx={{ p: 3 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
                        <Typography variant="h5" fontWeight="bold">
                          Recommended Interviews 🎯
                        </Typography>
                        <Button variant="text" color="primary">
                          View All
                        </Button>
                      </Box>

                      <Grid container spacing={3}>
                        {recommendedInterviews.map((interview) => (
                          <Grid item xs={12} md={6} lg={4} key={interview.id}>
                            <Card
                              sx={{
                                background: `linear-gradient(135deg, 
                                  ${alpha('#FFFFFF', 0.8)} 0%, 
                                  ${alpha('#F8FAFC', 0.8)} 100%)`,
                                border: `1px solid ${alpha('#E5E7EB', 0.6)}`,
                                borderRadius: 3,
                                transition: 'all 0.3s ease',
                                '&:hover': {
                                  transform: 'translateY(-4px)',
                                  boxShadow: '0 12px 32px rgba(0,0,0,0.12)',
                                },
                                position: 'relative',
                                overflow: 'hidden',
                                height: '100%',
                              }}
                            >
                              <CardContent sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
                                <Typography variant="h6" fontWeight="bold" gutterBottom>
                                  {interview.title}
                                </Typography>
                                
                                <Typography variant="body2" color="text.secondary" gutterBottom sx={{ mb: 2 }}>
                                  {interview.company} • {interview.type}
                                </Typography>

                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                                  <Chip
                                    label={interview.difficulty}
                                    size="small"
                                    variant="outlined"
                                    sx={{
                                      borderColor: interview.difficulty === 'Hard' ? '#EF4444' : 
                                                 interview.difficulty === 'Medium' ? '#F59E0B' : '#10B981',
                                      color: interview.difficulty === 'Hard' ? '#EF4444' : 
                                            interview.difficulty === 'Medium' ? '#F59E0B' : '#10B981',
                                    }}
                                  />
                                  <Chip
                                    label={interview.duration}
                                    size="small"
                                    variant="outlined"
                                  />
                                </Box>

                                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 3, flex: 1 }}>
                                  {interview.skills.map((skill) => (
                                    <Chip
                                      key={skill}
                                      label={skill}
                                      size="small"
                                      sx={{
                                        background: alpha('#7C3AED', 0.1),
                                        color: '#7C3AED',
                                        fontWeight: 500,
                                      }}
                                    />
                                  ))}
                                </Box>

                                <Button
                                  fullWidth
                                  variant="contained"
                                  startIcon={<PlayArrow />}
                                  sx={{
                                    borderRadius: 2,
                                    background: 'linear-gradient(135deg, #7C3AED, #9D6BFF)',
                                    boxShadow: '0 4px 12px rgba(123, 58, 237, 0.3)',
                                    '&:hover': {
                                      boxShadow: '0 6px 20px rgba(123, 58, 237, 0.5)',
                                    },
                                  }}
                                >
                                  Start Practice
                                </Button>
                              </CardContent>
                            </Card>
                          </Grid>
                        ))}
                      </Grid>
                    </CardContent>
                  </Card>
                </motion.div>
              </Grid>

              {/* Right Column - Skills & Activity */}
              <Grid item xs={12} xl={4}>
                {/* Skills Progress */}
                <motion.div variants={itemVariants}>
                  <Card
                    sx={{
                      background: `linear-gradient(135deg, 
                        ${alpha('#FFFFFF', 0.95)} 0%, 
                        ${alpha('#F8FAFC', 0.95)} 100%)`,
                      backdropFilter: 'blur(10px)',
                      border: `1px solid ${alpha('#E5E7EB', 0.8)}`,
                      borderRadius: 4,
                      boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
                      mb: 4,
                    }}
                  >
                    <CardContent sx={{ p: 3 }}>
                      <Typography variant="h5" fontWeight="bold" gutterBottom sx={{ mb: 3 }}>
                        Skills Progress 📊
                      </Typography>

                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        {Object.entries(skillStats).map(([skill, score]) => (
                          <Box key={skill}>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                              <Typography variant="body2" fontWeight="500">
                                {skill}
                              </Typography>
                              <Typography variant="body2" fontWeight="600" color="primary">
                                {score}%
                              </Typography>
                            </Box>
                            <LinearProgress 
                              variant="determinate" 
                              value={score} 
                              sx={{ 
                                height: 6,
                                borderRadius: 3,
                                background: alpha('#7C3AED', 0.1),
                                '& .MuiLinearProgress-bar': {
                                  background: 'linear-gradient(135deg, #7C3AED, #9D6BFF)',
                                  borderRadius: 3,
                                }
                              }}
                            />
                          </Box>
                        ))}
                      </Box>

                      <Button
                        fullWidth
                        variant="outlined"
                        sx={{ mt: 3, borderRadius: 2 }}
                      >
                        View Detailed Report
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>

                {/* Recent Activity */}
                <motion.div variants={itemVariants}>
                  <Card
                    sx={{
                      background: `linear-gradient(135deg, 
                        ${alpha('#FFFFFF', 0.95)} 0%, 
                        ${alpha('#F8FAFC', 0.95)} 100%)`,
                      backdropFilter: 'blur(10px)',
                      border: `1px solid ${alpha('#E5E7EB', 0.8)}`,
                      borderRadius: 4,
                      boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
                    }}
                  >
                    <CardContent sx={{ p: 3 }}>
                      <Typography variant="h5" fontWeight="bold" gutterBottom sx={{ mb: 3 }}>
                        Recent Activity 📈
                      </Typography>

                      <List sx={{ p: 0 }}>
                        {recentActivity.map((activity, index) => (
                          <Box key={activity.id}>
                            <ListItem sx={{ px: 0, py: 2 }}>
                              <ListItemIcon sx={{ minWidth: 40 }}>
                                <Box
                                  sx={{
                                    width: 32,
                                    height: 32,
                                    borderRadius: 2,
                                    background: activity.type === 'interview' ? 
                                      'linear-gradient(135deg, #7C3AED, #9D6BFF)' :
                                      activity.type === 'skill' ?
                                      'linear-gradient(135deg, #10B981, #34D399)' :
                                      'linear-gradient(135deg, #F59E0B, #FBBF24)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                  }}
                                >
                                  {activity.type === 'interview' && <VideoCall sx={{ fontSize: 18, color: 'white' }} />}
                                  {activity.type === 'skill' && <TrendingUp sx={{ fontSize: 18, color: 'white' }} />}
                                  {activity.type === 'achievement' && <EmojiEvents sx={{ fontSize: 18, color: 'white' }} />}
                                </Box>
                              </ListItemIcon>
                              <ListItemText
                                primary={
                                  <Typography variant="body1" fontWeight="500">
                                    {activity.title}
                                  </Typography>
                                }
                                secondary={
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                                      <Typography variant="body2" color="text.secondary">
                                        {activity.time}
                                      </Typography>
                                      {activity.score && (
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                          <Star sx={{ fontSize: 16, color: '#F59E0B' }} />
                                          <Typography variant="body2" fontWeight="600">
                                            {activity.score}
                                          </Typography>
                                        </Box>
                                      )}
                                      {activity.improvement && (
                                        <Chip
                                          label={activity.improvement}
                                          size="small"
                                          sx={{
                                            background: alpha('#10B981', 0.1),
                                            color: '#10B981',
                                            fontWeight: 'bold',
                                            fontSize: '0.7rem',
                                          }}
                                        />
                                      )}
                                  </Box>
                                }
                              />
                            </ListItem>
                            {index < recentActivity.length - 1 && (
                              <Divider sx={{ opacity: 0.3 }} />
                            )}
                          </Box>
                        ))}
                      </List>
                    </CardContent>
                  </Card>
                </motion.div>
              </Grid>
            </Grid>
          </motion.div>
        </Container>
      </Box>
    </Box>
  );
}