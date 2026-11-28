import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldAlert,
  Users,
  Award,
  Sparkles,
  ArrowRightLeft,
  Calendar,
  BarChart3,
  Megaphone,
  Trash2,
  Plus,
  Search,
  LogOut,
  AlertTriangle,
  AlertCircle,
} from 'lucide-react';
import { cloudService, computeMatchesForStudent } from '../services/cloudService';
import {
  Announcement,
  ExchangeRequest,
  LearningSession,
  ReviewItem,
  SkillCategoryName,
  SkillItem,
  Student,
} from '../types';
import { INITIAL_SKILLS } from '../data/initialData';

interface AdminDashboardProps {
  onBackToStudentPortal: () => void;
  onAdminLogout: () => void | Promise<void>;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onBackToStudentPortal,
  onAdminLogout,
}) => {
  const [activeModule, setActiveModule] = useState<
    'OVERVIEW' | 'STUDENTS' | 'SKILLS' | 'REQUESTS' | 'SESSIONS' | 'ANALYTICS' | 'ANNOUNCEMENTS' | 'REVIEWS'
  >('OVERVIEW');

  const [students, setStudents] = useState<Student[]>([]);
  const [allSkills, setAllSkills] = useState<SkillItem[]>(INITIAL_SKILLS);
  const [allRequests, setAllRequests] = useState<ExchangeRequest[]>([]);
  const [allSessions, setAllSessions] = useState<LearningSession[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);

  const [studentSearch, setStudentSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [confirmDeleteStudentId, setConfirmDeleteStudentId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState<SkillCategoryName>('Programming');
  const [skillError, setSkillError] = useState<string | null>(null);

  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annPriority, setAnnPriority] = useState<'NORMAL' | 'HIGH' | 'URGENT'>('NORMAL');

  useEffect(() => {
    const unsubs = [
      cloudService.subscribeToAllStudentsAdmin(setStudents),
      cloudService.subscribeToAllRequestsAdmin(setAllRequests),
      cloudService.subscribeToAllSessionsAdmin(setAllSessions),
      cloudService.subscribeToCatalogSkills(setAllSkills),
      cloudService.subscribeToAnnouncements(setAnnouncements),
      cloudService.subscribeToReviews(setReviews),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  const stats = useMemo(() => {
    const activeStudents = students.filter((s) => s.status === 'ACTIVE');
    let mutualPairs = 0;
    activeStudents.forEach((st) => {
      mutualPairs += computeMatchesForStudent(st, activeStudents).filter((m) => m.matchType === 'MUTUAL').length;
    });

    return {
      totalStudents: students.length,
      activeStudents: activeStudents.length,
      totalMutualMatches: Math.floor(mutualPairs / 2),
      totalSkills: allSkills.length,
      totalRequests: allRequests.length,
      completedSessions: allSessions.filter((s) => s.status === 'COMPLETED').length,
      upcomingSessions: allSessions.filter((s) => s.status === 'UPCOMING').length,
    };
  }, [students, allSkills, allRequests, allSessions]);

  const skillAnalytics = useMemo(() => {
    const teachCounts: Record<string, number> = {};
    const learnCounts: Record<string, number> = {};

    students.forEach((st) => {
      st.skills.forEach((sk) => {
        if (sk.type === 'TEACH') {
          teachCounts[sk.skillName] = (teachCounts[sk.skillName] || 0) + 1;
        } else {
          learnCounts[sk.skillName] = (learnCounts[sk.skillName] || 0) + 1;
        }
      });
    });

    const total = Math.max(1, students.length);
    const topTeach = Object.entries(teachCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([skill, count]) => ({ skill, count, pct: Math.min(100, Math.round((count / total) * 100)) }));

    const topLearn = Object.entries(learnCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([skill, count]) => ({ skill, count, pct: Math.min(100, Math.round((count / total) * 100)) }));

    return { topTeach, topLearn };
  }, [students]);

  const handleToggleStatus = async (student: Student) => {
    try {
      setActionError(null);
      await cloudService.adminToggleStudentStatus(student);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update student status.');
    }
  };

  const handleDeleteStudent = async (id: string) => {
    try {
      setActionError(null);
      await cloudService.adminDeleteStudent(id);
      setConfirmDeleteStudentId(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete student.');
    }
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    setSkillError(null);
    if (!newSkillName.trim()) {
      setSkillError('Skill name cannot be empty.');
      return;
    }
    try {
      await cloudService.adminAddCatalogSkill(newSkillName.trim(), newSkillCategory);
      setNewSkillName('');
    } catch (err) {
      setSkillError(err instanceof Error ? err.message : 'Error adding skill.');
    }
  };

  const handleDeleteCatalogSkill = async (id: string) => {
    try {
      setActionError(null);
      await cloudService.adminDeleteCatalogSkill(id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not remove catalog skill.');
    }
  };

  const handleAddAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annContent.trim()) return;
    try {
      setActionError(null);
      await cloudService.adminAddAnnouncement(annTitle.trim(), annContent.trim(), annPriority);
      setAnnTitle('');
      setAnnContent('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not publish announcement.');
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      setActionError(null);
      await cloudService.adminDeleteAnnouncement(id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete announcement.');
    }
  };

  const handleDeleteReview = async (id: string) => {
    try {
      setActionError(null);
      await cloudService.adminDeleteReview(id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete review.');
    }
  };

  const filteredStudents = students.filter((s) => {
    if (branchFilter !== 'ALL' && !s.branch.toLowerCase().includes(branchFilter.toLowerCase())) return false;
    if (studentSearch.trim()) {
      const q = studentSearch.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        s.collegeName.toLowerCase().includes(q) ||
        s.branch.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-[#F8F7FC] flex flex-col text-[#202033]">
      {/* Admin Top Header */}
      <header className="bg-[#202033] text-white border-b border-gray-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#5425A8] flex items-center justify-center shadow">
              <ShieldAlert className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm sm:text-base tracking-tight">
                  PeerLearn Admin Console
                </span>
                <span className="text-[10px] bg-red-600 font-bold px-2 py-0.5 rounded uppercase">
                  Cloud Protected
                </span>
              </div>
              <p className="text-[10px] text-gray-400">Live Institutional Governance &amp; Moderation</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToStudentPortal}
              className="px-3 py-1.5 bg-[#5425A8] hover:bg-[#7546D8] text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Back to Student Portal
            </button>
            <button
              type="button"
              onClick={() => void onAdminLogout()}
              className="p-2 text-gray-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Admin Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full space-y-6">
        {actionError && (
          <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Module Switcher Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 bg-white p-2 rounded-2xl border border-gray-100 shadow-xs">
          {[
            { id: 'OVERVIEW', label: 'Overview KPIs', icon: BarChart3 },
            { id: 'STUDENTS', label: `Students (${students.length})`, icon: Users },
            { id: 'SKILLS', label: `Skill Catalog (${allSkills.length})`, icon: Award },
            { id: 'REQUESTS', label: `Requests (${allRequests.length})`, icon: ArrowRightLeft },
            { id: 'SESSIONS', label: `Sessions (${allSessions.length})`, icon: Calendar },
            { id: 'ANALYTICS', label: 'Analytics & Trends', icon: Sparkles },
            { id: 'ANNOUNCEMENTS', label: `Announcements (${announcements.length})`, icon: Megaphone },
            { id: 'REVIEWS', label: `Reviews (${reviews.length})`, icon: AlertTriangle },
          ].map((mod) => {
            const Icon = mod.icon;
            const isActive = activeModule === mod.id;
            return (
              <button
                type="button"
                key={mod.id}
                onClick={() => setActiveModule(mod.id as typeof activeModule)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                  isActive
                    ? 'bg-[#5425A8] text-white shadow-sm'
                    : 'text-[#77758A] hover:bg-gray-100 hover:text-[#202033]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{mod.label}</span>
              </button>
            );
          })}
        </div>

        {/* OVERVIEW MODULE */}
        {activeModule === 'OVERVIEW' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-xs">
                <span className="text-xs font-bold text-[#77758A] uppercase tracking-wider block mb-1">
                  Total Registered Students
                </span>
                <p className="text-3xl font-extrabold text-[#202033] font-mono tabular-nums">
                  {stats.totalStudents}
                </p>
                <p className="text-xs text-[#16A36A] font-semibold mt-1">
                  {stats.activeStudents} active student accounts
                </p>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-xs">
                <span className="text-xs font-bold text-[#77758A] uppercase tracking-wider block mb-1">
                  Mutual Skill Matches
                </span>
                <p className="text-3xl font-extrabold text-[#5425A8] font-mono tabular-nums">
                  {stats.totalMutualMatches}
                </p>
                <p className="text-xs text-[#77758A] mt-1">Algorithmic reciprocal pairs</p>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-xs">
                <span className="text-xs font-bold text-[#77758A] uppercase tracking-wider block mb-1">
                  Cataloged Skills
                </span>
                <p className="text-3xl font-extrabold text-[#7546D8] font-mono tabular-nums">
                  {stats.totalSkills}
                </p>
                <p className="text-xs text-[#77758A] mt-1">Spanning 7 primary categories</p>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-xs">
                <span className="text-xs font-bold text-[#77758A] uppercase tracking-wider block mb-1">
                  Exchange Proposals
                </span>
                <p className="text-3xl font-extrabold text-[#202033] font-mono tabular-nums">
                  {stats.totalRequests}
                </p>
                <p className="text-xs text-[#77758A] mt-1">Cloud peer exchange requests</p>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-xs">
                <span className="text-xs font-bold text-[#77758A] uppercase tracking-wider block mb-1">
                  Completed Sessions
                </span>
                <p className="text-3xl font-extrabold text-[#16A36A] font-mono tabular-nums">
                  {stats.completedSessions}
                </p>
                <p className="text-xs text-[#16A36A] font-semibold mt-1">Verified mentorship completed</p>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-xs">
                <span className="text-xs font-bold text-[#77758A] uppercase tracking-wider block mb-1">
                  Upcoming Sessions
                </span>
                <p className="text-3xl font-extrabold text-[#F5A623] font-mono tabular-nums">
                  {stats.upcomingSessions}
                </p>
                <p className="text-xs text-[#77758A] mt-1">Scheduled in cloud</p>
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-xs">
              <h3 className="text-sm font-bold text-[#202033] mb-4">Latest Exchange Requests</h3>
              {allRequests.length === 0 ? (
                <p className="text-xs text-[#77758A]">No exchange requests recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {allRequests.slice(0, 5).map((req) => (
                    <div key={req.id} className="p-3 bg-[#F8F7FC] rounded-2xl flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-[#202033]">{req.senderName}</span> ({req.senderCollege})
                        <span className="text-gray-400 mx-2">→</span>
                        <span className="font-bold text-[#202033]">{req.receiverName}</span> ({req.receiverCollege})
                        <div className="text-[11px] text-[#77758A] mt-0.5">
                          Exchange: <span className="text-[#16A36A] font-semibold">{req.teachingSkill}</span> ⇄{' '}
                          <span className="text-[#7546D8] font-semibold">{req.learningSkill}</span>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                          req.status === 'ACCEPTED'
                            ? 'bg-green-100 text-[#16A36A]'
                            : req.status === 'PENDING'
                            ? 'bg-amber-100 text-[#F5A623]'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STUDENTS MANAGEMENT MODULE */}
        {activeModule === 'STUDENTS' && (
          <div className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative w-full max-w-md">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search by student name, college, or branch..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#5425A8]"
                />
              </div>

              <select
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white text-[#202033]"
              >
                <option value="ALL">All Branches</option>
                <option value="Computer">Computer Science</option>
                <option value="Information">Information Technology</option>
                <option value="AI">AI &amp; Data Science</option>
                <option value="Electronics">ECE</option>
                <option value="Mechanical">Mechanical</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8F7FC] text-[#77758A] uppercase font-bold text-[10px] tracking-wider border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-3.5">Student</th>
                    <th className="px-6 py-3.5">College &amp; Branch</th>
                    <th className="px-6 py-3.5">Year</th>
                    <th className="px-6 py-3.5">Rating &amp; XP</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredStudents.map((student) => (
                    <tr key={student.id} className="hover:bg-[#FAF9FD] transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs text-white"
                            style={{ backgroundColor: student.avatarBg || '#7546D8' }}
                          >
                            {student.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-[#202033]">{student.name}</p>
                            <p className="text-[10px] text-[#77758A]">{student.skills.length} skills listed</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-medium text-[#202033]">{student.collegeName}</p>
                        <p className="text-[10px] text-[#77758A]">{student.branch}</p>
                      </td>
                      <td className="px-6 py-4 font-mono font-medium">{student.academicYear}</td>
                      <td className="px-6 py-4 font-mono">
                        <span className="text-amber-500 font-bold">★ {student.rating.toFixed(1)}</span>
                        <span className="text-[#5425A8] ml-2 font-bold">{student.xpPoints} XP</span>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                            student.status === 'ACTIVE'
                              ? 'bg-green-100 text-[#16A36A]'
                              : 'bg-red-100 text-red-600'
                          }`}
                        >
                          {student.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => void handleToggleStatus(student)}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                              student.status === 'ACTIVE'
                                ? 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                                : 'bg-green-50 text-green-800 hover:bg-green-100'
                            }`}
                          >
                            {student.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                          </button>
                          {confirmDeleteStudentId === student.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => void handleDeleteStudent(student.id)}
                                className="px-2.5 py-1 bg-red-600 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteStudentId(null)}
                                className="px-2 py-1 text-gray-500 hover:bg-gray-100 rounded-lg text-[11px] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteStudentId(student.id)}
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                              title="Delete Account"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SKILLS MANAGEMENT MODULE */}
        {activeModule === 'SKILLS' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 bg-white p-6 rounded-3xl border border-gray-100 shadow-xs h-fit space-y-4">
              <h3 className="text-sm font-bold text-[#202033] flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#5425A8]" />
                <span>Add New Skill to Catalog</span>
              </h3>

              {skillError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
                  {skillError}
                </div>
              )}

              <form onSubmit={handleAddSkill} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#202033] mb-1">Category</label>
                  <select
                    value={newSkillCategory}
                    onChange={(e) => setNewSkillCategory(e.target.value as SkillCategoryName)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#5425A8] bg-white"
                  >
                    <option value="Programming">Programming</option>
                    <option value="Web Development">Web Development</option>
                    <option value="Data and AI">Data and AI</option>
                    <option value="Career Skills">Career Skills</option>
                    <option value="Communication">Communication</option>
                    <option value="Creative">Creative</option>
                    <option value="Cloud and DevOps">Cloud and DevOps</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202033] mb-1">Skill Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Next.js, Rust, Snowflake, Terraform"
                    value={newSkillName}
                    onChange={(e) => setNewSkillName(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#5425A8]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#5425A8] hover:bg-[#202033] text-white text-xs font-bold rounded-xl shadow transition-colors cursor-pointer"
                >
                  Publish Skill to Catalog
                </button>
              </form>
            </div>

            <div className="lg:col-span-8 bg-white p-6 rounded-3xl border border-gray-100 shadow-xs">
              <h3 className="text-sm font-bold text-[#202033] mb-4">
                Active Catalog Skills ({allSkills.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {allSkills.map((sk) => {
                  const isCustomCloudSkill = sk.id.startsWith('cat_');
                  return (
                    <div
                      key={sk.id}
                      className="p-3 bg-[#F8F7FC] rounded-2xl border border-gray-100 flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#202033]">{sk.name}</p>
                        <p className="text-[10px] text-[#77758A]">{sk.category}</p>
                      </div>
                      {isCustomCloudSkill && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteCatalogSkill(sk.id)}
                          className="text-gray-400 hover:text-red-600 p-1 cursor-pointer"
                          title="Remove from catalog"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* REQUESTS MODULE */}
        {activeModule === 'REQUESTS' && (
          <div className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-gray-100">
              <h3 className="text-sm font-bold text-[#202033]">Campus Exchange Audit Logs ({allRequests.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8F7FC] text-[#77758A] uppercase font-bold text-[10px] tracking-wider border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-3.5">Sender</th>
                    <th className="px-6 py-3.5">Receiver</th>
                    <th className="px-6 py-3.5">Offered Skill</th>
                    <th className="px-6 py-3.5">Requested Skill</th>
                    <th className="px-6 py-3.5">Mode</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {allRequests.map((r) => (
                    <tr key={r.id} className="hover:bg-[#FAF9FD]">
                      <td className="px-6 py-3.5 font-bold text-[#202033]">{r.senderName}</td>
                      <td className="px-6 py-3.5 font-bold text-[#202033]">{r.receiverName}</td>
                      <td className="px-6 py-3.5 text-[#16A36A] font-semibold">{r.teachingSkill}</td>
                      <td className="px-6 py-3.5 text-[#7546D8] font-semibold">{r.learningSkill}</td>
                      <td className="px-6 py-3.5">{r.preferredMode}</td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                            r.status === 'ACCEPTED'
                              ? 'bg-green-100 text-[#16A36A]'
                              : r.status === 'PENDING'
                              ? 'bg-amber-100 text-[#F5A623]'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-gray-400 font-mono text-[11px]">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SESSIONS MODULE */}
        {activeModule === 'SESSIONS' && (
          <div className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-gray-100">
              <h3 className="text-sm font-bold text-[#202033]">Campus Learning Sessions ({allSessions.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8F7FC] text-[#77758A] uppercase font-bold text-[10px] tracking-wider border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-3.5">Mentor</th>
                    <th className="px-6 py-3.5">Learner</th>
                    <th className="px-6 py-3.5">Topic</th>
                    <th className="px-6 py-3.5">Date &amp; Time</th>
                    <th className="px-6 py-3.5">Mode</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {allSessions.map((s) => (
                    <tr key={s.id} className="hover:bg-[#FAF9FD]">
                      <td className="px-6 py-3.5 font-bold text-[#202033]">{s.mentorName}</td>
                      <td className="px-6 py-3.5 font-bold text-[#202033]">{s.learnerName}</td>
                      <td className="px-6 py-3.5 font-semibold text-[#5425A8]">{s.skillName}</td>
                      <td className="px-6 py-3.5 font-mono text-[11px] text-[#77758A]">
                        {s.date} {s.time}
                      </td>
                      <td className="px-6 py-3.5">{s.mode}</td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                            s.status === 'COMPLETED'
                              ? 'bg-green-100 text-[#16A36A]'
                              : s.status === 'UPCOMING'
                              ? 'bg-amber-100 text-[#F5A623]'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 font-mono text-amber-500 font-bold">
                        {s.mentorRating ? `★ ${s.mentorRating}` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ANALYTICS MODULE */}
        {activeModule === 'ANALYTICS' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-xs">
              <h3 className="text-sm font-bold text-[#202033] mb-2">Most Offered Skills (Mentors)</h3>
              <p className="text-xs text-[#77758A] mb-4">Live count of skills listed as TEACH across registered students</p>

              {skillAnalytics.topTeach.length === 0 ? (
                <p className="text-xs text-[#77758A]">No teaching skills recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {skillAnalytics.topTeach.map((item) => (
                    <div key={item.skill} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="font-semibold text-[#202033]">{item.skill}</span>
                        <span className="font-mono text-[#77758A]">
                          {item.count} mentors ({item.pct}%)
                        </span>
                      </div>
                      <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                        <div className="bg-[#7546D8] h-full rounded-full" style={{ width: `${item.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-xs">
              <h3 className="text-sm font-bold text-[#202033] mb-2">Most Demanded Skills (Learners)</h3>
              <p className="text-xs text-[#77758A] mb-4">Live count of skills listed as LEARN across registered students</p>

              {skillAnalytics.topLearn.length === 0 ? (
                <p className="text-xs text-[#77758A]">No learning goals recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {skillAnalytics.topLearn.map((item) => (
                    <div key={item.skill} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="font-semibold text-[#202033]">{item.skill}</span>
                        <span className="font-mono text-[#77758A]">
                          {item.count} seekers ({item.pct}%)
                        </span>
                      </div>
                      <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                        <div className="bg-[#16A36A] h-full rounded-full" style={{ width: `${item.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ANNOUNCEMENTS MODULE */}
        {activeModule === 'ANNOUNCEMENTS' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-gray-100 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-[#202033] flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#5425A8]" />
                <span>Broadcast New Announcement</span>
              </h3>
              <form onSubmit={handleAddAnnouncement} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#202033] mb-1">Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. End-Semester Peer Mentorship Hackathon"
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#5425A8]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202033] mb-1">Announcement Content</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Provide details about dates, bonus XP, or campus guidelines..."
                    value={annContent}
                    onChange={(e) => setAnnContent(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#5425A8]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202033] mb-1">Priority</label>
                  <select
                    value={annPriority}
                    onChange={(e) => setAnnPriority(e.target.value as 'NORMAL' | 'HIGH' | 'URGENT')}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white text-[#202033]"
                  >
                    <option value="NORMAL">Normal Priority</option>
                    <option value="HIGH">High Priority</option>
                    <option value="URGENT">Urgent Alert</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#5425A8] hover:bg-[#202033] text-white text-xs font-bold rounded-xl shadow transition-colors cursor-pointer"
                >
                  Broadcast to Student Dashboards
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-4">
              {announcements.length === 0 ? (
                <div className="bg-white p-8 rounded-2xl border border-gray-100 text-center text-xs text-[#77758A]">
                  No active announcements yet. Publish one from the form to display on all student dashboards.
                </div>
              ) : (
                announcements.map((ann) => (
                  <div
                    key={ann.id}
                    className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-[#202033]">{ann.title}</h4>
                        <span className="text-[10px] font-bold bg-[#E9DDFC] text-[#5425A8] px-2 py-0.5 rounded">
                          {ann.priority}
                        </span>
                      </div>
                      <p className="text-xs text-[#77758A] leading-relaxed">{ann.content}</p>
                      <p className="text-[10px] text-gray-400 font-mono">
                        Posted on {new Date(ann.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteAnnouncement(ann.id)}
                      className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg cursor-pointer"
                      title="Delete Announcement"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* REVIEWS MODULE */}
        {activeModule === 'REVIEWS' && (
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-[#202033]">Peer Reviews &amp; Moderation</h3>
            {reviews.length === 0 ? (
              <p className="text-xs text-[#77758A]">No peer reviews submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-4 bg-[#F8F7FC] rounded-2xl border border-gray-100 flex items-start justify-between gap-4 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-[#202033]">{rev.fromStudentName}</span>
                        <span className="text-gray-400">reviewed</span>
                        <span className="font-bold text-[#5425A8]">{rev.toStudentName}</span>
                        <span className="text-amber-500 font-bold ml-2">★ {rev.rating}/5</span>
                      </div>
                      <p className="text-[#77758A] italic">"{rev.comment}"</p>
                      <span className="text-[10px] text-gray-400 font-mono">{rev.date}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteReview(rev.id)}
                      className="text-red-500 hover:text-red-700 text-[11px] font-bold cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
