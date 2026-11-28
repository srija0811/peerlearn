import React from 'react';
import {
  Sparkles,
  Award,
  Users,
  CheckCircle2,
  Plus,
  Repeat,
  Star,
  MessageSquare,
  Megaphone,
  CalendarDays,
} from 'lucide-react';
import {
  Student,
  ExchangeRequest,
  MutualSkillMatch,
  SkillItem,
  LearningSession,
  Announcement,
} from '../types';
import { INITIAL_SKILLS } from '../data/initialData';

interface StudentDashboardProps {
  currentStudent: Student | null;
  requests: ExchangeRequest[];
  matches: MutualSkillMatch[];
  sessions: LearningSession[];
  catalogSkills: SkillItem[];
  announcements: Announcement[];
  onNavigate: (tab: string) => void;
  onConnect: (student: Student, teachSkill?: string, learnSkill?: string) => void;
  onViewProfile: (student: Student) => void;
  onOpenChat: (request: ExchangeRequest) => void;
  onOpenAddSkill: () => void;
  onEditProfile?: () => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  currentStudent,
  requests,
  matches,
  sessions,
  catalogSkills,
  announcements,
  onNavigate,
  onConnect,
  onViewProfile,
  onOpenChat,
  onOpenAddSkill,
  onEditProfile,
}) => {
  if (!currentStudent) return null;

  const mutualMatches = matches.filter((m) => m.matchType === 'MUTUAL');
  const topMutualMatch = mutualMatches[0] || matches[0];

  const incoming = requests.filter((r) => r.receiverId === currentStudent.id && r.status === 'PENDING');
  const sent = requests.filter((r) => r.senderId === currentStudent.id && r.status === 'PENDING');
  const accepted = requests.filter((r) => r.status === 'ACCEPTED');
  const upcomingSessions = sessions.filter((s) => s.status === 'UPCOMING');
  const allSkills = catalogSkills.length > 0 ? catalogSkills : INITIAL_SKILLS;

  const teachCount = currentStudent.skills.filter((s) => s.type === 'TEACH').length;
  const learnCount = currentStudent.skills.filter((s) => s.type === 'LEARN').length;
  let completionScore = 20;
  if (currentStudent.bio) completionScore += 20;
  if (teachCount >= 1) completionScore += 15;
  if (teachCount >= 2) completionScore += 15;
  if (learnCount >= 1) completionScore += 15;
  if (learnCount >= 2) completionScore += 15;
  completionScore = Math.min(100, completionScore);

  return (
    <div className="space-y-6">
      {/* Admin Announcements Banner */}
      {announcements.length > 0 && (
        <div className="bg-white rounded-2xl p-4 border border-[#E9DDFC] shadow-xs flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#E9DDFC] text-[#5425A8] flex items-center justify-center shrink-0">
            <Megaphone className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#202033]">{announcements[0].title}</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#E9DDFC] text-[#5425A8] uppercase">
                {announcements[0].priority}
              </span>
            </div>
            <p className="text-xs text-[#77758A] mt-0.5 leading-relaxed">{announcements[0].content}</p>
          </div>
        </div>
      )}

      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-[#5425A8] via-[#7546D8] to-[#A78BFA] rounded-3xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-[#E9DDFC] text-xs font-semibold backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Real-Time Cloud Peer Exchange Active</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome back, {currentStudent.name.split(' ')[0]}!
            </h1>
            <p className="text-xs sm:text-sm text-[#E9DDFC] max-w-xl leading-relaxed">
              Connected from {currentStudent.collegeName}. You have{' '}
              <span className="font-bold text-white underline">{mutualMatches.length} mutual matches</span> and{' '}
              <span className="font-bold text-white underline">{accepted.length} live chat rooms</span> ready.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('matches')}
              className="px-5 py-3 bg-white hover:bg-[#F8F7FC] text-[#5425A8] text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer"
            >
              <Repeat className="w-4 h-4 text-[#7546D8]" />
              <span>View Matches</span>
            </button>
            <button
              type="button"
              onClick={onOpenAddSkill}
              className="px-4 py-3 bg-[#5425A8]/50 hover:bg-[#5425A8] text-white border border-white/20 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Skill</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => onNavigate('categories')}
          className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs hover:border-[#E9DDFC] hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-[#77758A] uppercase tracking-wider">Total Skills</span>
            <div className="w-9 h-9 rounded-xl bg-[#FAF9FD] text-[#7546D8] flex items-center justify-center group-hover:scale-110 transition-transform">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-[#202033] font-mono tabular-nums">{allSkills.length}</p>
          <p className="text-[11px] text-[#77758A] mt-1">Across 7 categories</p>
        </div>

        <div
          onClick={() => onNavigate('matches')}
          className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs hover:border-[#E9DDFC] hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-[#77758A] uppercase tracking-wider">Skill Matches</span>
            <div className="w-9 h-9 rounded-xl bg-[#E9DDFC] text-[#5425A8] flex items-center justify-center group-hover:scale-110 transition-transform">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-[#5425A8] font-mono tabular-nums">{mutualMatches.length}</p>
          <p className="text-[11px] text-[#77758A] mt-1">
            <span className="text-[#7546D8] font-bold">{matches.length}</span> total overlaps
          </p>
        </div>

        <div
          onClick={() => onNavigate('requests')}
          className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs hover:border-[#E9DDFC] hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-[#77758A] uppercase tracking-wider">Pending Requests</span>
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-[#7546D8] flex items-center justify-center group-hover:scale-110 transition-transform">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-[#202033] font-mono tabular-nums">{incoming.length}</p>
          <p className="text-[11px] text-[#77758A] mt-1">{sent.length} sent · {accepted.length} connected</p>
        </div>

        <div
          onClick={() => onNavigate('sessions')}
          className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs hover:border-[#E9DDFC] hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-[#77758A] uppercase tracking-wider">Upcoming Sessions</span>
            <div className="w-9 h-9 rounded-xl bg-green-50 text-[#16A36A] flex items-center justify-center group-hover:scale-110 transition-transform">
              <CalendarDays className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-[#16A36A] font-mono tabular-nums">{upcomingSessions.length}</p>
          <p className="text-[11px] text-[#77758A] mt-1">{currentStudent.completedSessionsCount} completed</p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          {/* Active Peer Connections Quick Chat */}
          {accepted.length > 0 && (
            <div className="bg-white rounded-3xl p-6 border border-green-100 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#16A36A]" />
                  <h2 className="text-sm font-bold text-[#202033]">Active Peer Connections (Live Chat Ready)</h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('peer-chat')}
                  className="text-xs font-bold text-[#7546D8] hover:underline cursor-pointer"
                >
                  Open Peer Hub
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {accepted.slice(0, 4).map((req) => {
                  const peerName = req.senderId === currentStudent.id ? req.receiverName : req.senderName;
                  const peerBg = req.senderId === currentStudent.id ? req.receiverAvatarBg : req.senderAvatarBg;
                  return (
                    <div
                      key={req.id}
                      className="p-3.5 rounded-2xl bg-[#FAF9FD] border border-gray-100 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-9 h-9 rounded-xl text-white font-bold text-xs flex items-center justify-center shrink-0"
                          style={{ backgroundColor: peerBg || '#16A36A' }}
                        >
                          {peerName.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#202033] truncate">{peerName}</p>
                          <p className="text-[10px] text-[#77758A] truncate">
                            {req.teachingSkill} ⇄ {req.learningSkill}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenChat(req)}
                        className="px-3 py-1.5 bg-[#16A36A] hover:bg-green-700 text-white rounded-xl text-[11px] font-bold shrink-0 cursor-pointer"
                      >
                        Chat
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Top Mutual Skill Match Spotlight */}
          {topMutualMatch ? (
            <div className="bg-white rounded-3xl p-6 border border-[#A78BFA] shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#16A36A]" />
                  <span className="text-xs font-bold text-[#5425A8] uppercase tracking-wider">
                    Spotlight: Top Skill Match
                  </span>
                </div>
                <span className="text-xs font-bold bg-[#E9DDFC] text-[#5425A8] px-2.5 py-0.5 rounded-full flex items-center gap-1 font-mono">
                  <Sparkles className="w-3 h-3 text-[#7546D8]" />
                  <span>{topMutualMatch.matchPercentage}% Match</span>
                </span>
              </div>

              <div className="py-5">
                <div className="flex items-center gap-3.5">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-extrabold text-base shadow-md"
                    style={{ backgroundColor: topMutualMatch.student.avatarBg || '#7546D8' }}
                  >
                    {topMutualMatch.student.name.charAt(0)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-[#202033]">{topMutualMatch.student.name}</h3>
                      <span className="text-xs text-[#77758A]">({topMutualMatch.student.academicYear})</span>
                    </div>
                    <p className="text-xs text-[#77758A]">
                      {topMutualMatch.student.collegeName} · {topMutualMatch.student.branch}
                    </p>
                    <div className="flex items-center gap-2 text-[11px] text-amber-500 font-semibold mt-1">
                      <Star className="w-3 h-3 fill-current" />
                      <span>{topMutualMatch.student.rating.toFixed(1)} rating</span>
                      <span className="text-gray-400">
                        · {topMutualMatch.student.completedSessionsCount} sessions completed
                      </span>
                    </div>
                  </div>
                </div>

                <div className="my-4 p-4 bg-[#FAF9FD] rounded-2xl border border-gray-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-2.5 bg-white rounded-xl border border-green-100">
                    <span className="text-[10px] font-bold text-[#16A36A] uppercase tracking-wider block mb-1">
                      You Teach Them:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {topMutualMatch.whatYouTeachThem.length > 0 ? (
                        topMutualMatch.whatYouTeachThem.map((s) => (
                          <span key={s} className="px-2 py-0.5 bg-green-50 text-[#16A36A] rounded font-bold text-xs">
                            {s}
                          </span>
                        ))
                      ) : (
                        <span className="text-[11px] text-[#77758A]">Open to propose</span>
                      )}
                    </div>
                  </div>

                  <div className="p-2.5 bg-white rounded-xl border border-purple-100">
                    <span className="text-[10px] font-bold text-[#7546D8] uppercase tracking-wider block mb-1">
                      They Teach You:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {topMutualMatch.whatTheyTeachYou.length > 0 ? (
                        topMutualMatch.whatTheyTeachYou.map((s) => (
                          <span key={s} className="px-2 py-0.5 bg-[#E9DDFC] text-[#5425A8] rounded font-bold text-xs">
                            {s}
                          </span>
                        ))
                      ) : (
                        <span className="text-[11px] text-[#77758A]">Open to propose</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onViewProfile(topMutualMatch.student)}
                    className="px-4 py-2.5 text-xs font-semibold text-[#77758A] hover:bg-gray-100 rounded-xl transition-colors cursor-pointer"
                  >
                    View Full Profile
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onConnect(
                        topMutualMatch.student,
                        topMutualMatch.whatYouTeachThem[0],
                        topMutualMatch.whatTheyTeachYou[0]
                      )
                    }
                    className="px-5 py-2.5 bg-[#7546D8] hover:bg-[#5425A8] text-white text-xs font-bold rounded-xl shadow-md transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Repeat className="w-3.5 h-3.5" />
                    <span>Propose Skill Exchange</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-8 border border-gray-100 text-center space-y-3">
              <Sparkles className="w-9 h-9 text-[#7546D8] mx-auto" />
              <h3 className="text-sm font-bold text-[#202033]">Discover Peer Mentors Across Campuses</h3>
              <p className="text-xs text-[#77758A] max-w-md mx-auto">
                Add skills to your portfolio or browse Talent Profiles to send your first skill exchange request.
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('profiles')}
                  className="px-4 py-2 bg-[#7546D8] hover:bg-[#5425A8] text-white text-xs font-bold rounded-xl cursor-pointer"
                >
                  Browse Talent Profiles
                </button>
                <button
                  type="button"
                  onClick={onOpenAddSkill}
                  className="px-4 py-2 bg-[#FAF9FD] text-[#5425A8] border border-[#E9DDFC] text-xs font-bold rounded-xl cursor-pointer"
                >
                  Manage My Skills
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right 4 Columns: Profile Completion */}
        <div className="lg:col-span-4">
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-[#202033] uppercase tracking-wider">Profile Completion</h3>
              <span className="text-xs font-mono font-extrabold text-[#7546D8]">{completionScore}%</span>
            </div>

            <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden mb-4">
              <div
                className="bg-gradient-to-r from-[#7546D8] to-[#16A36A] h-full rounded-full transition-all duration-500"
                style={{ width: `${completionScore}%` }}
              />
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between text-[#77758A]">
                <span>Skills You Teach ({teachCount}/2)</span>
                {teachCount >= 2 ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#16A36A]" />
                ) : (
                  <button
                    type="button"
                    onClick={onOpenAddSkill}
                    className="text-[#7546D8] font-bold cursor-pointer hover:underline"
                  >
                    + Add
                  </button>
                )}
              </div>
              <div className="flex items-center justify-between text-[#77758A]">
                <span>Skills You Want to Learn ({learnCount}/2)</span>
                {learnCount >= 2 ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#16A36A]" />
                ) : (
                  <button
                    type="button"
                    onClick={onOpenAddSkill}
                    className="text-[#7546D8] font-bold cursor-pointer hover:underline"
                  >
                    + Add
                  </button>
                )}
              </div>
              <div className="flex items-center justify-between text-[#77758A]">
                <span>Bio &amp; Academic Details</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16A36A]" />
              </div>
            </div>

            {onEditProfile && (
              <button
                type="button"
                onClick={onEditProfile}
                className="w-full mt-4 py-2 bg-[#FAF9FD] hover:bg-[#E9DDFC] text-[#5425A8] border border-[#E9DDFC] rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Edit Profile Details
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
