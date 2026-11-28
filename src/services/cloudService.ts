import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  Announcement,
  ChatMessage,
  ExchangeRequest,
  LearningSession,
  MutualSkillMatch,
  ProficiencyLevel,
  ReviewItem,
  SharedNote,
  SkillCategoryName,
  SkillItem,
  Student,
  StudentNotification,
  StudentSkill,
} from '../types';
import { INITIAL_SKILLS } from '../data/initialData';

const AVATAR_PALETTE = ['#7546D8', '#5425A8', '#16A36A', '#2563EB', '#D97706', '#E05252'];

const clampString = (value: string | undefined | null, maxLen: number): string =>
  (value ?? '').trim().slice(0, maxLen);

const generateSafeId = (prefix: string): string => {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
};

const timestampToIso = (val: unknown): { iso: string; ms: number } => {
  if (val instanceof Timestamp) {
    const d = val.toDate();
    return { iso: d.toISOString(), ms: d.getTime() };
  }
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    const d = (val as { toDate: () => Date }).toDate();
    return { iso: d.toISOString(), ms: d.getTime() };
  }
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return { iso: val, ms: Number.isNaN(parsed) ? Date.now() : parsed };
  }
  const now = new Date();
  return { iso: now.toISOString(), ms: now.getTime() };
};

const mapStudentDoc = (id: string, data: Record<string, unknown>, privateEmail?: string): Student => {
  const { iso } = timestampToIso(data.createdAt);
  const rawSkills = Array.isArray(data.skills) ? data.skills : [];
  const skills: StudentSkill[] = rawSkills.map((sk: any, idx: number) => ({
    id: String(sk?.id || `sk_${idx}`),
    skillName: String(sk?.skillName || ''),
    category: (sk?.category || 'Programming') as SkillCategoryName,
    proficiency: (sk?.proficiency || 'Intermediate') as ProficiencyLevel,
    type: sk?.type === 'LEARN' ? 'LEARN' : 'TEACH',
    yearsExperienceOrGoal: sk?.yearsExperienceOrGoal ? String(sk.yearsExperienceOrGoal) : '',
  }));

  return {
    id,
    uid: String(data.uid || id),
    name: String(data.name || 'Student'),
    email: privateEmail,
    collegeName: String(data.collegeName || 'University Campus'),
    branch: String(data.branch || 'Computer Science'),
    academicYear: String(data.academicYear || '3rd Year'),
    avatarUrl: data.avatarUrl ? String(data.avatarUrl) : undefined,
    avatarBg: String(data.avatarBg || '#7546D8'),
    bio: String(data.bio || ''),
    availability: (data.availability || 'Available') as Student['availability'],
    rating: typeof data.rating === 'number' ? data.rating : 5,
    reviewCount: typeof data.reviewCount === 'number' ? data.reviewCount : 0,
    xpPoints: typeof data.xpPoints === 'number' ? data.xpPoints : 100,
    completedSessionsCount: typeof data.completedSessionsCount === 'number' ? data.completedSessionsCount : 0,
    badges: Array.isArray(data.badges) ? data.badges.map(String) : [],
    skills,
    status: data.status === 'DEACTIVATED' ? 'DEACTIVATED' : 'ACTIVE',
    createdAt: iso,
  };
};

const mapExchangeRequestDoc = (id: string, data: Record<string, unknown>): ExchangeRequest => {
  const { iso, ms } = timestampToIso(data.createdAt);
  const updated = data.updatedAt ? timestampToIso(data.updatedAt).iso : undefined;
  return {
    id,
    senderId: String(data.senderId || ''),
    senderName: String(data.senderName || ''),
    senderCollege: String(data.senderCollege || ''),
    senderAvatarBg: String(data.senderAvatarBg || '#7546D8'),
    receiverId: String(data.receiverId || ''),
    receiverName: String(data.receiverName || ''),
    receiverCollege: String(data.receiverCollege || ''),
    receiverAvatarBg: String(data.receiverAvatarBg || '#5425A8'),
    participants: Array.isArray(data.participants) ? data.participants.map(String) : [],
    teachingSkill: String(data.teachingSkill || ''),
    learningSkill: String(data.learningSkill || ''),
    message: String(data.message || ''),
    preferredMode: (data.preferredMode || 'Online') as ExchangeRequest['preferredMode'],
    status: (data.status || 'PENDING') as ExchangeRequest['status'],
    createdAt: iso,
    createdAtMs: ms,
    updatedAt: updated,
  };
};

