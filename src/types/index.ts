export type ProficiencyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type SkillCategoryName =
  | 'Programming'
  | 'Web Development'
  | 'Data and AI'
  | 'Career Skills'
  | 'Communication'
  | 'Creative'
  | 'Cloud and DevOps';

export interface SkillItem {
  id: string;
  name: string;
  category: SkillCategoryName;
  iconName?: string;
  popular?: boolean;
}

export interface StudentSkill {
  id: string;
  skillName: string;
  category: SkillCategoryName;
  proficiency: ProficiencyLevel;
  type: 'TEACH' | 'LEARN';
  yearsExperienceOrGoal?: string;
}

export interface Student {
  id: string;
  uid?: string;
  name: string;
  email?: string;
  collegeName: string;
  branch: string;
  academicYear: '1st Year' | '2nd Year' | '3rd Year' | '4th Year' | string;
  avatarUrl?: string;
  avatarBg?: string;
  avatarColor?: string;
  bio?: string;
  availability: 'Available' | 'Busy' | 'Weekends Only';
  rating: number;
  reviewCount: number;
  xpPoints: number;
  completedSessionsCount: number;
  badges: string[];
  skills: StudentSkill[];
  status: 'ACTIVE' | 'DEACTIVATED';
  createdAt: string;
}

export interface MutualSkillMatch {
  student: Student;
  matchType: 'MUTUAL' | 'ONE_WAY_TEACH' | 'ONE_WAY_LEARN';
  matchPercentage: number;
  whatYouTeachThem: string[];
  whatTheyTeachYou: string[];
}

export type RequestStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';

export interface ExchangeRequest {
  id: string;
  senderId: string;
  senderName: string;
  senderCollege: string;
  senderAvatarBg?: string;
  receiverId: string;
  receiverName: string;
  receiverCollege: string;
  receiverAvatarBg?: string;
  participants: string[];
  teachingSkill: string;
  learningSkill: string;
  message: string;
  preferredMode: 'Online' | 'Offline' | 'Either';
  status: RequestStatus;
  createdAt: string;
  createdAtMs?: number;
  updatedAt?: string;
}

export interface ChatMessage {
  id: string;
  requestId: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: string;
  createdAtMs?: number;
  attachmentName?: string;
  attachmentSize?: number;
  attachmentDataUrl?: string;
}

export interface SharedNote {
  id: string;
  requestId: string;
  authorId: string;
  authorName: string;
  title: string;
  content: string;
  skillName: string;
  category?: SkillCategoryName;
  type: 'NOTE' | 'CODE' | 'RESOURCE_LINK';
  url?: string;
  createdAt: string;
  createdAtMs?: number;
}

export interface StudentNotification {
  id: string;
  recipientId?: string;
  senderId?: string;
  title: string;
  message: string;
  type: 'REQUEST_RECEIVED' | 'REQUEST_ACCEPTED' | 'REQUEST_REJECTED' | 'SESSION_SCHEDULED' | 'NEW_MESSAGE' | string;
  relatedRequestId?: string;
  read: boolean;
  createdAt: string;
  createdAtMs?: number;
}

export type SessionStatus = 'UPCOMING' | 'COMPLETED' | 'CANCELLED';

export interface LearningSession {
  id: string;
  requestId: string;
  mentorId: string;
  mentorName: string;
  learnerId: string;
  learnerName: string;
  participants: string[];
  createdBy: string;
  skillName: string;
  date: string;
  time: string;
  durationMinutes: number;
  mode: 'Online' | 'Offline';
  meetingLinkOrVenue: string;
  description: string;
  status: SessionStatus;
  notes?: string;
  createdAt: string;
  createdAtMs?: number;
  completedAt?: string;
  mentorRating?: number;
  learnerRating?: number;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: 'NORMAL' | 'HIGH' | 'URGENT';
  author: string;
  createdAt: string;
  createdAtMs?: number;
}

export interface ReviewItem {
  id: string;
  fromStudentId?: string;
  fromStudentName: string;
  toStudentId?: string;
  toStudentName: string;
  rating: number;
  comment: string;
  date: string;
  reported?: boolean;
}
