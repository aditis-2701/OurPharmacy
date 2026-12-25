import React, { Suspense, lazy, useEffect, useState, useCallback } from 'react';
import { AuthProvider, useAuth } from '@/src/contexts/AuthContext';
import { ToastProvider } from '@/src/contexts/ToastContext';
import { ErrorBoundary } from '@/src/components/common/ErrorBoundary';
import { PageLoader } from '@/src/components/common/Skeletons';
import { PharmacyWebsite } from '@/src/components/store/PharmacyWebsite';
import { LanguageProvider } from '@/src/contexts/LanguageContext';
import type { AppView } from '@/src/types/pharma';

const LoginView = lazy(() =>
  import('@/src/components/auth/LoginView').then((m) => ({ default: m.LoginView }))
);
const AdminDashboard = lazy(() =>
  import('@/src/components/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);

// Route parsed from pathname (/admin, /admin/login) or search params (?view=admin, ?view=login)
function parseView(): AppView {
  const path = window.location.pathname.toLowerCase();
  if (path.includes('/admin/login') || path.includes('/login')) return 'login';
  if (path.includes('/admin')) return 'admin';

  const params = new URLSearchParams(window.location.search);
  const view = params.get('view');
  if (view === 'admin') return 'admin';
  if (view === 'login') return 'login';
  return 'website';
}

function buildUrl(view: AppView): string {
  if (view === 'website') return '/';
  if (view === 'admin') return '/admin';
  if (view === 'login') return '/admin/login';
  return '/';
}

function AppRouter() {
  const { authReady, firebaseUser, isStoreAdmin } = useAuth();
  const [view, setView] = useState<AppView>(() => parseView());

  const navigate = useCallback((next: AppView) => {
    window.history.pushState({}, '', buildUrl(next));
    setView(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPop = () => setView(parseView());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  if (view === 'website') {
    return <PharmacyWebsite onAdminLogin={() => navigate('login')} />;
  }

  if (!authReady) {
    return <PageLoader label="Verifying cloud session…" />;
  }

  if (view === 'login') {
    return (
      <Suspense fallback={<PageLoader label="Opening owner login…" />}>
        <LoginView
          onBack={() => navigate('website')}
          onSuccess={() => navigate('admin')}
        />
      </Suspense>
    );
  }

  if (view === 'admin') {
    if (!firebaseUser || !isStoreAdmin) {
      return (
        <Suspense fallback={<PageLoader label="Opening owner login…" />}>
          <LoginView
            onBack={() => navigate('website')}
            onSuccess={() => navigate('admin')}
          />
        </Suspense>
      );
    }
    return (
      <Suspense fallback={<PageLoader label="Loading store dashboard…" />}>
        <AdminDashboard onBackToWebsite={() => navigate('website')} />
      </Suspense>
    );
  }

  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <LanguageProvider>
            <AppRouter />
          </LanguageProvider>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