const mapChatMessageDoc = (id: string, data: Record<string, unknown>): ChatMessage => {
  const { iso, ms } = timestampToIso(data.createdAt);
  return {
    id,
    requestId: String(data.requestId || ''),
    senderId: String(data.senderId || ''),
    senderName: String(data.senderName || ''),
    text: String(data.text || ''),
    timestamp: new Date(iso).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
    createdAtMs: ms,
    attachmentName: data.attachmentName ? String(data.attachmentName) : undefined,
    attachmentSize: typeof data.attachmentSize === 'number' ? data.attachmentSize : undefined,
    attachmentDataUrl: data.attachmentDataUrl ? String(data.attachmentDataUrl) : undefined,
  };
};

const mapSharedNoteDoc = (id: string, data: Record<string, unknown>): SharedNote => {
  const { iso, ms } = timestampToIso(data.createdAt);
  return {
    id,
    requestId: String(data.requestId || ''),
    authorId: String(data.authorId || ''),
    authorName: String(data.authorName || ''),
    title: String(data.title || ''),
    content: String(data.content || ''),
    skillName: String(data.skillName || ''),
    type: (data.type || 'NOTE') as SharedNote['type'],
    url: data.url ? String(data.url) : undefined,
    createdAt: iso,
    createdAtMs: ms,
  };
};

const mapSessionDoc = (id: string, data: Record<string, unknown>): LearningSession => {
  const { iso, ms } = timestampToIso(data.createdAt);
  return {
    id,
    requestId: String(data.requestId || ''),
    mentorId: String(data.mentorId || ''),
    mentorName: String(data.mentorName || ''),
    learnerId: String(data.learnerId || ''),
    learnerName: String(data.learnerName || ''),
    participants: Array.isArray(data.participants) ? data.participants.map(String) : [],
    createdBy: String(data.createdBy || ''),
    skillName: String(data.skillName || ''),
    date: String(data.date || ''),
    time: String(data.time || ''),
    durationMinutes: typeof data.durationMinutes === 'number' ? data.durationMinutes : 60,
    mode: data.mode === 'Offline' ? 'Offline' : 'Online',
    meetingLinkOrVenue: String(data.meetingLinkOrVenue || ''),
    description: String(data.description || ''),
    status: (data.status || 'UPCOMING') as LearningSession['status'],
    notes: data.notes ? String(data.notes) : undefined,
    mentorRating: typeof data.mentorRating === 'number' ? data.mentorRating : undefined,
    createdAt: iso,
    createdAtMs: ms,
  };
};

const mapNotificationDoc = (id: string, data: Record<string, unknown>): StudentNotification => {
  const { iso, ms } = timestampToIso(data.createdAt);
  return {
    id,
    recipientId: String(data.recipientId || ''),
    senderId: String(data.senderId || ''),
    title: String(data.title || ''),
    message: String(data.message || ''),
    type: String(data.type || 'REQUEST_RECEIVED'),
    relatedRequestId: data.relatedRequestId ? String(data.relatedRequestId) : undefined,
    read: Boolean(data.read),
    createdAt: iso,
    createdAtMs: ms,
  };
};

