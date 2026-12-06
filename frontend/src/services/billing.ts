import api from '@/services/api';

export interface CourseDto {
  id: string;
  title: string;
  slug: string;
  description: string;
  contentOverview?: string;
  duration: string;
  level: string;
  learningOutcomes?: string[];
  topics?: string[];
  pricingModel?: 'one_time' | 'monthly';
  oneTimePriceKes?: number;
  monthlyPriceKes: number;
  priceKes?: number;
  currency?: string;
}

export interface AccessState {
  allowed: boolean;
  reason?: string;
  code?: string;
  expiresAt?: string;
}

export interface PaymentDto {
  id: string;
  amount: number;
  currency: string;
  status: 'pending' | 'success' | 'failed' | 'rejected';
  mode: 'live' | 'test' | 'manual';
  pricingModel?: 'one_time' | 'monthly';
  verificationMethod?: string;
  phoneNumber: string;
  checkoutRequestId?: string;
  transactionReference?: string;
  mpesaReceiptNumber?: string;
  failureReason?: string;
  rejectionReason?: string;
  paidAt?: string;
  createdAt: string;
  selectedCourseIds?: string[];
  courses?: Array<{ id: string; title: string; slug: string }>;
  course: { id: string; title: string; slug: string } | null;
}

export interface SubscriptionDto {
  id: string;
  status: 'active' | 'pending' | 'unpaid' | 'expired';
  billingType?: 'one_time' | 'monthly';
  startsAt: string;
  expiresAt: string;
  paymentId?: string;
  course: { id: string; title: string; slug: string; monthlyPriceKes?: number } | null;
}

export interface StudentBillingDashboard {
  mpesaMode: 'test' | 'live';
  courses: Array<{ course: CourseDto; access: AccessState }>;
  subscriptions: SubscriptionDto[];
  payments: PaymentDto[];
  activeSubscriptions: SubscriptionDto[];
  pendingPayments: PaymentDto[];
}

export function formatKes(amount: number): string {
  return `KES ${amount.toLocaleString('en-KE')}`;
}

export function formatCoursePrice(course: CourseDto): string {
  const amount = courseDisplayPrice(course);
  if (amount == null) return 'Monthly price not yet announced';
  return `${formatKes(amount)} / month`;
}

/** Checkout price. Historical one-time amounts are not shown as the current fee. */
export function courseDisplayPrice(course: CourseDto): number | null {
  const monthly = course.monthlyPriceKes;
  return Number.isFinite(monthly) && monthly >= 1 ? monthly : null;
}

export async function fetchPublishedCourses(): Promise<CourseDto[]> {
  const res = await api.get('/courses');
  return (res.data?.data?.courses as CourseDto[]) ?? [];
}

export async function fetchCourseBySlug(slug: string): Promise<CourseDto> {
  const res = await api.get(`/courses/${slug}`);
  return res.data.data.course as CourseDto;
}

export async function fetchStudentBillingDashboard(): Promise<StudentBillingDashboard> {
  const res = await api.get('/payments/student/dashboard');
  return res.data.data as StudentBillingDashboard;
}

export async function fetchStudentPayments(): Promise<PaymentDto[]> {
  const res = await api.get('/payments/student/history');
  return (res.data?.data?.payments as PaymentDto[]) ?? [];
}

export async function fetchStudentSubscriptions(): Promise<SubscriptionDto[]> {
  const res = await api.get('/payments/student/subscriptions');
  return (res.data?.data?.subscriptions as SubscriptionDto[]) ?? [];
}

export async function initiatePayment(courseIds: string[], phoneNumber: string) {
  const res = await api.post('/payments/student/initiate', { courseIds, phoneNumber });
  return res.data.data as {
    payment: PaymentDto;
    mpesa: {
      mode: 'live' | 'test' | 'manual';
      checkoutRequestId: string;
      customerMessage: string;
      testMode: boolean;
    };
  };
}

export async function completeTestPayment(paymentId: string) {
  const res = await api.post('/payments/student/test-complete', { paymentId });
  return res.data.data;
}

export async function failTestPayment(paymentId: string) {
  const res = await api.post('/payments/student/test-fail', { paymentId });
  return res.data.data;
}

export async function fetchCourseLessons(courseId: string) {
  const res = await api.get(`/courses/id/${courseId}/lessons`);
  return (res.data?.data?.lessons as Array<{ id: string; title: string; description: string }>) ?? [];
}

export async function submitPaymentReference(payload: {
  paymentId: string;
  transactionReference: string;
  phoneNumber?: string;
  email?: string;
}) {
  const res = await api.post('/payments/submit-reference', payload);
  return res.data as { success: boolean; message: string };
}

export async function fetchMpesaStatus() {
  const res = await api.get('/payments/mpesa/status');
  return res.data.data as {
    mode: string;
    liveEnabled: boolean;
    notice: string;
    manualRecipient?: string | null;
    recipientConfigured?: boolean;
    packagePriceKes?: number;
    testMode?: boolean;
  };
}