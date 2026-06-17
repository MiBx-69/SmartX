import { useEffect, lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/store/auth';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AppShell } from '@/components/layout/AppShell';
import { AdminRoute } from '@/admin/AdminRoute';

// Auth pages — eagerly loaded (first thing every user sees).
import Login from '@/pages/Login';
import Register from '@/pages/Register';

// All other pages are lazy-loaded so they ship as separate chunks.
const Dashboard     = lazy(() => import('@/pages/Dashboard'));
const Plans         = lazy(() => import('@/pages/Plans'));
const Profile       = lazy(() => import('@/pages/Profile'));
const Notifications = lazy(() => import('@/pages/Notifications'));
const Referral      = lazy(() => import('@/pages/Referral'));
const Deposit       = lazy(() => import('@/pages/Deposit'));
const Withdraw      = lazy(() => import('@/pages/Withdraw'));
const History       = lazy(() => import('@/pages/History'));
const Earnings      = lazy(() => import('@/pages/Earnings'));
const Spin          = lazy(() => import('@/pages/Spin'));
const AboutUs       = lazy(() => import('@/pages/AboutUs'));
const ComingSoon    = lazy(() => import('@/pages/ComingSoon'));
const Legal         = lazy(() => import('@/pages/Legal'));

// Admin area — separate chunk.
const AdminLayout        = lazy(() => import('@/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })));
const AdminDashboard     = lazy(() => import('@/admin/pages/AdminDashboard'));
const AdminUsers         = lazy(() => import('@/admin/pages/AdminUsers'));
const AdminPlans         = lazy(() => import('@/admin/pages/AdminPlans'));
const AdminApprovals     = lazy(() => import('@/admin/pages/AdminApprovals'));
const AdminAnalytics     = lazy(() => import('@/admin/pages/AdminAnalytics'));
const AdminConfig        = lazy(() => import('@/admin/pages/AdminConfig'));
const AdminSpin          = lazy(() => import('@/admin/pages/AdminSpin'));
const AdminNotifications = lazy(() => import('@/admin/pages/AdminNotifications'));
const AdminAudit         = lazy(() => import('@/admin/pages/AdminAudit'));

function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Loader2 className="h-7 w-7 animate-spin text-primary" />
    </div>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  );
}

function Admin({ children }: { children: ReactNode }) {
  return (
    <AdminRoute>
      <AdminLayout>{children}</AdminLayout>
    </AdminRoute>
  );
}

export default function App() {
  const bootstrap = useAuth((s) => s.bootstrap);
  const { t } = useTranslation();

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  return (
    <BrowserRouter>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/"              element={<Navigate to="/login" replace />} />
          <Route path="/login"         element={<Login />} />
          <Route path="/register"      element={<Register />} />
          <Route path="/legal/:slug"   element={<Legal />} />

          <Route path="/dashboard"     element={<Shell><Dashboard /></Shell>} />
          <Route path="/plans"         element={<Shell><Plans /></Shell>} />
          <Route path="/profile"       element={<Shell><Profile /></Shell>} />
          <Route path="/notifications" element={<Shell><Notifications /></Shell>} />
          <Route path="/referral"      element={<Shell><Referral /></Shell>} />
          <Route path="/deposit"       element={<Shell><Deposit /></Shell>} />
          <Route path="/withdraw"      element={<Shell><Withdraw /></Shell>} />
          <Route path="/history"       element={<Shell><History /></Shell>} />
          <Route path="/earnings"      element={<Shell><Earnings /></Shell>} />
          <Route path="/spin"          element={<Shell><Spin /></Shell>} />
          <Route path="/about"         element={<Shell><AboutUs /></Shell>} />
          <Route path="/support"       element={<Shell><ComingSoon title={t('profile.support')} /></Shell>} />

          <Route path="/admin"               element={<Admin><AdminDashboard /></Admin>} />
          <Route path="/admin/users"         element={<Admin><AdminUsers /></Admin>} />
          <Route path="/admin/plans"         element={<Admin><AdminPlans /></Admin>} />
          <Route path="/admin/approvals"     element={<Admin><AdminApprovals /></Admin>} />
          <Route path="/admin/analytics"     element={<Admin><AdminAnalytics /></Admin>} />
          <Route path="/admin/config"        element={<Admin><AdminConfig /></Admin>} />
          <Route path="/admin/spin"          element={<Admin><AdminSpin /></Admin>} />
          <Route path="/admin/notifications" element={<Admin><AdminNotifications /></Admin>} />
          <Route path="/admin/audit"         element={<Admin><AdminAudit /></Admin>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