export function computeMatchesForStudent(
  currentStudent: Student | null,
  allStudents: Student[]
): MutualSkillMatch[] {
  if (!currentStudent) return [];

  const myTeach = currentStudent.skills
    .filter((s) => s.type === 'TEACH')
    .map((s) => s.skillName.toLowerCase());
  const myLearn = currentStudent.skills
    .filter((s) => s.type === 'LEARN')
    .map((s) => s.skillName.toLowerCase());

  const matches: MutualSkillMatch[] = [];

  for (const peer of allStudents) {
    if (peer.id === currentStudent.id || peer.status !== 'ACTIVE') continue;

    const peerTeach = peer.skills.filter((s) => s.type === 'TEACH');
    const peerLearn = peer.skills.filter((s) => s.type === 'LEARN');

    const whatYouTeachThem = peerLearn
      .filter((s) => myTeach.includes(s.skillName.toLowerCase()))
      .map((s) => s.skillName);

    const whatTheyTeachYou = peerTeach
      .filter((s) => myLearn.includes(s.skillName.toLowerCase()))
      .map((s) => s.skillName);

    if (whatYouTeachThem.length === 0 && whatTheyTeachYou.length === 0) continue;

    const isMutual = whatYouTeachThem.length > 0 && whatTheyTeachYou.length > 0;
    const matchType: MutualSkillMatch['matchType'] = isMutual
      ? 'MUTUAL'
      : whatYouTeachThem.length > 0
      ? 'ONE_WAY_TEACH'
      : 'ONE_WAY_LEARN';

    const matchPercentage = isMutual
      ? Math.min(100, 85 + (whatYouTeachThem.length + whatTheyTeachYou.length - 2) * 5)
      : Math.min(80, 55 + (whatYouTeachThem.length + whatTheyTeachYou.length) * 10);

    matches.push({
      student: peer,
      matchType,
      matchPercentage,
      whatYouTeachThem: Array.from(new Set(whatYouTeachThem)),
      whatTheyTeachYou: Array.from(new Set(whatTheyTeachYou)),
    });
  }

  return matches.sort((a, b) => {
    if (a.matchType === 'MUTUAL' && b.matchType !== 'MUTUAL') return -1;
    if (a.matchType !== 'MUTUAL' && b.matchType === 'MUTUAL') return 1;
    return b.matchPercentage - a.matchPercentage;
  });
}

