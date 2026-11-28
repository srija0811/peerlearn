import React, { useState } from 'react';
import {
  LayoutDashboard,
  Sparkles,
  Users,
  Award,
  Grid,
  ArrowRightLeft,
  MessageSquare,
  CalendarDays,
} from 'lucide-react';
import { ExchangeRequest, MutualSkillMatch, Student } from '../types';
import { cloudService } from '../services/cloudService';

interface SidebarProps {
  currentTab: string;
  onNavigate: (tab: string) => void;
  currentStudent: Student | null;
  requests: ExchangeRequest[];
  matches: MutualSkillMatch[];
  upcomingSessionsCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onNavigate,
  currentStudent,
  requests,
  matches,
  upcomingSessionsCount,
}) => {
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const pendingCount = currentStudent
    ? requests.filter((request) => request.receiverId === currentStudent.id && request.status === 'PENDING').length
    : 0;

  const acceptedCount = currentStudent
    ? requests.filter((request) => request.status === 'ACCEPTED').length
    : 0;

  const mutualMatchesCount = matches.filter((m) => m.matchType === 'MUTUAL').length;

  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'matches',
      label: 'Smart Matching',
      icon: Sparkles,
      badge: mutualMatchesCount > 0 ? `${mutualMatchesCount} Mutual` : null,
      badgeBg: 'bg-[#E9DDFC] text-[#5425A8]',
    },
    {
      id: 'profiles',
      label: 'Talent Profiles',
      icon: Users,
      badge: null,
    },
    {
      id: 'my-skills',
      label: 'My Skills',
      icon: Award,
      badge: currentStudent ? `${currentStudent.skills.length}` : null,
      badgeBg: 'bg-gray-100 text-[#77758A]',
    },
    {
      id: 'categories',
      label: 'Skill Categories',
      icon: Grid,
      badge: null,
    },
    {
      id: 'requests',
      label: 'Exchange Requests',
      icon: ArrowRightLeft,
      badge: pendingCount > 0 ? `${pendingCount}` : null,
      badgeBg: 'bg-[#7546D8] text-white',
    },
    {
      id: 'sessions',
      label: 'Learning Sessions',
      icon: CalendarDays,
      badge: upcomingSessionsCount > 0 ? `${upcomingSessionsCount}` : null,
      badgeBg: 'bg-amber-100 text-amber-800',
    },
    {
      id: 'peer-chat',
      label: 'Peer Chat',
      icon: MessageSquare,
      badge: acceptedCount > 0 ? `${acceptedCount}` : null,
      badgeBg: 'bg-emerald-100 text-emerald-700',
    },
  ];

  const handleToggleAvailability = async () => {
    if (!currentStudent || isUpdatingStatus) return;
    const nextStatus = currentStudent.availability === 'Available' ? 'Busy' : 'Available';
    try {
      setIsUpdatingStatus(true);
      await cloudService.updateStudentProfile(currentStudent.id, { availability: nextStatus });
    } catch (err) {
      console.error('Could not update availability:', err);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  return (
    <aside className="w-64 bg-white border-r border-gray-100 hidden md:flex flex-col shrink-0 min-h-[calc(100vh-4rem)]">
      {/* Navigation Links */}
      <div className="p-4 flex-1 space-y-1.5 overflow-y-auto">
        <div className="px-3 py-1.5 text-[10px] font-bold tracking-wider text-[#77758A] uppercase">
          Student Portal
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#7546D8] text-white shadow-sm shadow-[#7546D8]/20'
                  : 'text-[#77758A] hover:text-[#202033] hover:bg-[#F8F7FC]'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-[#7546D8]'}`} />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    isActive ? 'bg-white/20 text-white' : item.badgeBg || 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Student Status & Level Box */}
      {currentStudent && (
        <div className="p-4 border-t border-gray-100 bg-[#FAF9FD]">
          <div className="bg-white p-3 rounded-xl border border-[#E9DDFC] shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-[#202033]">Status</span>
              <button
                type="button"
                disabled={isUpdatingStatus}
                onClick={() => void handleToggleAvailability()}
                className="flex items-center gap-1.5 text-[11px] font-semibold text-[#7546D8] hover:underline cursor-pointer disabled:opacity-50"
              >
                {currentStudent.availability === 'Available' ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-[#16A36A]" />
                    <span>Available</span>
                  </>
                ) : (
                  <>
                    <span className="w-2 h-2 rounded-full bg-[#F5A623]" />
                    <span>{currentStudent.availability}</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-between text-[11px] pt-2 border-t border-gray-50 text-[#77758A]">
              <span>Peer XP</span>
              <span className="font-bold text-[#5425A8] font-mono">{currentStudent.xpPoints} XP</span>
            </div>
            <div className="w-full bg-gray-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
              <div
                className="bg-[#7546D8] h-full rounded-full transition-all"
                style={{ width: `${Math.min(100, (currentStudent.xpPoints % 500) / 5)}%` }}
              />
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};
