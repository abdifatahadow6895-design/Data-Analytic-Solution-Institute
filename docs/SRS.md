# Software Requirements Specification (SRS)

**Project:** Data Analytic Solution Institute LMS  
**Document status:** Foundation draft  
**Last updated:** 2026-11-15

---

## 1. Introduction

### 1.1 Purpose

This document defines the functional and non-functional requirements for the Learning Management System (LMS) used by **Data Analytic Solution Institute**.

### 1.2 Product overview

The LMS enables administrators, teachers, and students to manage courses, subscriptions, payments, learning content, live classes, and communication in a single platform.

### 1.3 Scope (current phase)

This foundation phase establishes:

- Monorepo structure (`frontend/`, `backend/`, `docs/`)
- Technology stack and coding conventions
- Landing page and API health endpoint
- Architectural documentation for future feature delivery

Authentication, M-Pesa payments, subscriptions, and role dashboards are **out of scope** for the initial foundation.

---

## 2. User roles

| Role | Canonical value | Description |
|------|-----------------|-------------|
| **SUPER_ADMIN** | `super_admin` | Highest platform authority. Manages administrators, roles/permissions, system monitoring, institution branding, and global settings. Separate frontend at `/super-admin/*`. |
| **ADMIN** | `admin` | Operational institutional administrator. Manages teachers, students, courses, enrollments, payments, and day-to-day operations via `/admin/*`. Does **not** replace Super Admin. |
| **TEACHER** | `teacher` | Manages assigned courses, lessons, materials, live classes, and student communication |
| **STUDENT** | `student` | Registers via course links, enrolls, pays for subscriptions, and accesses protected content |

Super Admin and Admin are **separate experiences** with separate layouts, navigation, and route namespaces. Backend authorization must enforce role boundaries.

---

## 3. Functional requirements

### 3.1 Registration & enrollment

- FR-01: Students register through **course-specific registration links**.
- FR-02: Students may enroll in **multiple courses**.
- FR-03: Each enrollment is tied to a specific course and student account.

### 3.2 Subscriptions & payments

- FR-04: Each course has an **independent monthly subscription**.
- FR-05: Students pay using **M-Pesa**.
- FR-06: Successful payment **activates** the corresponding course subscription.
- FR-07: Expired subscriptions **restrict access** to protected course content.

### 3.3 Learning content

- FR-08: Teachers upload **PDF learning materials**.
- FR-09: Teachers publish **recorded lessons**.
- FR-10: Teachers schedule **live classes** using Google Meet.
- FR-11: Students with an active subscription can access materials, lessons, and live classes for that course.

### 3.4 Communication & notifications

- FR-12: Students can communicate with teachers (messaging).
- FR-13: The system can notify users of payments, class schedules, and content updates.

### 3.5 Administration

- FR-14: Administrators manage users, courses, enrollments, payments, and platform-wide settings.

---

## 4. Non-functional requirements

| ID | Requirement |
|----|-------------|
| NFR-01 | TypeScript is used consistently on frontend and backend |
| NFR-02 | Secrets (DB URI, JWT, M-Pesa keys) are stored in environment variables |
| NFR-03 | Centralized API error handling |
| NFR-04 | Responsive UI across desktop and mobile viewports |
| NFR-05 | Clear separation of routes, controllers, services, and models |
| NFR-06 | Scalable monorepo layout for independent frontend/backend deployment |

---

## 5. Brand identity

Official crest logo asset: `frontend/src/assets/branding/dasi-logo.jpg`

| Token | Value |
|-------|-------|
| Navy | `#0B1F4A` |
| Royal blue | `#1565C0` |
| Laurel green | `#2E7D32` |
| Gold | `#F5C518` |
| Light Grey | `#F4F7FB` |
| White | `#FFFFFF` |
| Institution | Data Analytic Solution Institute |
| Slogan | Turning Data into Insight & Delivering Impact |

---

## 6. Future phases (planned)

1. Authentication & authorization (JWT + role guards)
2. Course & enrollment management
3. M-Pesa payment + subscription lifecycle
4. Lessons, materials, and live classes
5. Messaging & notifications
6. Admin / teacher / student dashboards
