import React, { useState } from 'react';
import {
  GraduationCap,
  Bell,
  Search,
  ShieldCheck,
  ChevronDown,
  LogOut,
  User,
  Calendar,
  X,
} from 'lucide-react';
import { ExchangeRequest, Student, StudentNotification } from '../types';
import { cloudService } from '../services/cloudService';

interface NavbarProps {
  currentStudent: Student | null;
  isAdmin: boolean;
  requests: ExchangeRequest[];
  notifications: StudentNotification[];
  onOpenAuth: (mode: 'LOGIN' | 'REGISTER' | 'ADMIN') => void;
  onNavigate: (view: string) => void;
  onSearch: (query: string) => void;
  onOpenChatRequest: (requestId: string) => void;
  onLogout: () => void | Promise<void>;
  onEditProfile?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentStudent,
  isAdmin,
  requests,
  notifications,
  onOpenAuth,
  onNavigate,
  onSearch,
  onOpenChatRequest,
  onLogout,
  onEditProfile,
}) => {
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [notificationError, setNotificationError] = useState<string | null>(null);

  const pendingRequests = currentStudent
    ? requests.filter((request) => request.receiverId === currentStudent.id && request.status === 'PENDING')
    : [];

  const unreadNotifications = notifications.filter((n) => !n.read);
  const unreadCount = unreadNotifications.length + pendingRequests.length;

  const handleNotificationClick = async (notification: StudentNotification) => {
    try {
      setNotificationError(null);
      if (!notification.read) {
        await cloudService.markNotificationRead(notification.id);
      }
      setShowNotifications(false);
      if (
        (notification.type === 'REQUEST_ACCEPTED' || notification.type === 'NEW_MESSAGE') &&
        notification.relatedRequestId
      ) {
        onOpenChatRequest(notification.relatedRequestId);
      } else if (notification.type === 'SESSION_SCHEDULED') {
        onNavigate('sessions');
      } else {
        onNavigate('requests');
      }
    } catch (error) {
      setNotificationError(error instanceof Error ? error.message : 'Unable to update notification.');
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(searchInput.trim());
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Brand */}
        <div className="flex items-center gap-6 shrink-0">
          <div
            onClick={() => onNavigate(currentStudent ? 'dashboard' : 'landing')}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#5425A8] to-[#7546D8] text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-extrabold tracking-tight text-[#202033]">
                  Peer<span className="text-[#7546D8]">Learn</span>
                </span>
                {isAdmin && (
                  <span className="text-[10px] uppercase font-bold tracking-wider bg-[#5425A8] text-white px-2 py-0.5 rounded-md">
                    Admin
                  </span>
                )}
              </div>
              <p className="text-[10px] text-[#77758A] font-medium hidden sm:block">
                Learn Together. Grow Together.
              </p>
            </div>
          </div>
        </div>

        {/* Center: Working Search Bar */}
        <form onSubmit={handleSearchSubmit} className="hidden md:flex flex-1 max-w-md mx-4">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search skills or peers (e.g. Python, Java, UI/UX)..."
              className="w-full pl-10 pr-4 py-2 bg-[#F8F7FC] hover:bg-gray-100/80 focus:bg-white text-xs text-[#202033] border border-transparent focus:border-[#E9DDFC] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7546D8]/20 transition-all placeholder:text-gray-400"
            />
          </div>
        </form>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Admin Navigation - Only visible when verified administrator */}
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#5425A8] hover:bg-[#431D86] text-white rounded-xl shadow-sm transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Admin Console</span>
            </button>
          )}

          {/* Notifications Bell */}
          {currentStudent && (
            <div className="relative">
              <button
                type="button"
                aria-label="Open notifications"
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 text-gray-500 hover:text-[#7546D8] hover:bg-[#F8F7FC] rounded-xl transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-[#E05252] text-white rounded-full text-[9px] font-bold flex items-center justify-center ring-2 ring-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 p-3 z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-gray-100 mb-2">
                    <div>
                      <span className="text-xs font-bold text-[#202033]">Notifications</span>
                      <span className="ml-2 text-[11px] text-[#7546D8] font-semibold">{unreadCount} unread</span>
                    </div>
                    <button
                      type="button"
                      aria-label="Close notifications"
                      onClick={() => setShowNotifications(false)}
                      className="p-1 text-gray-400 hover:text-gray-700 rounded cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  {notificationError && (
                    <p role="alert" className="py-2 text-[11px] text-red-600">{notificationError}</p>
                  )}
                  {notifications.length === 0 && pendingRequests.length === 0 ? (
                    <p className="text-xs text-[#77758A] py-4 text-center">No notifications right now.</p>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {pendingRequests.map((req) => (
                        <button
                          key={`pending-${req.id}`}
                          type="button"
                          onClick={() => {
                            setShowNotifications(false);
                            onNavigate('requests');
                          }}
                          className="w-full text-left p-2.5 bg-purple-50/70 hover:bg-[#E9DDFC]/60 rounded-xl transition-colors cursor-pointer text-xs border border-[#E9DDFC]"
                        >
                          <p className="font-bold text-[#5425A8]">Pending Request: {req.senderName}</p>
                          <p className="text-[11px] text-[#77758A]">
                            Offers <span className="text-[#16A36A] font-semibold">{req.teachingSkill}</span> ⇄ Wants{' '}
                            <span className="text-[#5425A8] font-semibold">{req.learningSkill}</span>
                          </p>
                        </button>
                      ))}
                      {notifications.slice(0, 12).map((notification) => (
                        <button
                          key={notification.id}
                          type="button"
                          onClick={() => void handleNotificationClick(notification)}
                          className={`w-full text-left p-2 rounded-xl transition-colors cursor-pointer text-xs ${
                            notification.read ? 'hover:bg-[#FAF9FD] opacity-75' : 'bg-[#FAF9FD] hover:bg-[#E9DDFC]/50'
                          }`}
                        >
                          <p className="font-semibold text-[#202033]">{notification.title}</p>
                          <p className="text-[11px] text-[#77758A]">{notification.message}</p>
                        </button>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowNotifications(false);
                      onNavigate('requests');
                    }}
                    className="w-full mt-2 py-1.5 text-center text-[11px] font-bold text-[#7546D8] hover:bg-[#E9DDFC]/40 rounded-lg transition-colors cursor-pointer"
                  >
                    View All Exchange Requests
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Current Profile / Account Menu */}
          {currentStudent ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                className="flex items-center gap-2 p-1 pl-2 hover:bg-[#F8F7FC] rounded-xl transition-colors cursor-pointer"
              >
                {currentStudent.avatarUrl ? (
                  <img
                    src={currentStudent.avatarUrl}
                    alt={currentStudent.name}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover shadow-xs"
                  />
                ) : (
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs text-white shadow-xs"
                    style={{ backgroundColor: currentStudent.avatarBg || '#7546D8' }}
                  >
                    {currentStudent.name.charAt(0)}
                  </div>
                )}
                <div className="text-left hidden sm:block">
                  <p className="text-xs font-bold text-[#202033] leading-none">{currentStudent.name}</p>
                  <p className="text-[10px] text-[#77758A] leading-tight">{currentStudent.academicYear}</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
              </button>

              {showUserDropdown && (
                <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl shadow-xl border border-gray-100 p-2 z-50">
                  <div className="flex items-start justify-between px-3 py-2 border-b border-gray-100 mb-1">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#202033] truncate">{currentStudent.name}</p>
                      <p className="text-[10px] text-[#77758A] truncate">{currentStudent.collegeName}</p>
                      <div className="mt-1 flex items-center gap-2 text-[10px] font-semibold text-[#7546D8]">
                        <span>{currentStudent.xpPoints} XP</span>
                        <span>·</span>
                        <span>{currentStudent.completedSessionsCount} Sessions</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Close account menu"
                      onClick={() => setShowUserDropdown(false)}
                      className="p-1 text-gray-400 hover:text-gray-700 rounded cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('my-skills');
                      setShowUserDropdown(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-[#202033] hover:bg-gray-50 rounded-lg flex items-center gap-2 cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5 text-gray-400" />
                    <span>My Skills</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('sessions');
                      setShowUserDropdown(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-[#202033] hover:bg-gray-50 rounded-lg flex items-center gap-2 cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5 text-gray-400" />
                    <span>Learning Sessions</span>
                  </button>

                  {onEditProfile && (
                    <button
                      type="button"
                      onClick={() => {
                        onEditProfile();
                        setShowUserDropdown(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-semibold text-[#5425A8] hover:bg-[#FAF9FD] rounded-lg flex items-center gap-2 cursor-pointer"
                    >
                      <User className="w-3.5 h-3.5 text-[#7546D8]" />
                      <span>Edit Profile</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setShowUserDropdown(false);
                      void onLogout();
                    }}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg flex items-center gap-2 cursor-pointer mt-1 border-t border-gray-100"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenAuth('LOGIN')}
                className="px-3 py-1.5 text-xs font-bold text-[#7546D8] hover:bg-[#FAF9FD] rounded-xl transition-colors cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('REGISTER')}
                className="px-3 py-1.5 text-xs font-bold bg-[#7546D8] hover:bg-[#5425A8] text-white rounded-xl shadow-sm transition-colors cursor-pointer"
              >
                Register
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
