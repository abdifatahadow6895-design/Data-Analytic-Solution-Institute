import api from '@/services/api';

export interface AdminPaymentDto {
  id: string;
  amount: number;
  currency: string;
  status: 'pending' | 'success' | 'failed' | 'rejected';
  mode: 'live' | 'test' | 'manual';
  verificationMethod?: string;
  phoneNumber: string;
  transactionReference?: string;
  mpesaReceiptNumber?: string;
  failureReason?: string;
  rejectionReason?: string;
  verifiedAt?: string;
  createdAt: string;
  paidAt?: string;
  course: { id: string; title: string; slug: string; monthlyPriceKes?: number } | null;
  student: { id: string; fullName: string; email: string; phoneNumber?: string } | null;
}

export interface AdminSubscriptionDto {
  id: string;
  status: string;
  startsAt: string;
  expiresAt: string;
  paymentId?: string;
  course: { id: string; title: string; slug: string } | null;
  student: { id: string; fullName: string; email: string } | null;
}

export interface AdminEnrolmentDto {
  id: string;
  status: string;
  enrolledAt: string;
  course: { id: string; title: string; slug: string } | null;
  student: { id: string; fullName: string; email: string } | null;
}

export interface AdminCourseDto {
  id: string;
  title: string;
  slug: string;
  description: string;
  monthlyPriceKes: number;
  currency: string;
  status: string;
  duration: string;
  level: string;
}

export async function fetchAdminPayments(): Promise<AdminPaymentDto[]> {
  const res = await api.get('/payments/manage/list');
  return (res.data?.data?.payments as AdminPaymentDto[]) ?? [];
}

export async function fetchAdminSubscriptions(): Promise<AdminSubscriptionDto[]> {
  const res = await api.get('/payments/manage/subscriptions');
  return (res.data?.data?.subscriptions as AdminSubscriptionDto[]) ?? [];
}

export async function fetchAdminEnrolments(): Promise<AdminEnrolmentDto[]> {
  const res = await api.get('/payments/manage/enrolments');
  return (res.data?.data?.enrolments as AdminEnrolmentDto[]) ?? [];
}

export async function fetchAdminCourses(): Promise<AdminCourseDto[]> {
  const res = await api.get('/payments/manage/courses');
  return (res.data?.data?.courses as AdminCourseDto[]) ?? [];
}

export async function updateAdminCoursePricing(
  courseId: string,
  payload: {
    title?: string;
    monthlyPriceKes?: number;
    description?: string;
    status?: 'draft' | 'published' | 'archived';
    duration?: string;
    level?: 'Beginner' | 'Intermediate' | 'Advanced';
  },
) {
  const res = await api.patch(`/payments/manage/courses/${courseId}`, payload);
  return (res.data.data.course ?? res.data.data) as AdminCourseDto;
}

export async function verifyAdminPayment(paymentId: string, note?: string) {
  const res = await api.post(`/payments/manage/${paymentId}/verify`, { note });
  return res.data.data;
}

export async function rejectAdminPayment(paymentId: string, reason: string) {
  const res = await api.post(`/payments/manage/${paymentId}/reject`, { reason });
  return res.data.data;
}

export async function fetchRevenueSummary() {
  const res = await api.get('/payments/manage/revenue');
  return res.data.data as {
    revenueKes: number;
    successfulPayments: number;
    activeSubscriptions: number;
    pendingPayments: number;
    failedPayments: number;
    rejectedPayments?: number;
    mpesaMode: string;
  };
}

export function formatKes(amount: number): string {
  return `KES ${amount.toLocaleString('en-KE')}`;
}
