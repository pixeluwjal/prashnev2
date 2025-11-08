// components/Dashboard/DashboardSidebar.jsx
'use client';
import { useState } from 'react';
import {
  Drawer,
  Box,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemButton,
  Typography,
  Avatar,
  Divider,
  useTheme,
  useMediaQuery,
  alpha,
} from '@mui/material';
import {
  Dashboard,
  VideoCall,
  Assessment,
  School,
  EmojiEvents,
  Settings,
  Help,
  Logout,
} from '@mui/icons-material';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';

const drawerWidth = 280;

const menuItems = [
  { text: 'Dashboard', icon: Dashboard, path: '/dashboard/candidate' },
  { text: 'Interviews', icon: VideoCall, path: '/interviews' },
  { text: 'Analytics', icon: Assessment, path: '/analytics' },
  { text: 'Learning', icon: School, path: '/learning' },
  { text: 'Achievements', icon: EmojiEvents, path: '/achievements' },
  { text: 'Settings', icon: Settings, path: '/settings' },
  { text: 'Help & Support', icon: Help, path: '/help' },
];

export default function DashboardSidebar({ mobileOpen, onDrawerToggle, userData }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { signOut } = useAuthStore();
  const router = useRouter();
  const [selectedIndex, setSelectedIndex] = useState(0);

  const handleLogout = async () => {
    await signOut();
    router.push('/login');
  };

  const handleMenuClick = (index, path) => {
    setSelectedIndex(index);
    router.push(path);
    if (isMobile) {
      onDrawerToggle();
    }
  };

  const drawer = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Logo and User Info */}
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography
          variant="h4"
          fontWeight="bold"
          sx={{
            background: 'linear-gradient(135deg, #7C3AED 0%, #9D6BFF 100%)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            color: 'transparent',
            mb: 2,
          }}
        >
          Prashne
        </Typography>
        
        <Avatar
          sx={{
            width: 80,
            height: 80,
            margin: '0 auto 16px',
            border: `3px solid ${alpha('#7C3AED', 0.2)}`,
            background: 'linear-gradient(135deg, #7C3AED, #9D6BFF)',
          }}
          src={userData?.profileImage}
        />
        
        <Typography variant="h6" fontWeight="600" color="text.primary" gutterBottom>
          {userData?.name || 'Candidate'}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {userData?.role === 'candidate' ? 'Candidate' : 'HR Professional'}
        </Typography>
      </Box>

      <Divider />

      {/* Navigation Menu */}
      <List sx={{ flex: 1, p: 2 }}>
        {menuItems.map((item, index) => (
          <ListItem key={item.text} disablePadding sx={{ mb: 1 }}>
            <ListItemButton
              selected={selectedIndex === index}
              onClick={() => handleMenuClick(index, item.path)}
              sx={{
                borderRadius: 2,
                '&.Mui-selected': {
                  background: `linear-gradient(135deg, ${alpha('#7C3AED', 0.1)}, ${alpha('#9D6BFF', 0.1)})`,
                  border: `1px solid ${alpha('#7C3AED', 0.2)}`,
                  '&:hover': {
                    background: `linear-gradient(135deg, ${alpha('#7C3AED', 0.15)}, ${alpha('#9D6BFF', 0.15)})`,
                  },
                },
                '&:hover': {
                  background: alpha('#7C3AED', 0.05),
                },
              }}
            >
              <ListItemIcon>
                <item.icon 
                  sx={{ 
                    color: selectedIndex === index ? '#7C3AED' : 'text.secondary' 
                  }} 
                />
              </ListItemIcon>
              <ListItemText 
                primary={item.text}
                primaryTypographyProps={{
                  fontWeight: selectedIndex === index ? 600 : 400,
                  color: selectedIndex === index ? '#7C3AED' : 'text.primary',
                }}
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>

      {/* Logout Button */}
      <Box sx={{ p: 2 }}>
        <ListItemButton
          onClick={handleLogout}
          sx={{
            borderRadius: 2,
            color: 'error.main',
            '&:hover': {
              background: alpha('#EF4444', 0.05),
            },
          }}
        >
          <ListItemIcon>
            <Logout sx={{ color: 'error.main' }} />
          </ListItemIcon>
          <ListItemText 
            primary="Logout"
            primaryTypographyProps={{ fontWeight: 600 }}
          />
        </ListItemButton>
      </Box>
    </Box>
  );

  return (
    <Box
      component="nav"
      sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
    >
      {/* Mobile Drawer */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onDrawerToggle}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': { 
            boxSizing: 'border-box', 
            width: drawerWidth,
            background: `linear-gradient(135deg, 
              ${alpha('#FFFFFF', 0.95)} 0%, 
              ${alpha('#F8FAFC', 0.95)} 100%)`,
            backdropFilter: 'blur(20px)',
          },
        }}
      >
        {drawer}
      </Drawer>

      {/* Desktop Drawer */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', md: 'block' },
          '& .MuiDrawer-paper': { 
            boxSizing: 'border-box', 
            width: drawerWidth,
            background: `linear-gradient(135deg, 
              ${alpha('#FFFFFF', 0.95)} 0%, 
              ${alpha('#F8FAFC', 0.95)} 100%)`,
            backdropFilter: 'blur(20px)',
            borderRight: `1px solid ${alpha('#E5E7EB', 0.3)}`,
          },
        }}
        open
      >
        {drawer}
      </Drawer>
    </Box>
  );
}