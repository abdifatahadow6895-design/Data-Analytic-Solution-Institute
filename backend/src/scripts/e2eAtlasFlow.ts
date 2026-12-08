/**
 * Controlled Atlas E2E — creates labelled test records only.
 * Uses manual M-Pesa reference + Super Admin verify (no STK test-complete).
 *
 * Env:
 *   E2E_SA_EMAIL / E2E_SA_PASSWORD — required for verify step
 *   E2E_BASE_URL — default http://localhost:5000/api
 */
import dotenv from 'dotenv';

dotenv.config();

const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:5000/api';
const TEST_TAG = 'E2E-ATLAS-20251204';
const STUDENT_EMAIL = `e2e.catalogue.student+${TEST_TAG}@dasi-institute.test`;
const STUDENT_PASSWORD = 'E2eTestPass123!';
const STUDENT_NAME = `E2E Catalogue Tester (${TEST_TAG})`;
const STUDENT_PHONE = '0715999001';
const TX_REF = `E2E-NOT-REAL-MPESA-${TEST_TAG}`;

type StepResult = { step: string; ok: boolean; detail: string };

const results: StepResult[] = [];

function log(step: string, ok: boolean, detail: string) {
  results.push({ step, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${step} | ${detail}`);
}

async function json(
  method: string,
  path: string,
  body?: unknown,
  token?: string,
): Promise<{ status: number; body: Record<string, unknown> }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const parsed = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: res.status, body: parsed };
}

async function main() {
  const uri = process.env.MONGODB_URI ?? '';
  const dbName = uri.match(/\/([a-zA-Z0-9_-]+)(\?|$)/)?.[1];
  log(
    '1. ENV targets dasi_lms on Atlas',
    dbName === 'dasi_lms' && uri.includes('mongodb+srv://') && !/mubarak/i.test(uri),
    `db=${dbName ?? '?'}, atlas=${uri.includes('mongodb+srv://')}`,
  );

  const health = await json('GET', '/courses');
  if (health.status !== 200) {
    log('Backend reachable', false, `GET /courses → ${health.status}`);
    console.log(JSON.stringify({ results }, null, 2));
    process.exit(1);
  }
  log('3. Backend API reachable', true, `courses listed`);

  const courses =
    ((health.body.data as { courses?: Array<{ id: string; slug: string; title: string; oneTimePriceKes?: number; priceKes?: number }> })
      ?.courses) ?? [];

  const officialSlugs = ['advanced-excel', 'kobotoolbox', 'spss', 'tableau', 'sql', 'power-bi'];
  const official = courses.filter((c) => officialSlugs.includes(c.slug));
  const pricesOk = official.every((c) => (c.oneTimePriceKes ?? c.priceKes) === 5000);
  log(
    '2. Six official courses @ KSh 5,000',
    official.length === 6 && pricesOk,
    `found=${official.length}, pricesOk=${pricesOk}`,
  );

  if (official.length < 2) {
    console.log(JSON.stringify({ results }, null, 2));
    process.exit(1);
  }

  const pickA = official[0];
  const pickB = official[1];
  const pickC = official[2];

  const reg = await json('POST', '/payments/register-and-pay', {
    fullName: STUDENT_NAME,
    email: STUDENT_EMAIL,
    phoneNumber: STUDENT_PHONE,
    password: STUDENT_PASSWORD,
    courseIds: [pickA.id, pickB.id],
    paymentMethod: 'mpesa',
  });
  const paymentA = reg.body.data as {
    payment?: { id: string; amount: number; status: string };
    student?: { id: string };
  };
  log(
    '4–5. Register + 2 courses still KSh 5,000 monthly package',
    reg.status === 201 &&
      paymentA.payment?.amount === 5000 &&
      paymentA.payment?.status === 'pending',
    `status=${reg.status}, amount=${paymentA.payment?.amount}, paymentId=${paymentA.payment?.id}`,
  );

  const loginStudent = await json('POST', '/auth/login', {
    email: STUDENT_EMAIL,
    password: STUDENT_PASSWORD,
  });
  const studentToken = (loginStudent.body.data as { accessToken?: string })?.accessToken;
  const ref = await json(
    'POST',
    '/payments/submit-reference',
    {
      paymentId: paymentA.payment?.id,
      transactionReference: TX_REF,
    },
    studentToken,
  );
  log('6. Submit manual M-Pesa reference', ref.status === 200, `status=${ref.status}, ref=${TX_REF}`);

  const saEmail = process.env.E2E_SA_EMAIL;
  const saPassword = process.env.E2E_SA_PASSWORD;
  if (!saEmail || !saPassword) {
    log(
      '7–10. Super Admin verify & access checks',
      false,
      'Set E2E_SA_EMAIL and E2E_SA_PASSWORD to run verify/access steps (stopped — no fake auto-success)',
    );
    console.log(JSON.stringify({ results, testStudent: STUDENT_EMAIL, paymentId: paymentA.payment?.id }, null, 2));
    process.exit(0);
  }

  const loginSa = await json('POST', '/auth/login', { email: saEmail, password: saPassword });
  const saToken = (loginSa.body.data as { accessToken?: string })?.accessToken;
  log('7. Super Admin login', loginSa.status === 200 && Boolean(saToken), `status=${loginSa.status}`);

  if (!saToken || !paymentA.payment?.id) {
    console.log(JSON.stringify({ results }, null, 2));
    process.exit(1);
  }

  const verify = await json(
    'POST',
    `/payments/manage/${paymentA.payment.id}/verify`,
    {
      note: TEST_TAG,
      confirm: true,
      confirmAccessGrant: true,
      transactionReference: TX_REF,
      amountKes: paymentA.payment.amount,
    },
    saToken,
  );
  log('7. Super Admin verify payment', verify.status === 200, `status=${verify.status}`);

  const loginSt = await json('POST', '/auth/login', { email: STUDENT_EMAIL, password: STUDENT_PASSWORD });
  const stToken = (loginSt.body.data as { accessToken?: string })?.accessToken;
  log('8. Student login after verify', loginSt.status === 200 && Boolean(stToken), `status=${loginSt.status}`);

  const lessonsA = await json('GET', `/courses/id/${pickA.id}/lessons`, undefined, stToken);
  const lessonsB = await json('GET', `/courses/id/${pickB.id}/lessons`, undefined, stToken);
  const lessonsC = await json('GET', `/courses/id/${pickC.id}/lessons`, undefined, stToken);
  log(
    '8–9. Access paid vs locked',
    lessonsA.status === 200 && lessonsB.status === 200 && lessonsC.status === 403,
    `paidA=${lessonsA.status}, paidB=${lessonsB.status}, lockedC=${lessonsC.status}`,
  );

  const addPay = await json(
    'POST',
    '/payments/student/initiate',
    { courseIds: [pickC.id], phoneNumber: STUDENT_PHONE },
    stToken,
  );
  const paymentB = (addPay.body.data as { payment?: { id: string; amount: number; status: string } })?.payment;
  log(
    '10. Additional course checkout (single course)',
    addPay.status === 201 && paymentB?.amount === 5000 && paymentB.status === 'pending',
    `status=${addPay.status}, amount=${paymentB?.amount}, paymentId=${paymentB?.id}`,
  );

  console.log(
    JSON.stringify(
      {
        results,
        identifiers: {
          testTag: TEST_TAG,
          studentEmail: STUDENT_EMAIL,
          studentPassword: STUDENT_PASSWORD,
          paymentIds: [paymentA.payment?.id, paymentB?.id].filter(Boolean),
          transactionReference: TX_REF,
        },
      },
      null,
      2,
    ),
  );
}

void main().catch((err) => {
  console.error(err);
  process.exit(1);
});