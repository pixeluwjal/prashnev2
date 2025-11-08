// components/Sidebar.tsx
'use client';
import { useState, useEffect } from 'react';
import {
  Box,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Avatar,
  Typography,
  Chip,
  IconButton,
  Tooltip,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  Dashboard,
  People,
  Description,
  AutoAwesome,
  VideoCall,
  Analytics,
  Logout,
  Menu,
  Close,
  Person,
  Upload,
  Add,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';

const menuItems = [
  { id: 'dashboard', label: 'Dashboard', icon: Dashboard, color: '#7C3AED' },
  { id: 'candidates', label: 'Upload Resume', icon: Upload, color: '#06B6D4' },
  { id: 'candidates-management', label: 'Candidates Management', icon: People, color: '#10B981' },
  { id: 'jd-management', label: 'JD Management', icon: Description, color: '#10B981' },
  { id: 'create-interview', label: 'Create Interview', icon: Add, color: '#8B5CF6' },
  { id: 'matching', label: 'Resume Matching', icon: AutoAwesome, color: '#F59E0B' },
  { id: 'interviews', label: 'Interviews', icon: VideoCall, color: '#EF4444' },
  { id: 'analytics', label: 'Recordings', icon: VideoCall, color: '#6B7280' },
];

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  hrData: any;
}

