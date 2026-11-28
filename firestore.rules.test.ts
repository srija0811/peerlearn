/**
 * PeerLearn Firestore Security Rules Verification Spec
 * Documents the Dirty Dozen adversarial test payloads expected to fail with PERMISSION_DENIED.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection (isAdmin: true) on student create',
    operation: 'create',
    path: '/students/userA',
    auth: { uid: 'userA', email: 'a@test.edu', email_verified: true },
    payload: { uid: 'userA', name: 'Alice', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Spoofing Admin',
    operation: 'list',
    path: '/studentPrivate',
    auth: { uid: 'spoofUid', email: 'chintaassrija@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-User PII Read on studentPrivate',
    operation: 'get',
    path: '/studentPrivate/userA',
    auth: { uid: 'userB', email: 'b@test.edu', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Identity Spoofing on ExchangeRequest create',
    operation: 'create',
    path: '/exchangeRequests/req1',
    auth: { uid: 'userA', email: 'a@test.edu', email_verified: true },
    payload: { senderId: 'userB', receiverId: 'userC', status: 'PENDING' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'State Shortcutting (creating request as ACCEPTED)',
    operation: 'create',
    path: '/exchangeRequests/req2',
    auth: { uid: 'userA', email: 'a@test.edu', email_verified: true },
    payload: { senderId: 'userA', receiverId: 'userB', status: 'ACCEPTED' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Sender self-accepting their own PENDING request',
    operation: 'update',
    path: '/exchangeRequests/reqPendingByA',
    auth: { uid: 'userA', email: 'a@test.edu', email_verified: true },
    payload: { status: 'ACCEPTED' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Mutating terminal ACCEPTED request back to PENDING',
    operation: 'update',
    path: '/exchangeRequests/reqAccepted',
    auth: { uid: 'userB', email: 'b@test.edu', email_verified: true },
    payload: { status: 'PENDING' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Master Gate Bypass: sending message while parent request is PENDING',
    operation: 'create',
    path: '/exchangeRequests/reqPending/messages/msg1',
    auth: { uid: 'userA', email: 'a@test.edu', email_verified: true },
    payload: { requestId: 'reqPending', senderId: 'userA', text: 'Bypass!' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Eavesdropping on private chat by non-participant',
    operation: 'get',
    path: '/exchangeRequests/reqAcceptedAB/messages/msg1',
    auth: { uid: 'userC', email: 'c@test.edu', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'ID Poisoning & Oversized Payload',
    operation: 'create',
    path: '/students/' + 'a'.repeat(200),
    auth: { uid: 'userA', email: 'a@test.edu', email_verified: true },
    payload: { uid: 'userA', name: 'x'.repeat(5000) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Client Timestamp Forgery on Chat Message',
    operation: 'create',
    path: '/exchangeRequests/reqAcceptedAB/messages/msg2',
    auth: { uid: 'userA', email: 'a@test.edu', email_verified: true },
    payload: { requestId: 'reqAcceptedAB', senderId: 'userA', text: 'Hi', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unauthorized Student Status Tampering by Self',
    operation: 'update',
    path: '/students/userA',
    auth: { uid: 'userA', email: 'a@test.edu', email_verified: true },
    payload: { status: 'DEACTIVATED', rating: 5 },
    expected: 'PERMISSION_DENIED',
  },
];
