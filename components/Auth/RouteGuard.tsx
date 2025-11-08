// components/Auth/RouteGuard.tsx
'use client';
import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { Box, CircularProgress, Typography } from '@mui/material';
import { ReactNode } from 'react';

const publicRoutes = ['/login', '/signup', '/forgot-password'];
const authRoutes = ['/login', '/signup', '/forgot-password'];

interface RouteGuardProps {
  children: ReactNode;
}

export default function RouteGuard({ children }: RouteGuardProps) {
  const { user, userData, loading, checkAuthState } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const unsubscribe = checkAuthState();
    return unsubscribe;
  }, [checkAuthState]);

  useEffect(() => {
    if (!loading) {
      if (!user && !publicRoutes.includes(pathname)) {
        router.push('/login');
        return;
      }
      
      if (user && !userData?.isOnboarded && pathname !== '/role-selection' && !pathname.startsWith('/onboarding/')) {
        router.push('/role-selection');
        return;
      }
      
      if (user && userData?.isOnboarded && authRoutes.includes(pathname)) {
        const redirectPath = userData.role === 'hr' ? '/dashboard/hr' : '/dashboard/candidate';
        router.push(redirectPath);
        return;
      }
      
      if (user && !userData?.role && pathname !== '/role-selection') {
        router.push('/role-selection');
        return;
      }
    }
  }, [user, userData, loading, pathname, router]);

  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        <CircularProgress size={60} />
        <Typography variant="h6" color="text.secondary">
          Loading...
        </Typography>
      </Box>
    );
  }

  return <>{children}</>;
}