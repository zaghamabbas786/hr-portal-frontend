'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [redirected, setRedirected] = useState(false);

  useEffect(() => {
    // ONLY redirect if we're on the root path "/" - don't interfere with other routes
    if (!loading && !redirected && pathname === '/') {
      setRedirected(true);
      if (user) {
        router.replace('/dashboard');
      } else {
        router.replace('/auth/login');
      }
    }
  }, [user, loading, router, redirected, pathname]);

  // Don't render anything if we're not on the root path
  if (pathname !== '/') {
    return null;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">HR Ticket System</h1>
        <p className="text-gray-600 mb-6">Redirecting...</p>
        <LoadingSpinner />
      </div>
    </div>
  );
}