// components/AuthGuard.tsx
'use client';
import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';

const publicRoutes = ['/login', '/signup', '/forgot-password', '/'];
const roleSelectionRoute = '/role-selection';

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, userData, loading, hasCheckedAuth } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!hasCheckedAuth || loading) return;

    // User is not authenticated and trying to access protected route
    if (!user && !publicRoutes.includes(pathname)) {
      router.push('/login');
      return;
    }

    // User is authenticated
    if (user && userData) {
      // If user hasn't completed role selection and is not on role selection page
      if (!userData.hasCompletedRoleSelection && pathname !== roleSelectionRoute) {
        router.push(roleSelectionRoute);
        return;
      }

      // If user has completed role selection but is on role selection page, redirect to appropriate page
      if (userData.hasCompletedRoleSelection && pathname === roleSelectionRoute) {
        if (userData.isOnboarded) {
          router.push(userData.role === 'candidate' ? '/dashboard/candidate' : '/dashboard/hr');
        } else {
          router.push(userData.role === 'candidate' ? '/onboarding/candidate' : '/onboarding/hr');
        }
        return;
      }

      // If user is on public route but should be redirected to dashboard/onboarding
      if (publicRoutes.includes(pathname) && userData.hasCompletedRoleSelection) {
        if (userData.isOnboarded) {
          router.push(userData.role === 'candidate' ? '/dashboard/candidate' : '/dashboard/hr');
        } else {
          router.push(userData.role === 'candidate' ? '/onboarding/candidate' : '/onboarding/hr');
        }
        return;
      }

      // If user hasn't completed onboarding but is trying to access dashboard
      if (!userData.isOnboarded && pathname.startsWith('/dashboard')) {
        router.push(userData.role === 'candidate' ? '/onboarding/candidate' : '/onboarding/hr');
        return;
      }

      // If user has completed onboarding but is trying to access onboarding
      if (userData.isOnboarded && pathname.startsWith('/onboarding')) {
        router.push(userData.role === 'candidate' ? '/dashboard/candidate' : '/dashboard/hr');
        return;
      }
    }
  }, [user, userData, loading, hasCheckedAuth, pathname, router]);

  // Show loading spinner while checking auth state
  if (loading || !hasCheckedAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return <>{children}</>;
}