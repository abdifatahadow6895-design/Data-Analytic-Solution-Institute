# Database Design

**Project:** Data Analytic Solution Institute LMS  
**ODM:** Mongoose  
**Database:** MongoDB  
**Last updated:** 2026-11-15

> **Note:** Mongoose model files and collections are **not** created in the foundation phase. This document defines the intended schema relationships for upcoming implementation.

---

## 1. Entity overview

| Entity | Purpose |
|--------|---------|
| **User** | Accounts for admin, teacher, and student roles |
| **Course** | Learning program with independent monthly pricing |
| **Enrollment** | Links a student to a course |
| **Subscription** | Time-bound paid access for a student–course pair |
| **Payment** | M-Pesa payment records tied to subscriptions |
| **Lesson** | Recorded lesson content within a course |
| **LearningMaterial** | PDF / file materials uploaded by teachers |
| **LiveClass** | Scheduled Google Meet sessions |
| **Assignment** | Course assignments (future expansion) |
| **Message** | Student–teacher communication |
| **Attendance** | Live class attendance records |
| **Notification** | In-app / system notifications |

---

## 2. Relationship diagram

```
User (admin | teacher | student)
  │
  ├──< Enrollment >── Course
  │                      │
  │                      ├── Lesson
  │                      ├── LearningMaterial
  │                      ├── LiveClass ──< Attendance
  │                      └── Assignment
  │
  ├── Subscription ── Course
  │        │
  │        └── Payment
  │
  ├── Message (sender / recipient)
  └── Notification
```

### Key relationship rules

1. A **User** has exactly one role (`super_admin` | `admin` | `teacher` | `student`).
2. A **Student** may have many **Enrollments** (multi-course).
3. Each **Course** has its own monthly subscription price.
4. A **Subscription** belongs to one student and one course.
5. A **Payment** (M-Pesa) activates or renews a **Subscription**.
6. Content access requires an **active** subscription for that course.
7. **Teachers** are associated with courses they teach (via `Course.teachers[]` or a join field).
8. **LiveClass** stores a Google Meet URL and schedule metadata.
9. **Attendance** references a student and a live class.
10. **Messages** connect two users (typically student ↔ teacher) optionally scoped to a course.

---

## 3. Intended field sketches

### User
- `fullName`, `email` (unique, normalized lowercase), `passwordHash` (select:false)
- `role`: `super_admin` | `admin` | `teacher` | `student`
- `status`: `active` | `suspended`
- `isEmailVerified`, `lastLoginAt`
- `createdAt`, `updatedAt` (Mongoose timestamps)

### RefreshToken
- `user` → User, `jti` (unique), `tokenHash` (select:false)
- `expiresAt` (TTL), `revokedAt?`

### AuditLog
- `actor?` → User, `action`, `resource?`, `success`
- `ip?`, `userAgent?`, `metadata?` (never stores passwords/tokens)
- timestamps

### Course
- `title`, `slug` (unique), `description`
- `monthlyPrice`, `currency`
- `registrationCode` / invite link token
- `teachers: ObjectId[]` → User
- `isPublished`, timestamps

### Enrollment
- `student: ObjectId` → User
- `course: ObjectId` → Course
- `enrolledAt`, `status`

### Subscription
- `student: ObjectId` → User
- `course: ObjectId` → Course
- `status`: `active` | `expired` | `pending`
- `startsAt`, `expiresAt`

### Payment
- `student`, `course`, `subscription` references
- `amount`, `currency`, `provider`: `mpesa`
- `providerRef` (M-Pesa receipt / checkout id)
- `status`: `pending` | `success` | `failed`
- timestamps

### Lesson
- `course`, `title`, `description`
- `videoUrl` / storage key
- `order`, `isPublished`

### LearningMaterial
- `course`, `title`
- `fileUrl` / storage key (PDF)
- `uploadedBy` → User
- `isPublished`

### LiveClass
- `course`, `title`, `scheduledAt`, `durationMinutes`
- `meetUrl`, `hostedBy` → User
- `status`: `scheduled` | `completed` | `cancelled`

### Assignment
- `course`, `title`, `description`, `dueAt`
- `isPublished`

### Message
- `sender`, `recipient` → User
- `course?` → Course
- `body`, `readAt?`
- timestamps

### Attendance
- `liveClass`, `student` → refs
- `joinedAt`, `status`

### Notification
- `user` → User
- `type`, `title`, `body`
- `readAt?`, timestamps

---

## 4. Access control implication

```
Student requests course content
        │
        ▼
 Has Enrollment for course?
        │ yes
        ▼
 Has Subscription with status=active AND expiresAt > now?
        │ yes                         │ no
        ▼                             ▼
   Allow access                  Deny / prompt renewal
```

---

## 5. Indexing recommendations (when models are added)

- `User.email` — unique
- `Course.slug` — unique
- `Enrollment (student, course)` — unique compound
- `Subscription (student, course, status, expiresAt)`
- `Payment.providerRef` — unique sparse
- `Message (recipient, createdAt)` for inbox queries

---

## 6. Implementation note

Create Mongoose models under `backend/src/models/` only when the corresponding feature is actively developed. Prefer incremental schema delivery over premature collection creation.