export default function Sidebar({ 
  activeTab, 
  setActiveTab, 
  sidebarOpen, 
  setSidebarOpen,
  hrData, 
}: SidebarProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const handleLogout = async () => {
    try {
      await signOut(auth);
      // Redirect to login page or handle post-logout logic
      window.location.href = '/login';
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleTabClick = (tabId: string) => {
    setActiveTab(tabId);
    if (isMobile) {
      setSidebarOpen(false);
    }
  };

  const handleSidebarToggle = () => {
    setSidebarOpen(!sidebarOpen);
  };

  // Close sidebar on mobile when route changes
  useEffect(() => {
    if (isMobile) {
      setSidebarOpen(false);
    }
  }, [activeTab, isMobile, setSidebarOpen]);

  const drawerContent = (
    <Box sx={{ 
      display: 'flex', 
      flexDirection: 'column', 
      height: '100%',
      background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
    }}>
      {/* Header */}
      <Box sx={{ p: 2, borderBottom: '1px solid rgba(255,255,255,0.1)', flexShrink: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          {sidebarOpen ? (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Typography variant="h6" fontWeight="bold" sx={{ color: 'white' }}>
                AI Interview
              </Typography>
              <Chip
                label="HR Dashboard"
                size="small"
                sx={{
                  background: 'linear-gradient(135deg, #7C3AED 0%, #06B6D4 100%)',
                  color: 'white',
                  fontSize: '0.7rem',
                  height: 20,
                  mt: 0.5,
                }}
              />
            </motion.div>
          ) : (
            <Typography variant="h6" fontWeight="bold" sx={{ color: 'white' }}>
              AI
            </Typography>
          )}
          <IconButton
            onClick={handleSidebarToggle}
            sx={{ color: 'white' }}
            size="small"
          >
            {sidebarOpen ? <Close /> : <Menu />}
          </IconButton>
        </Box>

        {/* User Info */}
        {sidebarOpen && hrData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar
                src={hrData.companyLogo}
                sx={{
                  width: 40,
                  height: 40,
                  border: '2px solid rgba(124, 58, 237, 0.5)',
                }}
              >
                <Person />
              </Avatar>
              <Box>
                <Typography variant="body1" fontWeight="500" sx={{ color: 'white' }}>
                  {hrData.fullName}
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                  {hrData.designation}
                </Typography>
              </Box>
            </Box>
          </motion.div>
        )}
      </Box>

      {/* Menu Items - This will grow and take available space */}
      <Box sx={{ flex: 1, overflow: 'auto', py: 1 }}>
        <List sx={{ p: 1 }}>
          {menuItems.map((item) => {
            const isActive = activeTab === item.id;
            const IconComponent = item.icon;

            if (sidebarOpen) {
              return (
                <ListItem key={item.id} disablePadding sx={{ mb: 0.5 }}>
                  <ListItemButton
                    onClick={() => handleTabClick(item.id)}
                    sx={{
                      borderRadius: 2,
                      background: isActive
                        ? `linear-gradient(135deg, ${item.color}33 0%, ${item.color}66 100%)`
                        : 'transparent',
                      border: isActive ? `1px solid ${item.color}66` : '1px solid transparent',
                      '&:hover': {
                        background: `linear-gradient(135deg, ${item.color}22 0%, ${item.color}44 100%)`,
                        border: `1px solid ${item.color}33`,
                      },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 40 }}>
                      <IconComponent sx={{ color: isActive ? item.color : 'rgba(255,255,255,0.7)' }} />
                    </ListItemIcon>
                    <ListItemText
                      primary={item.label}
                      sx={{
                        '& .MuiTypography-root': {
                          color: isActive ? item.color : 'rgba(255,255,255,0.9)',
                          fontWeight: isActive ? 600 : 400,
                        },
                      }}
                    />
                  </ListItemButton>
                </ListItem>
              );
            } else {
              return (
                <Tooltip key={item.id} title={item.label} placement="right" arrow>
                  <ListItem disablePadding sx={{ mb: 0.5 }}>
                    <ListItemButton
                      onClick={() => handleTabClick(item.id)}
                      sx={{
                        borderRadius: 2,
                        justifyContent: 'center',
                        px: 1.5,
                        background: isActive
                          ? `linear-gradient(135deg, ${item.color}33 0%, ${item.color}66 100%)`
                          : 'transparent',
                        border: isActive ? `1px solid ${item.color}66` : '1px solid transparent',
                        '&:hover': {
                          background: `linear-gradient(135deg, ${item.color}22 0%, ${item.color}44 100%)`,
                          border: `1px solid ${item.color}33`,
                        },
                      }}
                    >
                      <ListItemIcon sx={{ minWidth: 'auto', justifyContent: 'center' }}>
                        <IconComponent sx={{ color: isActive ? item.color : 'rgba(255,255,255,0.7)' }} />
                      </ListItemIcon>
                    </ListItemButton>
                  </ListItem>
                </Tooltip>
              );
            }
          })}
        </List>
      </Box>

      {/* Logout Button - Fixed at bottom */}
      <Box sx={{ p: 2, flexShrink: 0 }}>
        {sidebarOpen ? (
          <ListItemButton
            onClick={handleLogout}
            sx={{
              borderRadius: 2,
              background: 'linear-gradient(135deg, #EF444433 0%, #DC262666 100%)',
              border: '1px solid #EF444466',
              '&:hover': {
                background: 'linear-gradient(135deg, #EF444444 0%, #DC262677 100%)',
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 40 }}>
              <Logout sx={{ color: '#EF4444' }} />
            </ListItemIcon>
            <ListItemText
              primary="Logout"
              sx={{
                '& .MuiTypography-root': {
                  color: '#EF4444',
                  fontWeight: 600,
                },
              }}
            />
          </ListItemButton>
        ) : (
          <Tooltip title="Logout" placement="right" arrow>
            <ListItemButton
              onClick={handleLogout}
              sx={{
                borderRadius: 2,
                justifyContent: 'center',
                px: 1.5,
                background: 'linear-gradient(135deg, #EF444433 0%, #DC262666 100%)',
                border: '1px solid #EF444466',
                '&:hover': {
                  background: 'linear-gradient(135deg, #EF444444 0%, #DC262677 100%)',
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 'auto', justifyContent: 'center' }}>
                <Logout sx={{ color: '#EF4444' }} />
              </ListItemIcon>
            </ListItemButton>
          </Tooltip>
        )}
      </Box>
    </Box>
  );

  return (
    <>
      {/* Mobile Drawer */}
      {isMobile ? (
        <Drawer
          variant="temporary"
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            '& .MuiDrawer-paper': {
              width: 280,
              background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
              border: 'none',
              color: 'white',
            },
          }}
        >
          {drawerContent}
        </Drawer>
      ) : (
        /* Desktop Sidebar - Fixed positioning */
        <Box
          sx={{
            width: sidebarOpen ? 280 : 80,
            flexShrink: 0,
            transition: 'width 0.3s ease',
            position: 'fixed',
            left: 0,
            top: 0,
            height: '100vh',
            zIndex: theme.zIndex.drawer,
          }}
        >
          <Drawer
            variant="permanent"
            sx={{
              width: '100%',
              height: '100%',
              '& .MuiDrawer-paper': {
                width: '100%',
                height: '100%',
                background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
                border: 'none',
                color: 'white',
                position: 'relative',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              },
            }}
          >
            {drawerContent}
          </Drawer>
        </Box>
      )}
    </>
  );
}