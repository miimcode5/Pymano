import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminShell } from '@/components/layout/AdminShell';
import { AppShell } from '@/components/layout/AppShell';
import { RequireAdmin, RequireAuth } from '@/components/layout/guards';
import { ToastProvider } from '@/components/ui/feedback';
import { AuthProvider } from '@/context/AuthContext';
import { NotificationProvider } from '@/context/NotificationContext';
import AdminContracts from '@/pages/admin/AdminContracts';
import AdminLogin from '@/pages/admin/AdminLogin';
import AdminNotifications from '@/pages/admin/AdminNotifications';
import AdminOverview from '@/pages/admin/AdminOverview';
import AdminSettings from '@/pages/admin/AdminSettings';
import AdminUsers from '@/pages/admin/AdminUsers';
import AdminVerifications from '@/pages/admin/AdminVerifications';
import Auth from '@/pages/Auth';
import ContractDetail from '@/pages/ContractDetail';
import ContractNew from '@/pages/ContractNew';
import ContractPrint from '@/pages/ContractPrint';
import Contracts from '@/pages/Contracts';
import Dashboard from '@/pages/Dashboard';
import Invite from '@/pages/Invite';
import Landing from '@/pages/Landing';
import NotFound from '@/pages/NotFound';
import Onboarding from '@/pages/Onboarding';
import Profile from '@/pages/Profile';
import Verification from '@/pages/Verification';

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <NotificationProvider>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/invite/:token" element={<Invite />} />
            <Route path="/admin/login" element={<AdminLogin />} />

            <Route
              path="/onboarding"
              element={
                <RequireAuth>
                  <Onboarding />
                </RequireAuth>
              }
            />

            <Route
              element={
                <RequireAuth>
                  <AppShell />
                </RequireAuth>
              }
            >
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/contracts" element={<Contracts />} />
              <Route path="/contracts/new" element={<ContractNew />} />
              <Route path="/contracts/:id" element={<ContractDetail />} />
              <Route path="/verification" element={<Verification />} />
              <Route path="/profile" element={<Profile />} />
            </Route>

            <Route
              path="/contracts/:id/print"
              element={
                <RequireAuth>
                  <ContractPrint />
                </RequireAuth>
              }
            />

            <Route
              path="/admin"
              element={
                <RequireAdmin>
                  <AdminShell />
                </RequireAdmin>
              }
            >
              <Route index element={<AdminOverview />} />
              <Route path="verifications" element={<AdminVerifications />} />
              <Route path="notifications" element={<AdminNotifications />} />
              <Route path="contracts" element={<AdminContracts />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>

            <Route path="/home" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </NotificationProvider>
      </ToastProvider>
    </AuthProvider>
  );
}