export const cloudService = {
  // Check if user is an administrator
  async checkIsAdmin(uid: string, email?: string | null, emailVerified?: boolean): Promise<boolean> {
    if (!emailVerified) return false;
    if (email && email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
      return true;
    }
    try {
      const snap = await getDoc(doc(db, 'admins', uid));
      return snap.exists();
    } catch {
      return false;
    }
  },

  // Get a single student profile
  async getStudentProfile(uid: string, email?: string | null): Promise<Student | null> {
    const path = `students/${uid}`;
    try {
      const snap = await getDoc(doc(db, 'students', uid));
      if (!snap.exists()) return null;
      return mapStudentDoc(snap.id, snap.data() as Record<string, unknown>, email || undefined);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  // Create student public profile + isolated PII record atomically
  async createStudentProfile(params: {
    uid: string;
    email: string;
    fullName: string;
    collegeName: string;
    branch: string;
    academicYear: string;
    bio?: string;
    avatarUrl?: string;
    teachSkill?: string;
    learnSkill?: string;
  }): Promise<Student> {
    const path = `students/${params.uid}`;
    const validYears = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
    const academicYear = validYears.includes(params.academicYear) ? params.academicYear : '3rd Year';
    const avatarBg = AVATAR_PALETTE[Math.floor(Math.random() * AVATAR_PALETTE.length)];

    const initialSkills: StudentSkill[] = [];
    if (params.teachSkill?.trim()) {
      const cat = (INITIAL_SKILLS.find((s) => s.name === params.teachSkill)?.category || 'Programming') as SkillCategoryName;
      initialSkills.push({
        id: generateSafeId('sk'),
        skillName: clampString(params.teachSkill, 80),
        category: cat,
        proficiency: 'Intermediate',
        type: 'TEACH',
        yearsExperienceOrGoal: 'Hands-on experience and peer mentoring',
      });
    }
    if (params.learnSkill?.trim()) {
      const cat = (INITIAL_SKILLS.find((s) => s.name === params.learnSkill)?.category || 'Programming') as SkillCategoryName;
      initialSkills.push({
        id: generateSafeId('sk'),
        skillName: clampString(params.learnSkill, 80),
        category: cat,
        proficiency: 'Beginner',
        type: 'LEARN',
        yearsExperienceOrGoal: 'Looking for a peer mentor to learn together',
      });
    }

    const publicPayload: Record<string, unknown> = {
      uid: params.uid,
      name: clampString(params.fullName, 100) || 'Student',
      collegeName: clampString(params.collegeName, 150) || 'University Campus',
      branch: clampString(params.branch, 120) || 'Computer Science',
      academicYear,
      avatarBg,
      bio: clampString(
        params.bio || 'Excited to exchange technical and creative skills with fellow students!',
        600
      ),
      availability: 'Available',
      rating: 5,
      reviewCount: 0,
      xpPoints: 100,
      completedSessionsCount: 0,
      badges: ['PeerLearn Member'],
      skills: initialSkills,
      status: 'ACTIVE',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (params.avatarUrl && params.avatarUrl.trim()) {
      publicPayload.avatarUrl = clampString(params.avatarUrl, 500);
    }

    const privatePayload = {
      uid: params.uid,
      email: clampString(params.email.toLowerCase(), 200),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'students', params.uid), publicPayload);
      batch.set(doc(db, 'studentPrivate', params.uid), privatePayload);
      await batch.commit();

      const created = await this.getStudentProfile(params.uid, params.email);
      if (!created) throw new Error('Profile created but could not be reloaded.');
      return created;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  // Subscribe to current student's profile in real time
  subscribeToStudentProfile(
    uid: string,
    email: string | undefined,
    onUpdate: (student: Student | null) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = `students/${uid}`;
    return onSnapshot(
      doc(db, 'students', uid),
      (snap) => {
        if (!snap.exists()) {
          onUpdate(null);
          return;
        }
        onUpdate(mapStudentDoc(snap.id, snap.data() as Record<string, unknown>, email));
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, path);
        } catch (err) {
          onError?.(err as Error);
        }
      }
    );
  },

  // Subscribe to all ACTIVE peer students in real time
  subscribeToActiveStudents(
    onUpdate: (students: Student[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'students';
    const q = query(collection(db, 'students'), where('status', '==', 'ACTIVE'));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => mapStudentDoc(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.xpPoints - a.xpPoints);
        onUpdate(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (err) {
          onError?.(err as Error);
        }
      }
    );
  },

  // Update student profile fields
  async updateStudentProfile(
    uid: string,
    updates: {
      name?: string;
      collegeName?: string;
      branch?: string;
      academicYear?: string;
      bio?: string;
      avatarUrl?: string;
      availability?: 'Available' | 'Busy' | 'Weekends Only';
      skills?: StudentSkill[];
    }
  ): Promise<void> {
    const path = `students/${uid}`;
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };

    if (updates.name !== undefined) payload.name = clampString(updates.name, 100);
    if (updates.collegeName !== undefined) payload.collegeName = clampString(updates.collegeName, 150);
    if (updates.branch !== undefined) payload.branch = clampString(updates.branch, 120);
    if (updates.academicYear !== undefined) {
      const validYears = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
      payload.academicYear = validYears.includes(updates.academicYear) ? updates.academicYear : '3rd Year';
    }
    if (updates.bio !== undefined) payload.bio = clampString(updates.bio, 600);
    if (updates.avatarUrl !== undefined) payload.avatarUrl = clampString(updates.avatarUrl, 500);
    if (updates.availability !== undefined) payload.availability = updates.availability;
    if (updates.skills !== undefined) {
      payload.skills = updates.skills.slice(0, 30).map((s) => ({
        id: clampString(s.id || generateSafeId('sk'), 64),
        skillName: clampString(s.skillName, 100),
        category: s.category,
        proficiency: s.proficiency,
        type: s.type,
        yearsExperienceOrGoal: clampString(s.yearsExperienceOrGoal, 250),
      }));
    }

    try {
      await updateDoc(doc(db, 'students', uid), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  // Subscribe to current student's exchange requests in real time (cross-device!)
  subscribeToMyExchangeRequests(
    uid: string,
    onUpdate: (requests: ExchangeRequest[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'exchangeRequests';
    const q = query(
      collection(db, 'exchangeRequests'),
      where('participants', 'array-contains', uid)
    );
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => mapExchangeRequestDoc(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        onUpdate(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (err) {
          onError?.(err as Error);
        }
      }
    );
  },

  // Send an exchange request + notify receiver
  async sendExchangeRequest(params: {
    sender: Student;
    receiver: Student;
    teachingSkill: string;
    learningSkill: string;
    message: string;
    preferredMode: 'Online' | 'Offline' | 'Either';
  }): Promise<string> {
    const requestId = generateSafeId('req');
    const path = `exchangeRequests/${requestId}`;

    const requestPayload = {
      senderId: params.sender.id,
      senderName: clampString(params.sender.name, 100),
      senderCollege: clampString(params.sender.collegeName, 150),
      senderAvatarBg: clampString(params.sender.avatarBg || '#7546D8', 20),
      receiverId: params.receiver.id,
      receiverName: clampString(params.receiver.name, 100),
      receiverCollege: clampString(params.receiver.collegeName, 150),
      receiverAvatarBg: clampString(params.receiver.avatarBg || '#5425A8', 20),
      participants: [params.sender.id, params.receiver.id],
      teachingSkill: clampString(params.teachingSkill, 100),
      learningSkill: clampString(params.learningSkill, 100),
      message: clampString(params.message, 1000),
      preferredMode: params.preferredMode,
      status: 'PENDING',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'exchangeRequests', requestId), requestPayload);

      // Notify receiver in real time
      await this.createNotification({
        recipientId: params.receiver.id,
        senderId: params.sender.id,
        title: `New Skill Exchange Request from ${params.sender.name}`,
        message: `${params.sender.name} offers ${params.teachingSkill} in exchange for ${params.learningSkill}.`,
        type: 'REQUEST_RECEIVED',
        relatedRequestId: requestId,
      });

      return requestId;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  // Accept a PENDING exchange request (receiver only) + notify sender
  async acceptExchangeRequest(request: ExchangeRequest, currentStudent: Student): Promise<void> {
    const path = `exchangeRequests/${request.id}`;
    try {
      await updateDoc(doc(db, 'exchangeRequests', request.id), {
        status: 'ACCEPTED',
        updatedAt: serverTimestamp(),
      });

      await this.createNotification({
        recipientId: request.senderId,
        senderId: currentStudent.id,
        title: `${currentStudent.name} Accepted Your Exchange!`,
        message: `Private Peer Chat & Shared Notes are now unlocked for ${request.teachingSkill} ⇄ ${request.learningSkill}.`,
        type: 'REQUEST_ACCEPTED',
        relatedRequestId: request.id,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  // Reject a PENDING exchange request (receiver only)
  async rejectExchangeRequest(request: ExchangeRequest, currentStudent: Student): Promise<void> {
    const path = `exchangeRequests/${request.id}`;
    try {
      await updateDoc(doc(db, 'exchangeRequests', request.id), {
        status: 'REJECTED',
        updatedAt: serverTimestamp(),
      });

      await this.createNotification({
        recipientId: request.senderId,
        senderId: currentStudent.id,
        title: `Exchange Request Declined`,
        message: `${currentStudent.name} declined your exchange request for ${request.teachingSkill} ⇄ ${request.learningSkill}.`,
        type: 'REQUEST_REJECTED',
        relatedRequestId: request.id,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  // Cancel a PENDING exchange request (sender only)
  async cancelExchangeRequest(requestId: string): Promise<void> {
    const path = `exchangeRequests/${requestId}`;
    try {
      await updateDoc(doc(db, 'exchangeRequests', requestId), {
        status: 'CANCELLED',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  // Real-Time Peer-to-Peer Chat Messages Listener
  subscribeToMessages(
    requestId: string,
    currentUid: string,
    onUpdate: (messages: ChatMessage[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = `exchangeRequests/${requestId}/messages`;
    const q = query(
      collection(db, 'exchangeRequests', requestId, 'messages'),
      where('participants', 'array-contains', currentUid)
    );
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => mapChatMessageDoc(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
        onUpdate(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (err) {
          onError?.(err as Error);
        }
      }
    );
  },

  // Send a real-time chat message (works across devices immediately!)
  async sendMessage(request: ExchangeRequest, sender: Student, text: string): Promise<void> {
    const msgId = generateSafeId('msg');
    const path = `exchangeRequests/${request.id}/messages/${msgId}`;
    const trimmed = clampString(text, 2000);
    if (!trimmed) return;

    const payload = {
      requestId: request.id,
      senderId: sender.id,
      senderName: clampString(sender.name, 100),
      participants: request.participants,
      text: trimmed,
      createdAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'exchangeRequests', request.id, 'messages', msgId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  // Send a file attachment inside real-time chat (<= 380 KB so Firestore stores it directly across devices)
  async sendMessageAttachment(request: ExchangeRequest, sender: Student, file: File): Promise<void> {
    if (file.size > 380 * 1024) {
      throw new Error('Attachments must be 380 KB or smaller for instant cloud sync.');
    }

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Could not read the selected file.'));
      reader.readAsDataURL(file);
    });

    if (dataUrl.length > 640000) {
      throw new Error('Encoded file is too large for instant cloud sync. Please pick a smaller file.');
    }

    const msgId = generateSafeId('msg');
    const path = `exchangeRequests/${request.id}/messages/${msgId}`;

    const payload = {
      requestId: request.id,
      senderId: sender.id,
      senderName: clampString(sender.name, 100),
      participants: request.participants,
      text: '',
      attachmentName: clampString(file.name, 200),
      attachmentSize: file.size,
      attachmentDataUrl: dataUrl,
      createdAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'exchangeRequests', request.id, 'messages', msgId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  // Real-Time Shared Study Notes Listener
  subscribeToNotes(
    requestId: string,
    currentUid: string,
    onUpdate: (notes: SharedNote[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = `exchangeRequests/${requestId}/notes`;
    const q = query(
      collection(db, 'exchangeRequests', requestId, 'notes'),
      where('participants', 'array-contains', currentUid)
    );
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => mapSharedNoteDoc(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        onUpdate(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (err) {
          onError?.(err as Error);
        }
      }
    );
  },

  // Create a shared study note
  async createSharedNote(params: {
    request: ExchangeRequest;
    author: Student;
    title: string;
    content: string;
    skillName: string;
    type: 'NOTE' | 'CODE' | 'RESOURCE_LINK';
    url?: string;
  }): Promise<void> {
    const noteId = generateSafeId('note');
    const path = `exchangeRequests/${params.request.id}/notes/${noteId}`;

    const payload: Record<string, unknown> = {
      requestId: params.request.id,
      authorId: params.author.id,
      authorName: clampString(params.author.name, 100),
      participants: params.request.participants,
      title: clampString(params.title, 150),
      content: clampString(params.content, 5000),
      skillName: clampString(params.skillName || params.request.teachingSkill, 100),
      type: params.type,
      createdAt: serverTimestamp(),
    };

    if (params.url && params.url.trim()) {
      payload.url = clampString(params.url, 500);
    }

    try {
      await setDoc(doc(db, 'exchangeRequests', params.request.id, 'notes', noteId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async deleteSharedNote(requestId: string, noteId: string): Promise<void> {
    const path = `exchangeRequests/${requestId}/notes/${noteId}`;
    try {
      await deleteDoc(doc(db, 'exchangeRequests', requestId, 'notes', noteId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  // Learning Sessions (real-time cloud sync)
  subscribeToMySessions(
    uid: string,
    onUpdate: (sessions: LearningSession[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'learningSessions';
    const q = query(
      collection(db, 'learningSessions'),
      where('participants', 'array-contains', uid)
    );
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => mapSessionDoc(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        onUpdate(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (err) {
          onError?.(err as Error);
        }
      }
    );
  },

  async scheduleSession(params: {
    requestId: string;
    currentStudent: Student;
    peerStudent: Student;
    skillName: string;
    date: string;
    time: string;
    durationMinutes: number;
    mode: 'Online' | 'Offline';
    meetingLinkOrVenue: string;
    description: string;
    iAmTeaching: boolean;
  }): Promise<void> {
    const sessionId = generateSafeId('sess');
    const path = `learningSessions/${sessionId}`;

    const mentor = params.iAmTeaching ? params.currentStudent : params.peerStudent;
    const learner = params.iAmTeaching ? params.peerStudent : params.currentStudent;

    const payload = {
      requestId: params.requestId,
      mentorId: mentor.id,
      mentorName: clampString(mentor.name, 100),
      learnerId: learner.id,
      learnerName: clampString(learner.name, 100),
      participants: [mentor.id, learner.id],
      createdBy: params.currentStudent.id,
      skillName: clampString(params.skillName, 100),
      date: clampString(params.date, 20),
      time: clampString(params.time, 20),
      durationMinutes: Math.max(15, Math.min(300, params.durationMinutes)),
      mode: params.mode,
      meetingLinkOrVenue: clampString(params.meetingLinkOrVenue, 500),
      description: clampString(params.description, 1000),
      status: 'UPCOMING',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'learningSessions', sessionId), payload);

      await this.createNotification({
        recipientId: params.peerStudent.id,
        senderId: params.currentStudent.id,
        title: `New Learning Session Scheduled`,
        message: `${params.currentStudent.name} scheduled "${params.skillName}" on ${params.date} at ${params.time}.`,
        type: 'SESSION_SCHEDULED',
        relatedRequestId: params.requestId,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async completeSession(
    session: LearningSession,
    currentStudent: Student,
    rating: number,
    feedbackNote: string
  ): Promise<void> {
    const path = `learningSessions/${session.id}`;
    const safeRating = Math.max(1, Math.min(5, Math.round(rating)));
    const safeNotes = clampString(feedbackNote, 1000);

    try {
      await updateDoc(doc(db, 'learningSessions', session.id), {
        status: 'COMPLETED',
        mentorRating: safeRating,
        notes: safeNotes,
        updatedAt: serverTimestamp(),
      });

      // Award XP to the current user (within rule bounds <= +100 XP, +1 session)
      const isMentor = session.mentorId === currentStudent.id;
      const xpGain = isMentor ? 100 : 50;
      const nextBadges = Array.from(
        new Set([
          ...currentStudent.badges,
          ...(currentStudent.completedSessionsCount + 1 >= 1 ? ['Active Mentor'] : []),
        ])
      ).slice(0, 15);

      await updateDoc(doc(db, 'students', currentStudent.id), {
        xpPoints: currentStudent.xpPoints + xpGain,
        completedSessionsCount: currentStudent.completedSessionsCount + 1,
        badges: nextBadges,
        updatedAt: serverTimestamp(),
      });

      // Submit peer review
      const peerId = isMentor ? session.learnerId : session.mentorId;
      const peerName = isMentor ? session.learnerName : session.mentorName;
      const reviewId = generateSafeId('rev');
      await setDoc(doc(db, 'reviews', reviewId), {
        fromStudentId: currentStudent.id,
        fromStudentName: clampString(currentStudent.name, 100),
        toStudentId: peerId,
        toStudentName: clampString(peerName, 100),
        rating: safeRating,
        comment: safeNotes || `Great ${session.skillName} exchange session!`,
        date: new Date().toISOString().split('T')[0],
        active: true,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async cancelSession(sessionId: string): Promise<void> {
    const path = `learningSessions/${sessionId}`;
    try {
      await updateDoc(doc(db, 'learningSessions', sessionId), {
        status: 'CANCELLED',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  // Real-Time Notifications
  subscribeToMyNotifications(
    uid: string,
    onUpdate: (notifications: StudentNotification[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'notifications';
    const q = query(collection(db, 'notifications'), where('recipientId', '==', uid));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => mapNotificationDoc(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        onUpdate(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (err) {
          onError?.(err as Error);
        }
      }
    );
  },

  async createNotification(params: {
    recipientId: string;
    senderId: string;
    title: string;
    message: string;
    type: 'REQUEST_RECEIVED' | 'REQUEST_ACCEPTED' | 'REQUEST_REJECTED' | 'SESSION_SCHEDULED' | 'NEW_MESSAGE';
    relatedRequestId?: string;
  }): Promise<void> {
    const notifId = generateSafeId('notif');
    const path = `notifications/${notifId}`;
    const payload: Record<string, unknown> = {
      recipientId: params.recipientId,
      senderId: params.senderId,
      title: clampString(params.title, 150),
      message: clampString(params.message, 500),
      type: params.type,
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (params.relatedRequestId) {
      payload.relatedRequestId = clampString(params.relatedRequestId, 128);
    }

    try {
      await setDoc(doc(db, 'notifications', notifId), payload);
    } catch (error) {
      console.warn('Notification could not be delivered:', error);
    }
  },

  async markNotificationRead(notificationId: string): Promise<void> {
    const path = `notifications/${notificationId}`;
    try {
      await updateDoc(doc(db, 'notifications', notificationId), {
        read: true,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  // Catalog Skills & Announcements (merged with defaults so catalog is always rich)
  subscribeToCatalogSkills(onUpdate: (skills: SkillItem[]) => void): Unsubscribe {
    const q = query(collection(db, 'catalogSkills'), where('active', '==', true));
    return onSnapshot(
      q,
      (snap) => {
        const cloudSkills: SkillItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            category: (data.category || 'Programming') as SkillCategoryName,
            popular: Boolean(data.popular),
          };
        });
        const merged = [...INITIAL_SKILLS];
        for (const cs of cloudSkills) {
          if (!merged.some((m) => m.name.toLowerCase() === cs.name.toLowerCase())) {
            merged.push(cs);
          }
        }
        onUpdate(merged);
      },
      () => {
        onUpdate(INITIAL_SKILLS);
      }
    );
  },

  subscribeToAnnouncements(onUpdate: (announcements: Announcement[]) => void): Unsubscribe {
    const q = query(collection(db, 'announcements'), where('active', '==', true));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const data = d.data();
            const { iso, ms } = timestampToIso(data.createdAt);
            return {
              id: d.id,
              title: String(data.title || ''),
              content: String(data.content || ''),
              priority: (data.priority || 'NORMAL') as Announcement['priority'],
              author: String(data.author || 'Platform Admin'),
              createdAt: iso,
              createdAtMs: ms,
            };
          })
          .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        onUpdate(list);
      },
      () => onUpdate([])
    );
  },

  // =========================================================================
  // ADMIN CLOUD OPERATIONS
  // =========================================================================

  subscribeToAllStudentsAdmin(onUpdate: (students: Student[]) => void): Unsubscribe {
    return onSnapshot(
      collection(db, 'students'),
      (snap) => {
        const list = snap.docs.map((d) => mapStudentDoc(d.id, d.data() as Record<string, unknown>));
        onUpdate(list);
      },
      (error) => {
        console.error('Admin students subscription error:', error);
      }
    );
  },

  subscribeToAllRequestsAdmin(onUpdate: (requests: ExchangeRequest[]) => void): Unsubscribe {
    return onSnapshot(
      collection(db, 'exchangeRequests'),
      (snap) => {
        const list = snap.docs
          .map((d) => mapExchangeRequestDoc(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        onUpdate(list);
      },
      (error) => {
        console.error('Admin requests subscription error:', error);
      }
    );
  },

  subscribeToAllSessionsAdmin(onUpdate: (sessions: LearningSession[]) => void): Unsubscribe {
    return onSnapshot(
      collection(db, 'learningSessions'),
      (snap) => {
        const list = snap.docs
          .map((d) => mapSessionDoc(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        onUpdate(list);
      },
      (error) => {
        console.error('Admin sessions subscription error:', error);
      }
    );
  },

  subscribeToReviews(onUpdate: (reviews: ReviewItem[]) => void): Unsubscribe {
    const q = query(collection(db, 'reviews'), where('active', '==', true));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            fromStudentId: String(data.fromStudentId || ''),
            fromStudentName: String(data.fromStudentName || ''),
            toStudentId: String(data.toStudentId || ''),
            toStudentName: String(data.toStudentName || ''),
            rating: typeof data.rating === 'number' ? data.rating : 5,
            comment: String(data.comment || ''),
            date: String(data.date || ''),
          };
        });
        onUpdate(list);
      },
      () => onUpdate([])
    );
  },

  async adminToggleStudentStatus(student: Student): Promise<void> {
    const path = `students/${student.id}`;
    const nextStatus = student.status === 'ACTIVE' ? 'DEACTIVATED' : 'ACTIVE';
    try {
      await updateDoc(doc(db, 'students', student.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async adminDeleteStudent(studentId: string): Promise<void> {
    const path = `students/${studentId}`;
    try {
      await deleteDoc(doc(db, 'students', studentId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async adminAddCatalogSkill(name: string, category: SkillCategoryName): Promise<void> {
    const skillId = generateSafeId('cat');
    const path = `catalogSkills/${skillId}`;
    try {
      await setDoc(doc(db, 'catalogSkills', skillId), {
        name: clampString(name, 100),
        category,
        popular: true,
        active: true,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async adminDeleteCatalogSkill(skillId: string): Promise<void> {
    const path = `catalogSkills/${skillId}`;
    try {
      await deleteDoc(doc(db, 'catalogSkills', skillId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async adminAddAnnouncement(
    title: string,
    content: string,
    priority: 'NORMAL' | 'HIGH' | 'URGENT'
  ): Promise<void> {
    const annId = generateSafeId('ann');
    const path = `announcements/${annId}`;
    try {
      await setDoc(doc(db, 'announcements', annId), {
        title: clampString(title, 150),
        content: clampString(content, 1500),
        priority,
        author: 'Platform Admin',
        active: true,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async adminDeleteAnnouncement(annId: string): Promise<void> {
    const path = `announcements/${annId}`;
    try {
      await deleteDoc(doc(db, 'announcements', annId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async adminDeleteReview(reviewId: string): Promise<void> {
    const path = `reviews/${reviewId}`;
    try {
      await deleteDoc(doc(db, 'reviews', reviewId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
};
