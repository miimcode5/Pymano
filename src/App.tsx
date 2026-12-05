import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/Shell'
import { RedirectIfAuthed, RequireAuth } from './components/guards'
import { Spinner, Toaster } from './components/ui'

const Landing = lazy(() => import('./pages/Landing'))
const Login = lazy(() => import('./pages/auth/Login'))
const Register = lazy(() => import('./pages/auth/Register'))
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'))
const VerifyEmail = lazy(() => import('./pages/auth/VerifyEmail'))
const OnboardingIdentity = lazy(() => import('./pages/OnboardingIdentity'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Contracts = lazy(() => import('./pages/contracts/Contracts'))
const NewContract = lazy(() => import('./pages/contracts/NewContract'))
const ContractDetail = lazy(() => import('./pages/contracts/ContractDetail'))
const ContractReview = lazy(() => import('./pages/contracts/ContractReview'))
const ContractPrint = lazy(() => import('./pages/contracts/ContractPrint'))
const VerificationIntro = lazy(() => import('./pages/verification/VerificationIntro'))
const VerificationDocument = lazy(() => import('./pages/verification/VerificationDocument'))
const VerificationVideo = lazy(() => import('./pages/verification/VerificationVideo'))
const VerificationStatus = lazy(() => import('./pages/verification/VerificationStatus'))
const InviteLanding = lazy(() => import('./pages/InviteLanding'))
const Notifications = lazy(() => import('./pages/Notifications'))
const Profile = lazy(() => import('./pages/Profile'))
const Settings = lazy(() => import('./pages/Settings'))
const AdminOverview = lazy(() => import('./pages/admin/AdminOverview'))
const AdminVerifications = lazy(() => import('./pages/admin/AdminVerifications'))
const AdminVerificationDetail = lazy(() => import('./pages/admin/AdminVerificationDetail'))
const AdminContracts = lazy(() => import('./pages/admin/AdminContracts'))
const AdminTemplates = lazy(() => import('./pages/admin/AdminTemplates'))
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'))
const AdminNotifications = lazy(() => import('./pages/admin/AdminNotifications'))
const AdminAuditLogs = lazy(() => import('./pages/admin/AdminAuditLogs'))
const AdminPermissions = lazy(() => import('./pages/admin/AdminPermissions'))
const NotFound = lazy(() => import('./pages/NotFound'))

export default function App() {
  return (
    <>
      <Suspense
        fallback={
          <div className="flex min-h-dvh items-center justify-center">
            <Spinner label="در حال بارگذاری…" />
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<Landing />} />

          <Route
            path="/auth/login"
            element={
              <RedirectIfAuthed>
                <Login />
              </RedirectIfAuthed>
            }
          />
          <Route
            path="/auth/register"
            element={
              <RedirectIfAuthed>
                <Register />
              </RedirectIfAuthed>
            }
          />
          <Route path="/auth/forgot-password" element={<ForgotPassword />} />
          <Route path="/auth/verify" element={<VerifyEmail />} />
          <Route path="/invite/:token" element={<InviteLanding />} />

          <Route element={<RequireAuth />}>
            <Route element={<AppShell />}>
              <Route path="/onboarding/identity" element={<OnboardingIdentity />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/contracts" element={<Contracts />} />
              <Route path="/contracts/new" element={<NewContract />} />
              <Route path="/contracts/:id" element={<ContractDetail />} />
              <Route path="/contracts/:id/review" element={<ContractReview />} />
              <Route path="/verification" element={<VerificationIntro />} />
              <Route path="/verification/document" element={<VerificationDocument />} />
              <Route path="/verification/video" element={<VerificationVideo />} />
              <Route path="/verification/status" element={<VerificationStatus />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Route>

          <Route path="/contracts/:id/print" element={<ContractPrint />} />

          <Route element={<RequireAuth adminOnly />}>
            <Route element={<AppShell admin />}>
              <Route path="/admin" element={<AdminOverview />} />
              <Route path="/admin/verifications" element={<AdminVerifications />} />
              <Route path="/admin/verifications/:id" element={<AdminVerificationDetail />} />
              <Route path="/admin/contracts" element={<AdminContracts />} />
              <Route path="/admin/templates" element={<AdminTemplates />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/notifications" element={<AdminNotifications />} />
              <Route path="/admin/audit-logs" element={<AdminAuditLogs />} />
              <Route path="/admin/permissions" element={<AdminPermissions />} />
            </Route>
          </Route>

          <Route path="/index.html" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <Toaster />
    </>
  )
}
