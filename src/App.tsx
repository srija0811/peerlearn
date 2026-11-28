import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';
import {
  LayoutDashboard,
  Sparkles,
  Users,
  Award,
  ArrowRightLeft,
  MessageSquare,
  CalendarDays,
  Grid,
} from 'lucide-react';
import { auth } from './firebase';
import { cloudService, computeMatchesForStudent } from './services/cloudService';
import {
  Announcement,
  ExchangeRequest,
  LearningSession,
  SkillCategoryName,
  SkillItem,
  Student,
  StudentNotification,
} from './types';
import { INITIAL_SKILLS } from './data/initialData';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { LandingPage } from './components/LandingPage';
import { StudentDashboard } from './components/StudentDashboard';
import { SmartMatching } from './components/SmartMatching';
import { TalentProfiles } from './components/TalentProfiles';
import { MySkills } from './components/MySkills';
import { SkillCategories } from './components/SkillCategories';
import { ExchangeRequests } from './components/ExchangeRequests';
import { LearningSessions } from './components/LearningSessions';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { SendRequestModal } from './components/SendRequestModal';
import { ScheduleSessionModal } from './components/ScheduleSessionModal';
import { StudentProfileModal } from './components/StudentProfileModal';
import { EditProfileModal } from './components/EditProfileModal';
import { PeerHub } from './components/PeerHub';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [currentView, setCurrentView] = useState<string>('landing');

  const [currentStudent, setCurrentStudent] = useState<Student | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [peerStudents, setPeerStudents] = useState<Student[]>([]);
  const [exchangeRequests, setExchangeRequests] = useState<ExchangeRequest[]>([]);
  const [sessions, setSessions] = useState<LearningSession[]>([]);
  const [notifications, setNotifications] = useState<StudentNotification[]>([]);
  const [catalogSkills, setCatalogSkills] = useState<SkillItem[]>(INITIAL_SKILLS);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [requestLoadError, setRequestLoadError] = useState<string | null>(null);

  // Navigation & filter helpers
  const [profileSearchQuery, setProfileSearchQuery] = useState('');
  const [profileCategoryFilter, setProfileCategoryFilter] = useState<string>('ALL');

  // Modals
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'LOGIN' | 'REGISTER' | 'ADMIN' | 'COMPLETE_PROFILE'>('LOGIN');
  const [targetStudentForRequest, setTargetStudentForRequest] = useState<Student | null>(null);
  const [defaultTeachingSkill, setDefaultTeachingSkill] = useState<string>('');
  const [defaultLearningSkill, setDefaultLearningSkill] = useState<string>('');
  const [profileModalStudent, setProfileModalStudent] = useState<Student | null>(null);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [schedulePeerId, setSchedulePeerId] = useState<string>('');
  const [scheduleRequestId, setScheduleRequestId] = useState<string>('');
  const [scheduleSkill, setScheduleSkill] = useState<string>('');
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [peerChatRequestId, setPeerChatRequestId] = useState<string | null>(null);

  // 1. Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);

      if (!user) {
        setCurrentStudent(null);
        setProfileLoaded(false);
        setIsAdmin(false);
        setPeerStudents([]);
        setExchangeRequests([]);
        setSessions([]);
        setNotifications([]);
        setRequestLoadError(null);
        setCurrentView('landing');
        return;
      }

      if (user.emailVerified) {
        const adminFlag = await cloudService.checkIsAdmin(user.uid, user.email, user.emailVerified);
        setIsAdmin(adminFlag);
      } else {
        setIsAdmin(false);
        setAuthMode('LOGIN');
        setIsAuthOpen(true);
      }
    });

    return () => unsub();
  }, []);

  // 2. Real-time Firestore subscriptions (only when authenticated + verified)
  useEffect(() => {
    if (!authUser || !authUser.emailVerified) {
      setProfileLoaded(false);
      return;
    }

    setProfileLoaded(false);

    const unsubProfile = cloudService.subscribeToStudentProfile(
      authUser.uid,
      authUser.email || undefined,
      (student) => {
        setCurrentStudent(student);
        setProfileLoaded(true);
        if (student) {
          setCurrentView((prev) => (prev === 'landing' ? 'dashboard' : prev));
        }
      },
      (err) => {
        console.error('Profile listener error:', err);
        setProfileLoaded(true);
      }
    );

    const unsubPeers = cloudService.subscribeToActiveStudents(setPeerStudents);
    const unsubRequests = cloudService.subscribeToMyExchangeRequests(
      authUser.uid,
      (reqs) => {
        setExchangeRequests(reqs);
        setRequestLoadError(null);
      },
      (err) => setRequestLoadError(err.message)
    );
    const unsubSessions = cloudService.subscribeToMySessions(authUser.uid, setSessions);
    const unsubNotifications = cloudService.subscribeToMyNotifications(authUser.uid, setNotifications);
    const unsubSkills = cloudService.subscribeToCatalogSkills(setCatalogSkills);
    const unsubAnnouncements = cloudService.subscribeToAnnouncements(setAnnouncements);

    return () => {
      unsubProfile();
      unsubPeers();
      unsubRequests();
      unsubSessions();
      unsubNotifications();
      unsubSkills();
      unsubAnnouncements();
    };
  }, [authUser]);

  // 3. Prompt profile completion if signed-in verified user has no student profile yet (unless viewing admin)
  useEffect(() => {
    if (authReady && authUser && authUser.emailVerified && profileLoaded && !currentStudent && !isAdmin) {
      setAuthMode('COMPLETE_PROFILE');
      setIsAuthOpen(true);
    }
  }, [authReady, authUser, profileLoaded, currentStudent, isAdmin]);

  const matches = useMemo(
    () => computeMatchesForStudent(currentStudent, peerStudents),
    [currentStudent, peerStudents]
  );

  const acceptedRequests = useMemo(
    () =>
      currentStudent
        ? exchangeRequests.filter(
            (r) =>
              (r.senderId === currentStudent.id || r.receiverId === currentStudent.id) &&
              r.status === 'ACCEPTED'
          )
        : [],
    [currentStudent, exchangeRequests]
  );

  const upcomingSessionsCount = useMemo(
    () => sessions.filter((s) => s.status === 'UPCOMING').length,
    [sessions]
  );

  const handleOpenAuth = (mode: 'LOGIN' | 'REGISTER' | 'ADMIN') => {
    setAuthMode(mode);
    setIsAuthOpen(true);
  };

  const handleAuthSuccess = (role: 'STUDENT' | 'ADMIN') => {
    if (role === 'ADMIN') {
      setIsAdmin(true);
      setCurrentView('admin');
    } else {
      setCurrentView('dashboard');
    }
    setIsAuthOpen(false);
  };

  const handleLogout = async () => {
    await signOut(auth);
    setCurrentStudent(null);
    setIsAdmin(false);
    setCurrentView('landing');
  };

  const handleConnectWithStudent = (student: Student, teachSkill?: string, learnSkill?: string) => {
    if (!currentStudent) {
      handleOpenAuth('LOGIN');
      return;
    }
    setTargetStudentForRequest(student);
    setDefaultTeachingSkill(teachSkill || '');
    setDefaultLearningSkill(learnSkill || '');
  };

  const handleScheduleSession = (peerId?: string, defaultSkill?: string, requestId?: string) => {
    setSchedulePeerId(peerId || '');
    setScheduleSkill(defaultSkill || '');
    setScheduleRequestId(requestId || '');
    setIsScheduleOpen(true);
  };

  const handleOpenPeerChat = (request: ExchangeRequest) => {
    setPeerChatRequestId(request.id);
    setCurrentView('peer-chat');
  };

  const handleSearch = (query: string) => {
    setProfileSearchQuery(query);
    setProfileCategoryFilter('ALL');
    setCurrentView('profiles');
  };

  const handleSelectCategory = (category: SkillCategoryName) => {
    setProfileCategoryFilter(category);
    setProfileSearchQuery('');
    setCurrentView('profiles');
  };

  // Loading splash while checking Firebase auth session
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8F7FC] flex flex-col items-center justify-center gap-3 text-[#5425A8]">
        <div className="w-10 h-10 border-4 border-[#E9DDFC] border-t-[#7546D8] rounded-full animate-spin" />
        <p className="text-xs font-bold tracking-wide">Connecting to PeerLearn Cloud...</p>
      </div>
    );
  }

  // Admin Console View
  if (currentView === 'admin') {
    if (!isAdmin) {
      return (
        <div className="min-h-screen bg-[#F8F7FC] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-gray-100 p-8 text-center">
            <span className="inline-block px-2.5 py-1 rounded-full bg-[#FEE2E2] text-[#E05252] text-[11px] font-bold uppercase tracking-wider mb-2">
              Admin Access Only
            </span>
            <h2 className="text-xl font-extrabold text-[#202033] mb-2">Restricted Area</h2>
            <p className="text-xs text-[#77758A] mb-6 leading-relaxed">
              The PeerLearn Admin Console is accessible only to verified administrator accounts.
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => handleOpenAuth('ADMIN')}
                className="w-full py-2.5 px-4 bg-[#5425A8] hover:bg-[#431D86] text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer"
              >
                Sign In as Administrator
              </button>
              <button
                type="button"
                onClick={() => setCurrentView(currentStudent ? 'dashboard' : 'landing')}
                className="w-full py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-[#202033] rounded-xl text-xs font-semibold transition-all cursor-pointer"
              >
                Return
              </button>
            </div>
          </div>
          <AuthModal
            isOpen={isAuthOpen}
            onClose={() => setIsAuthOpen(false)}
            initialMode={authMode}
            pendingUser={authUser}
            onSuccess={handleAuthSuccess}
          />
        </div>
      );
    }

    return (
      <AdminDashboard
        onBackToStudentPortal={() => setCurrentView(currentStudent ? 'dashboard' : 'landing')}
        onAdminLogout={handleLogout}
      />
    );
  }

  // Landing Page View
  if (currentView === 'landing' || !authUser || !authUser.emailVerified || !currentStudent) {
    return (
      <>
        <LandingPage
          onGetStarted={() => {
            if (currentStudent) {
              setCurrentView('dashboard');
            } else if (authUser && authUser.emailVerified && !currentStudent) {
              setAuthMode('COMPLETE_PROFILE');
              setIsAuthOpen(true);
            } else {
              handleOpenAuth('REGISTER');
            }
          }}
          onExploreSkills={() => {
            if (currentStudent) {
              setCurrentView('categories');
            } else {
              handleOpenAuth('LOGIN');
            }
          }}
          onOpenAuth={handleOpenAuth}
        />
        <AuthModal
          isOpen={isAuthOpen}
          onClose={() => setIsAuthOpen(false)}
          initialMode={authMode}
          pendingUser={authUser}
          onSuccess={handleAuthSuccess}
        />
      </>
    );
  }

  const mobileNavItems = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'matches', label: 'Matches', icon: Sparkles },
    { id: 'profiles', label: 'Peers', icon: Users },
    { id: 'requests', label: 'Requests', icon: ArrowRightLeft },
    { id: 'peer-chat', label: 'Chat', icon: MessageSquare },
    { id: 'sessions', label: 'Sessions', icon: CalendarDays },
    { id: 'my-skills', label: 'Skills', icon: Award },
    { id: 'categories', label: 'Catalog', icon: Grid },
  ];

  return (
    <div className="min-h-screen bg-[#F8F7FC] flex flex-col text-[#202033]">
      <Navbar
        currentStudent={currentStudent}
        isAdmin={isAdmin}
        requests={exchangeRequests}
        notifications={notifications}
        onOpenAuth={handleOpenAuth}
        onNavigate={(tab) => setCurrentView(tab)}
        onSearch={handleSearch}
        onOpenChatRequest={(requestId) => {
          setPeerChatRequestId(requestId);
          setCurrentView('peer-chat');
        }}
        onLogout={handleLogout}
        onEditProfile={() => setIsEditProfileOpen(true)}
      />

      {/* Mobile horizontal navigation bar */}
      <div className="md:hidden bg-white border-b border-gray-100 px-3 py-2 overflow-x-auto flex items-center gap-1.5">
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const active = currentView === item.id;
          return (
            <button
              type="button"
              key={item.id}
              onClick={() => setCurrentView(item.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                active ? 'bg-[#7546D8] text-white' : 'bg-[#F8F7FC] text-[#77758A]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <Sidebar
          currentTab={currentView}
          onNavigate={(tab) => setCurrentView(tab)}
          currentStudent={currentStudent}
          requests={exchangeRequests}
          matches={matches}
          upcomingSessionsCount={upcomingSessionsCount}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {currentView === 'dashboard' && (
            <StudentDashboard
              currentStudent={currentStudent}
              requests={exchangeRequests}
              matches={matches}
              sessions={sessions}
              catalogSkills={catalogSkills}
              announcements={announcements}
              onNavigate={(tab) => setCurrentView(tab)}
              onConnect={handleConnectWithStudent}
              onViewProfile={(student) => setProfileModalStudent(student)}
              onOpenChat={handleOpenPeerChat}
              onOpenAddSkill={() => setCurrentView('my-skills')}
              onEditProfile={() => setIsEditProfileOpen(true)}
            />
          )}

          {currentView === 'matches' && (
            <SmartMatching
              currentStudent={currentStudent}
              matches={matches}
              onConnect={handleConnectWithStudent}
              onViewProfile={(student) => setProfileModalStudent(student)}
            />
          )}

          {currentView === 'profiles' && (
            <TalentProfiles
              currentStudent={currentStudent}
              students={peerStudents}
              initialSearch={profileSearchQuery}
              initialCategory={profileCategoryFilter}
              onConnect={(student) => handleConnectWithStudent(student)}
              onViewProfile={(student) => setProfileModalStudent(student)}
            />
          )}

          {currentView === 'my-skills' && (
            <MySkills currentStudent={currentStudent} catalogSkills={catalogSkills} />
          )}

          {currentView === 'categories' && (
            <SkillCategories
              students={peerStudents}
              catalogSkills={catalogSkills}
              onSelectCategory={handleSelectCategory}
            />
          )}

          {currentView === 'requests' && (
            <ExchangeRequests
              currentStudent={currentStudent}
              requests={exchangeRequests}
              loadError={requestLoadError}
              onOpenChat={handleOpenPeerChat}
              onClose={() => setCurrentView('dashboard')}
              onScheduleSession={handleScheduleSession}
            />
          )}

          {currentView === 'sessions' && (
            <LearningSessions
              currentStudent={currentStudent}
              sessions={sessions}
              onOpenScheduler={() => handleScheduleSession()}
            />
          )}

          {currentView === 'peer-chat' && (
            <PeerHub
              currentStudent={currentStudent}
              requests={exchangeRequests}
              initialRequestId={peerChatRequestId}
              onNavigate={(tab) => setCurrentView(tab)}
              onScheduleSession={handleScheduleSession}
            />
          )}
        </main>
      </div>

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        initialMode={authMode}
        pendingUser={authUser}
        onSuccess={handleAuthSuccess}
      />

      <SendRequestModal
        isOpen={Boolean(targetStudentForRequest)}
        onClose={() => setTargetStudentForRequest(null)}
        targetStudent={targetStudentForRequest}
        currentStudent={currentStudent}
        existingRequests={exchangeRequests}
        catalogSkills={catalogSkills}
        defaultTeachingSkill={defaultTeachingSkill}
        defaultLearningSkill={defaultLearningSkill}
        onRequestSent={() => setCurrentView('requests')}
      />

      <ScheduleSessionModal
        isOpen={isScheduleOpen}
        onClose={() => setIsScheduleOpen(false)}
        currentStudent={currentStudent}
        acceptedRequests={acceptedRequests}
        peerStudents={peerStudents}
        catalogSkills={catalogSkills}
        preselectedPeerId={schedulePeerId}
        preselectedRequestId={scheduleRequestId}
        defaultSkillName={scheduleSkill}
        onSessionScheduled={() => setCurrentView('sessions')}
      />

      <StudentProfileModal
        isOpen={Boolean(profileModalStudent)}
        onClose={() => setProfileModalStudent(null)}
        student={profileModalStudent}
        onConnect={(student) => handleConnectWithStudent(student)}
      />

      <EditProfileModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        student={currentStudent}
      />
    </div>
  );
}
