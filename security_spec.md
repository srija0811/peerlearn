# PeerLearn Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Identity Integrity**: Every student profile (`/students/{studentId}`) and private PII record (`/studentPrivate/{studentId}`) MUST have `studentId == request.auth.uid == data.uid`.
2. **PII Isolation**: Email addresses live strictly inside `/studentPrivate/{studentId}`, readable ONLY by `request.auth.uid == studentId` or an verified Admin. Public peer profiles in `/students/{studentId}` NEVER store `email`, `phone`, or `password`.
3. **Reciprocal Request Integrity**: An `exchangeRequest` can only be created by `senderId == request.auth.uid`, MUST have `status == 'PENDING'`, MUST have `senderId != receiverId`, and MUST reference existing student documents.
4. **Terminal State Locking**: Once an `exchangeRequest` moves from `PENDING` to `ACCEPTED`, `REJECTED`, or `CANCELLED`, non-admins CANNOT mutate its status again. Only `receiverId` can accept or reject; only `senderId` can cancel.
5. **Master Gate for Peer Chat & Shared Notes**: A message or note under `/exchangeRequests/{requestId}/messages/{messageId}` or `/notes/{noteId}` can ONLY be created when the parent `/exchangeRequests/{requestId}` has `status == 'ACCEPTED'` and `request.auth.uid in parent.participants`.
6. **Temporal Integrity**: All `createdAt` and `updatedAt` fields MUST equal `request.time` on creation/update, and `createdAt` is immutable on update.
7. **Zero-Trust List Queries**: Every `allow list` rule evaluates `resource.data` directly (e.g. `request.auth.uid in resource.data.participants`, `resource.data.recipientId == request.auth.uid`, `resource.data.status == 'ACTIVE'`) with zero `get()`/`exists()` lookups inside `allow list`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Shadow Field Injection on Student Create**: Adding `"isAdmin": true` or `"role": "ADMIN"` to `/students/{uid}` create payload.
2. **Email Spoofing / Unverified Admin**: Request with `email: "chintaassrija@gmail.com"` and `email_verified: false` attempting admin list or write.
3. **PII Cross-User Read**: User B attempting `get` on `/studentPrivate/{userA}`.
4. **Identity Spoofing on Request Create**: User A sending `/exchangeRequests/{id}` with `senderId: userB`.
5. **State Shortcutting on Request Create**: User A creating `/exchangeRequests/{id}` directly with `status: "ACCEPTED"`.
6. **Unauthorized Request Acceptance**: Sender (User A) attempting to update their own `PENDING` request to `ACCEPTED` instead of Receiver (User B).
7. **Terminal State Mutation**: Receiver attempting to revert an `ACCEPTED` or `REJECTED` exchange request back to `PENDING`.
8. **Chat Before Acceptance (Master Gate Bypass)**: Participant attempting to write to `/exchangeRequests/{pendingReqId}/messages/{msgId}` while parent request is still `PENDING`.
9. **Eavesdropping on Private Chat**: User C (not in `participants`) attempting `get` or `list` on `/exchangeRequests/{reqId}/messages`.
10. **Value Poisoning / Resource Exhaustion**: Injecting a 10KB string into `name` or a 200-char invalid ID into `{requestId}`.
11. **Timestamp Forgery**: Client submitting a hardcoded past timestamp for `createdAt` instead of `serverTimestamp()` (`request.time`).
12. **Self-XP Escalation via Student Update**: Student modifying `rating`, `reviewCount`, or `status` directly during a profile edit outside allowed keys.
