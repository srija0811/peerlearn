import React, { useEffect, useState } from 'react';
import {
  X,
  Lock,
  Mail,
  User,
  ArrowRight,
  ShieldCheck,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import { auth, FIREBASE_PROJECT_ID, googleProvider } from '../firebase';
import { cloudService } from '../services/cloudService';
import { INITIAL_SKILLS } from '../data/initialData';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'LOGIN' | 'REGISTER' | 'ADMIN' | 'COMPLETE_PROFILE';
  pendingUser?: FirebaseUser | null;
  onSuccess: (role: 'STUDENT' | 'ADMIN') => void;
}

interface PendingDraft {
  fullName: string;
  collegeName: string;
  branch: string;
  academicYear: string;
  bio: string;
  teachSkill: string;
  learnSkill: string;
}

const DRAFT_KEY_PREFIX = 'peerlearn_profile_draft_';

const mapAuthError = (err: unknown): string => {
  const code = (err as { code?: string })?.code || '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Incorrect email or password. Please verify your credentials and try again.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Please switch to Student Login.';
  }
  if (code === 'auth/weak-password') {
    return 'Password must be at least 6 characters long.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in popup was closed before completing authentication.';
  }
  if (code === 'auth/operation-not-allowed') {
    return `Email/Password sign-in is not yet enabled in Firebase Console (project: ${FIREBASE_PROJECT_ID}). Use "Continue with Google" for instant cloud login, or enable Email/Password under Authentication → Sign-in method in Firebase Console.`;
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
};

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'LOGIN',
  pendingUser = null,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'LOGIN' | 'REGISTER' | 'ADMIN' | 'COMPLETE_PROFILE' | 'VERIFY_EMAIL'>(initialMode);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Login Form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register / Profile Setup Form
  const [fullName, setFullName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [collegeName, setCollegeName] = useState('Vasavi College of Engineering');
  const [branch, setBranch] = useState('Computer Science & Engineering');
  const [academicYear, setAcademicYear] = useState('3rd Year');
  const [bio, setBio] = useState('');
  const categories = Array.from(new Set(INITIAL_SKILLS.map((s) => s.category)));
  const [teachSkill, setTeachSkill] = useState('Python');
  const [learnSkill, setLearnSkill] = useState('Java');

  // Active Firebase user awaiting profile completion or email verification
  const [activeAuthUser, setActiveAuthUser] = useState<FirebaseUser | null>(pendingUser);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setInfo(null);
      if (pendingUser) {
        setActiveAuthUser(pendingUser);
        if (!pendingUser.emailVerified) {
          setMode('VERIFY_EMAIL');
        } else {
          setMode('COMPLETE_PROFILE');
          setFullName(pendingUser.displayName || '');
          setRegisterEmail(pendingUser.email || '');
        }
      } else {
        setMode(initialMode);
      }
    }
  }, [isOpen, initialMode, pendingUser]);

  if (!isOpen) return null;

  const saveDraft = (uid: string) => {
    const draft: PendingDraft = {
      fullName: fullName.trim(),
      collegeName: collegeName.trim(),
      branch: branch.trim(),
      academicYear,
      bio: bio.trim(),
      teachSkill,
      learnSkill,
    };
    localStorage.setItem(`${DRAFT_KEY_PREFIX}${uid}`, JSON.stringify(draft));
  };

  const loadDraft = (uid: string): PendingDraft | null => {
    try {
      const raw = localStorage.getItem(`${DRAFT_KEY_PREFIX}${uid}`);
      return raw ? (JSON.parse(raw) as PendingDraft) : null;
    } catch {
      return null;
    }
  };

  const clearDraft = (uid: string) => {
    localStorage.removeItem(`${DRAFT_KEY_PREFIX}${uid}`);
  };

  const finishSignedInUser = async (user: FirebaseUser, forAdmin: boolean) => {
    if (forAdmin) {
      const adminOk = await cloudService.checkIsAdmin(user.uid, user.email, user.emailVerified);
      if (!adminOk) {
        setError('This account does not have verified administrator privileges.');
        return;
      }
      onSuccess('ADMIN');
      onClose();
      return;
    }

    if (!user.emailVerified) {
      setActiveAuthUser(user);
      setMode('VERIFY_EMAIL');
      setInfo('Please verify your email address using the link sent to your inbox, then click "I Verified My Email".');
      return;
    }

    const existingProfile = await cloudService.getStudentProfile(user.uid, user.email);
    if (existingProfile) {
      onSuccess('STUDENT');
      onClose();
      return;
    }

    // Check if there's a saved registration draft
    const draft = loadDraft(user.uid);
    if (draft && draft.fullName) {
      await cloudService.createStudentProfile({
        uid: user.uid,
        email: user.email || '',
        fullName: draft.fullName,
        collegeName: draft.collegeName,
        branch: draft.branch,
        academicYear: draft.academicYear,
        bio: draft.bio,
        avatarUrl: user.photoURL || undefined,
        teachSkill: draft.teachSkill,
        learnSkill: draft.learnSkill,
      });
      clearDraft(user.uid);
      onSuccess('STUDENT');
      onClose();
      return;
    }

    // New user (e.g., first Google login) -> complete profile details
    setActiveAuthUser(user);
    setFullName(user.displayName || '');
    setRegisterEmail(user.email || '');
    setMode('COMPLETE_PROFILE');
  };

  const handleGoogleAuth = async (forAdmin = false) => {
    setError(null);
    setInfo(null);
    setIsLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await finishSignedInUser(result.user, forAdmin);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setIsLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(
        auth,
        loginEmail.trim().toLowerCase(),
        loginPassword
      );
      await finishSignedInUser(cred.user, mode === 'ADMIN');
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleStudentRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!fullName.trim() || !registerEmail.trim() || !registerPassword.trim()) {
      setError('Please fill in your name, email, and password.');
      return;
    }
    if (registerPassword.length < 6) {
      setError('Password must contain at least 6 characters.');
      return;
    }

    setIsLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        registerEmail.trim().toLowerCase(),
        registerPassword
      );
      await updateProfile(cred.user, { displayName: fullName.trim() });
      saveDraft(cred.user.uid);
      await sendEmailVerification(cred.user);
      setActiveAuthUser(cred.user);
      setMode('VERIFY_EMAIL');
      setInfo(
        `Verification link sent to ${cred.user.email}. Click the link in your inbox, then click "I Verified My Email" below to unlock your cloud profile.`
      );
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompleteProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const user = activeAuthUser || auth.currentUser;
    if (!user) {
      setError('Session expired. Please sign in again.');
      setMode('LOGIN');
      return;
    }
    if (!fullName.trim() || !collegeName.trim() || !branch.trim()) {
      setError('Please enter your full name, college, and branch.');
      return;
    }

    setIsLoading(true);
    try {
      await cloudService.createStudentProfile({
        uid: user.uid,
        email: user.email || registerEmail.trim().toLowerCase(),
        fullName: fullName.trim(),
        collegeName: collegeName.trim(),
        branch: branch.trim(),
        academicYear,
        bio: bio.trim() || 'Excited to exchange technical and creative skills with fellow students!',
        avatarUrl: user.photoURL || undefined,
        teachSkill,
        learnSkill,
      });
      clearDraft(user.uid);
      onSuccess('STUDENT');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save student profile.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckEmailVerified = async () => {
    setError(null);
    setInfo(null);
    const user = activeAuthUser || auth.currentUser;
    if (!user) {
      setMode('LOGIN');
      return;
    }
    setIsLoading(true);
    try {
      await user.reload();
      await user.getIdToken(true);
      const refreshed = auth.currentUser;
      if (!refreshed || !refreshed.emailVerified) {
        setError('Your email is not verified yet. Please click the verification link in your inbox and try again.');
        return;
      }
      await finishSignedInUser(refreshed, false);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerification = async () => {
    const user = activeAuthUser || auth.currentUser;
    if (!user) return;
    setError(null);
    setIsLoading(true);
    try {
      await sendEmailVerification(user);
      setInfo(`Verification email resent to ${user.email}.`);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSwitchAccount = async () => {
    await signOut(auth);
    setActiveAuthUser(null);
    setError(null);
    setInfo(null);
    setMode('LOGIN');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[92vh] overflow-y-auto border border-[#E9DDFC]">
        {/* Header */}
        <div className="p-6 pb-4 border-b border-gray-100 bg-[#F8F7FC] relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="absolute top-4 right-4 p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-[#7546D8] text-white flex items-center justify-center font-bold text-sm shadow">
              PL
            </div>
            <div>
              <span className="font-bold text-[#202033] text-lg block leading-none">PeerLearn</span>
              <span className="text-[10px] text-[#77758A]">Cloud Student Accounts &amp; Real-Time Sync</span>
            </div>
          </div>

          {mode === 'ADMIN' ? (
            <div className="flex items-center justify-between p-2 bg-[#FAF9FD] rounded-xl border border-[#E9DDFC]">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#5425A8]">
                <ShieldCheck className="w-4 h-4 text-[#7546D8]" />
                <span>Administrator Sign In</span>
              </div>
              <button
                type="button"
                onClick={() => { setMode('LOGIN'); setError(null); setInfo(null); }}
                className="text-xs text-[#7546D8] hover:underline font-semibold cursor-pointer"
              >
                ← Student Login
              </button>
            </div>
          ) : mode === 'COMPLETE_PROFILE' ? (
            <div className="p-2.5 bg-[#E9DDFC]/60 rounded-xl border border-[#D2C7F7]">
              <p className="text-xs font-bold text-[#5425A8]">Complete Your PeerLearn Profile</p>
              <p className="text-[11px] text-[#77758A]">Add your campus and skills so peers can match and chat with you.</p>
            </div>
          ) : mode === 'VERIFY_EMAIL' ? (
            <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200">
              <p className="text-xs font-bold text-amber-900">Verify Your Email Address</p>
              <p className="text-[11px] text-amber-800">Required to protect peer-to-peer messaging and profiles.</p>
            </div>
          ) : (
            <div className="flex items-center gap-1 p-1 bg-white rounded-xl border border-gray-200">
              <button
                type="button"
                onClick={() => { setMode('LOGIN'); setError(null); setInfo(null); }}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  mode === 'LOGIN' ? 'bg-[#7546D8] text-white shadow-sm' : 'text-[#77758A] hover:text-[#202033]'
                }`}
              >
                Student Login
              </button>
              <button
                type="button"
                onClick={() => { setMode('REGISTER'); setError(null); setInfo(null); }}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  mode === 'REGISTER' ? 'bg-[#7546D8] text-white shadow-sm' : 'text-[#77758A] hover:text-[#202033]'
                }`}
              >
                Register
              </button>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          {info && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{info}</span>
            </div>
          )}

          {/* LOGIN MODE */}
          {mode === 'LOGIN' && (
            <div className="space-y-4">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => void handleGoogleAuth(false)}
                className="w-full py-2.5 px-4 bg-white hover:bg-[#FAF9FD] text-[#202033] border border-gray-200 hover:border-[#7546D8] text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                <span>{isLoading ? 'Connecting...' : 'Continue with Google (Instant Cloud Login)'}</span>
              </button>

              <div className="relative text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200" />
                </div>
                <span className="relative bg-white px-2 text-[10px] uppercase font-bold text-gray-400">
                  Or sign in with email &amp; password
                </span>
              </div>

              <form onSubmit={handleStudentLogin} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#202033] mb-1">Student Email</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      required
                      placeholder="you@college.edu"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#7546D8] focus:ring-2 focus:ring-[#E9DDFC]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#202033]">Password</label>
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      className="text-[10px] text-[#7546D8] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {showLoginPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      <span>{showLoginPassword ? 'Hide' : 'Show'}</span>
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      required
                      placeholder="Enter your password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#7546D8] focus:ring-2 focus:ring-[#E9DDFC]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 bg-[#7546D8] hover:bg-[#5425A8] disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{isLoading ? 'Signing in...' : 'Sign In as Student'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-[#77758A]">
                <span>Platform Administrator?</span>
                <button
                  type="button"
                  onClick={() => { setMode('ADMIN'); setError(null); setInfo(null); }}
                  className="text-[#5425A8] hover:underline font-bold cursor-pointer"
                >
                  Admin Sign In →
                </button>
              </div>
            </div>
          )}

          {/* REGISTER MODE */}
          {mode === 'REGISTER' && (
            <div className="space-y-4">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => void handleGoogleAuth(false)}
                className="w-full py-2.5 px-4 bg-white hover:bg-[#FAF9FD] text-[#202033] border border-gray-200 hover:border-[#7546D8] text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                <span>Quick Sign Up with Google</span>
              </button>

              <div className="relative text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200" />
                </div>
                <span className="relative bg-white px-2 text-[10px] uppercase font-bold text-gray-400">
                  Or register with email &amp; password
                </span>
              </div>

              <form onSubmit={handleStudentRegister} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#202033] mb-1">Full Name *</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Priya Sharma"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#7546D8]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202033] mb-1">Student Email *</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      required
                      placeholder="e.g. priya.sharma@college.edu"
                      value={registerEmail}
                      onChange={(e) => setRegisterEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#7546D8]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#202033]">Password *</label>
                    <button
                      type="button"
                      onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                      className="text-[10px] text-[#7546D8] font-semibold hover:underline cursor-pointer"
                    >
                      {showRegisterPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                    <input
                      type={showRegisterPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      placeholder="At least 6 characters"
                      value={registerPassword}
                      onChange={(e) => setRegisterPassword(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#7546D8]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#202033] mb-1">College</label>
                    <input
                      type="text"
                      required
                      value={collegeName}
                      onChange={(e) => setCollegeName(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#7546D8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#202033] mb-1">Academic Year</label>
                    <select
                      value={academicYear}
                      onChange={(e) => setAcademicYear(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#7546D8] bg-white"
                    >
                      <option>1st Year</option>
                      <option>2nd Year</option>
                      <option>3rd Year</option>
                      <option>4th Year</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202033] mb-1">Branch / Major</label>
                  <input
                    type="text"
                    required
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#7546D8]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#202033] mb-1">Skill You Can Teach *</label>
                    <select
                      value={teachSkill}
                      onChange={(e) => setTeachSkill(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#7546D8] bg-white font-medium"
                    >
                      {categories.map((cat) => (
                        <optgroup key={`reg-teach-${cat}`} label={cat}>
                          {INITIAL_SKILLS.filter((s) => s.category === cat).map((s) => (
                            <option key={`reg-teach-${s.id}`} value={s.name}>{s.name}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#202033] mb-1">Skill You Want to Learn *</label>
                    <select
                      value={learnSkill}
                      onChange={(e) => setLearnSkill(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#7546D8] bg-white font-medium"
                    >
                      {categories.map((cat) => (
                        <optgroup key={`reg-learn-${cat}`} label={cat}>
                          {INITIAL_SKILLS.filter((s) => s.category === cat).map((s) => (
                            <option key={`reg-learn-${s.id}`} value={s.name}>{s.name}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202033] mb-1">Short Bio</label>
                  <textarea
                    rows={2}
                    placeholder="What are your learning goals?"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#7546D8]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 bg-[#7546D8] hover:bg-[#5425A8] disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer mt-2"
                >
                  <span>{isLoading ? 'Creating Account...' : 'Create Cloud Student Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {/* COMPLETE PROFILE MODE (after first Google Sign-In) */}
          {mode === 'COMPLETE_PROFILE' && (
            <form onSubmit={handleCompleteProfileSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#202033] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#7546D8]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-[#202033] mb-1">College *</label>
                  <input
                    type="text"
                    required
                    value={collegeName}
                    onChange={(e) => setCollegeName(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#7546D8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202033] mb-1">Academic Year</label>
                  <select
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#7546D8] bg-white"
                  >
                    <option>1st Year</option>
                    <option>2nd Year</option>
                    <option>3rd Year</option>
                    <option>4th Year</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202033] mb-1">Branch / Major *</label>
                <input
                  type="text"
                  required
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#7546D8]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-[#202033] mb-1">Skill You Can Teach *</label>
                  <select
                    value={teachSkill}
                    onChange={(e) => setTeachSkill(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#7546D8] bg-white font-medium"
                  >
                    {categories.map((cat) => (
                      <optgroup key={`cp-teach-${cat}`} label={cat}>
                        {INITIAL_SKILLS.filter((s) => s.category === cat).map((s) => (
                          <option key={`cp-teach-${s.id}`} value={s.name}>{s.name}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202033] mb-1">Skill You Want to Learn *</label>
                  <select
                    value={learnSkill}
                    onChange={(e) => setLearnSkill(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#7546D8] bg-white font-medium"
                  >
                    {categories.map((cat) => (
                      <optgroup key={`cp-learn-${cat}`} label={cat}>
                        {INITIAL_SKILLS.filter((s) => s.category === cat).map((s) => (
                          <option key={`cp-learn-${s.id}`} value={s.name}>{s.name}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202033] mb-1">Short Bio</label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell fellow students what you'd love to teach and learn..."
                  className="w-full px-3 py-1.5 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#7546D8]"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 bg-[#7546D8] hover:bg-[#5425A8] disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{isLoading ? 'Saving Profile...' : 'Save Profile & Enter Dashboard'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => void handleSwitchAccount()}
                className="w-full py-2 text-xs font-semibold text-[#77758A] hover:text-[#202033] cursor-pointer"
              >
                Use a different account
              </button>
            </form>
          )}

          {/* EMAIL VERIFICATION MODE */}
          {mode === 'VERIFY_EMAIL' && (
            <div className="space-y-4 text-center py-2">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
                <Mail className="w-6 h-6" />
              </div>
              <p className="text-xs text-[#202033] leading-relaxed">
                We sent a verification link to <strong>{activeAuthUser?.email || auth.currentUser?.email}</strong>. Open your inbox, click the link, and then press the button below.
              </p>

              <button
                type="button"
                disabled={isLoading}
                onClick={() => void handleCheckEmailVerified()}
                className="w-full py-2.5 bg-[#7546D8] hover:bg-[#5425A8] disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                <span>I Verified My Email — Continue</span>
              </button>

              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => void handleResendVerification()}
                  className="flex-1 py-2 text-xs font-bold text-[#7546D8] bg-[#FAF9FD] hover:bg-[#E9DDFC] rounded-xl cursor-pointer"
                >
                  Resend Email
                </button>
                <button
                  type="button"
                  onClick={() => void handleSwitchAccount()}
                  className="flex-1 py-2 text-xs font-semibold text-[#77758A] hover:bg-gray-100 rounded-xl cursor-pointer"
                >
                  Switch Account
                </button>
              </div>
            </div>
          )}

          {/* ADMIN LOGIN MODE */}
          {mode === 'ADMIN' && (
            <div className="space-y-4">
              <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl flex items-start gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#5425A8] shrink-0 mt-0.5" />
                <div className="text-xs text-[#5425A8]">
                  <p className="font-bold">Verified Administrator Access</p>
                  <p className="text-[11px] text-[#77758A] mt-0.5">
                    Sign in with your authorized administrator Google or email account to access platform governance.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isLoading}
                onClick={() => void handleGoogleAuth(true)}
                className="w-full py-2.5 px-4 bg-[#5425A8] hover:bg-[#202033] disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isLoading ? 'Verifying...' : 'Sign In with Administrator Google Account'}</span>
              </button>

              <form onSubmit={handleStudentLogin} className="space-y-3 pt-2 border-t border-gray-100">
                <div>
                  <label className="block text-xs font-semibold text-[#202033] mb-1">Admin Email</label>
                  <input
                    type="email"
                    required
                    placeholder="admin@peerlearn.edu"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#5425A8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202033] mb-1">Admin Password</label>
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#5425A8]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 bg-gray-900 hover:bg-black disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Sign In with Email Credentials
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
