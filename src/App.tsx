import React, { useState, useEffect } from 'react';
import { Navbar } from '@/components/common/Navbar';
import { Footer } from '@/components/common/Footer';
import { AuthModal } from '@/components/auth/AuthModal';
import { HomePage } from '@/pages/HomePage';
import { DashboardPage } from '@/pages/DashboardPage';
import { ContractsPage } from '@/pages/ContractsPage';
import { ContractCreatePage } from '@/pages/ContractCreatePage';
import { ContractDetailPage } from '@/pages/ContractDetailPage';
import { VerificationPage } from '@/pages/VerificationPage';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { InvitePage } from '@/pages/InvitePage';
import { ProfilePage } from '@/pages/ProfilePage';
import { LocalStorageService } from '@/services/storage';
import { 
  UserProfile, 
  IdentityProfile, 
  ContractData, 
  VerificationRequest, 
  NotificationItem, 
  ContractTemplate 
} from '@/types';

export const App: React.FC = () => {
  // App State initialized from LocalStorageService
  const [currentUser, setCurrentUser] = useState<UserProfile>(() => LocalStorageService.getCurrentUser());
  const [identityProfile, setIdentityProfile] = useState<IdentityProfile>(() => LocalStorageService.getIdentityProfile());
  const [contracts, setContracts] = useState<ContractData[]>(() => LocalStorageService.getContracts());
  const [verifications, setVerifications] = useState<VerificationRequest[]>(() => LocalStorageService.getVerifications());
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => LocalStorageService.getNotifications());
  const [templates, setTemplates] = useState<ContractTemplate[]>(() => LocalStorageService.getTemplates());

  // Routing and active view state
  const [currentTab, setCurrentTab] = useState<string>('home');
  const [selectedContractId, setSelectedContractId] = useState<string | null>(null);
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Hash-based routing listener for direct URLs and GitHub Pages compatibility
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#/', '').replace('#', '');
      if (hash.startsWith('invite/')) {
        const token = hash.replace('invite/', '');
        setInviteToken(token);
        setCurrentTab('invite');
      } else if (hash.startsWith('contracts/')) {
        const id = hash.replace('contracts/', '');
        setSelectedContractId(id);
        setCurrentTab('contract-detail');
      } else if (hash === 'dashboard') {
        setCurrentTab('dashboard');
      } else if (hash === 'contracts') {
        setCurrentTab('contracts');
      } else if (hash === 'create') {
        setCurrentTab('create');
      } else if (hash === 'verification') {
        setCurrentTab('verification');
      } else if (hash === 'admin') {
        setCurrentTab('admin');
      } else if (hash === 'profile') {
        setCurrentTab('profile');
      }
    };

    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateTo = (tab: string, param?: string) => {
    if (tab === 'contract-detail' && param) {
      setSelectedContractId(param);
      window.location.hash = `/contracts/${param}`;
    } else {
      window.location.hash = `/${tab}`;
    }
    setCurrentTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Contract actions
  const handleSaveContract = (contract: ContractData) => {
    const updated = LocalStorageService.saveOrUpdateContract(contract);
    setContracts(LocalStorageService.getContracts());
  };

  const handleProceedToVerification = (contract: ContractData) => {
    contract.status = 'waiting_for_identity_verification';
    handleSaveContract(contract);
    setSelectedContractId(contract.id);
    navigateTo('verification');
  };

  // Verification submission
  const handleSubmitVerification = (req: VerificationRequest) => {
    const all = LocalStorageService.getVerifications();
    all.unshift(req);
    LocalStorageService.saveVerifications(all);
    setVerifications(all);

    // Add notification
    const newNotif = LocalStorageService.addNotification({
      user_id: currentUser.id,
      title: 'درخواست احراز هویت شما ثبت شد',
      message: `درخواست با کد پیگیری ${req.reference_id} جهت بررسی در صف کارشناسان پیمانو قرار گرفت.`,
      category: 'verification',
      related_id: req.contract_id,
      is_read: false,
    });
    setNotifications(LocalStorageService.getNotifications());
  };

  // Admin decision
  const handleAdminDecision = (
    id: string,
    status: VerificationRequest['status'],
    notes?: string,
    rejectionReason?: string
  ) => {
    LocalStorageService.updateVerificationStatus(id, status, notes, rejectionReason);
    setVerifications(LocalStorageService.getVerifications());
    setContracts(LocalStorageService.getContracts());

    // Send notification to user
    const title = status === 'approved' 
      ? 'احراز هویت شما با موفقیت تأیید شد' 
      : status === 'rejected' 
      ? 'درخواست احراز هویت شما رد شد' 
      : 'درخواست ارسال مجدد مدارک احراز هویت';

    const message = status === 'approved'
      ? 'مدارک و ویدیوی سلفی شما توسط کارشناسان پیمانو تایید شد. اکنون می‌توانید قرارداد را نهایی کنید.'
      : rejectionReason || notes || 'لطفاً پنل احراز هویت را بررسی فرمایید.';

    LocalStorageService.addNotification({
      user_id: currentUser.id,
      title,
      message,
      category: 'verification',
      is_read: false,
    });
    setNotifications(LocalStorageService.getNotifications());
  };

  // Second party invite acceptance
  const handleAcceptInvite = (contractId: string, partyTwoData: any, vrfReq: any) => {
    const contract = LocalStorageService.getContractById(contractId);
    if (contract) {
      contract.parties.second_party = {
        ...contract.parties.second_party,
        name: partyTwoData.name,
        national_id: partyTwoData.national_id,
        phone: partyTwoData.phone,
        is_verified: true, // Mark verified for demo / next step
      };
      contract.status = 'waiting_for_final_approval';
      LocalStorageService.saveOrUpdateContract(contract);
      setContracts(LocalStorageService.getContracts());
    }

    const allVrf = LocalStorageService.getVerifications();
    allVrf.unshift(vrfReq);
    LocalStorageService.saveVerifications(allVrf);
    setVerifications(allVrf);

    LocalStorageService.addNotification({
      user_id: currentUser.id,
      title: 'طرف دوم مدارک هویتی خود را ثبت کرد',
      message: `آقای/خانم ${partyTwoData.name} مدارک خود را ارسال کرد. قرارداد اکنون آماده امضای نهایی است.`,
      category: 'contract',
      related_id: contractId,
      is_read: false,
    });
    setNotifications(LocalStorageService.getNotifications());
  };

  // Notification handlers
  const handleMarkAsRead = (id: string) => {
    const updated = notifications.map((n) => (n.id === id ? { ...n, is_read: true, isRead: true } : n));
    LocalStorageService.saveNotifications(updated);
    setNotifications(updated);
  };

  const handleMarkAllAsRead = () => {
    const updated = notifications.map((n) => ({ ...n, is_read: true, isRead: true }));
    LocalStorageService.saveNotifications(updated);
    setNotifications(updated);
  };

  // Switch role for evaluation testing
  const handleSwitchRole = (role: 'user' | 'reviewer' | 'super_admin') => {
    const updatedUser = { ...currentUser, role };
    LocalStorageService.saveCurrentUser(updatedUser);
    setCurrentUser(updatedUser);
  };

  const selectedContract = contracts.find((c) => c.id === selectedContractId) || contracts[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#100F0E] text-[#F7F4F1]">
      {/* Navbar */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={navigateTo}
        currentUser={currentUser}
        notifications={notifications}
        onMarkNotificationAsRead={handleMarkAsRead}
        onMarkAllNotificationsAsRead={handleMarkAllAsRead}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onLogout={() => {
          setIsAuthModalOpen(true);
        }}
        onSwitchRole={handleSwitchRole}
      />

      {/* Main View Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentTab === 'home' && (
          <HomePage
            templates={templates}
            onStartContract={(slug) => navigateTo('create', slug)}
            onExploreContracts={() => navigateTo('contracts')}
          />
        )}

        {currentTab === 'dashboard' && (
          <DashboardPage
            currentUser={currentUser}
            identityProfile={identityProfile}
            contracts={contracts}
            verifications={verifications}
            onNavigateTab={navigateTo}
            onOpenContractDetail={(id) => navigateTo('contract-detail', id)}
          />
        )}

        {currentTab === 'contracts' && (
          <ContractsPage
            contracts={contracts}
            onOpenContractDetail={(id) => navigateTo('contract-detail', id)}
            onCreateNewContract={() => navigateTo('create')}
          />
        )}

        {currentTab === 'create' && (
          <ContractCreatePage
            templates={templates}
            currentUser={currentUser}
            identityProfile={identityProfile}
            onSaveContract={handleSaveContract}
            onProceedToVerification={handleProceedToVerification}
            onCancel={() => navigateTo('dashboard')}
          />
        )}

        {currentTab === 'contract-detail' && selectedContract && (
          <ContractDetailPage
            contract={selectedContract}
            currentUser={currentUser}
            onBack={() => navigateTo('contracts')}
            onUpdateContract={handleSaveContract}
            onNavigateToVerification={() => navigateTo('verification')}
          />
        )}

        {currentTab === 'verification' && (
          <VerificationPage
            currentUser={currentUser}
            identityProfile={identityProfile}
            targetContract={selectedContract}
            existingRequest={verifications.find((v) => v.user_id === currentUser.id)}
            onSubmitVerification={handleSubmitVerification}
            onNavigateHome={() => navigateTo('dashboard')}
          />
        )}

        {currentTab === 'admin' && (
          <AdminDashboard
            verifications={verifications}
            contracts={contracts}
            templates={templates}
            onUpdateVerification={handleAdminDecision}
          />
        )}

        {currentTab === 'profile' && (
          <ProfilePage
            currentUser={currentUser}
            identityProfile={identityProfile}
            onUpdateUser={(usr) => {
              LocalStorageService.saveCurrentUser(usr);
              setCurrentUser(usr);
            }}
            onUpdateIdentity={(idp) => {
              LocalStorageService.saveIdentityProfile(idp);
              setIdentityProfile(idp);
            }}
          />
        )}

        {currentTab === 'invite' && (
          <InvitePage
            token={inviteToken || ''}
            contracts={contracts}
            onAcceptAndSubmit={handleAcceptInvite}
            onNavigateHome={() => navigateTo('home')}
          />
        )}
      </main>

      {/* Footer */}
      <Footer />

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onLoginSuccess={(user) => {
          LocalStorageService.saveCurrentUser(user);
          setCurrentUser(user);
        }}
      />
    </div>
  );
};
