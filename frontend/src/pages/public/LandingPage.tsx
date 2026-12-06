import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock3,
  GraduationCap,
  Laptop,
  LineChart,
  Monitor,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { SiteStatusBanner } from '@/components/layout/SiteStatusBanner';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { InstitutionalLogo } from '@/components/branding/InstitutionalLogo';
import { EducationalIllustration } from '@/components/branding/EducationalIllustration';
import { Badge } from '@/components/ui/Badge';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { DEMO_COURSES } from '@/data/demoCourses';
import { fetchPublishedCourses, formatKes, type CourseDto } from '@/services/billing';
import api from '@/services/api';
import { DEMO_INSTRUCTORS } from '@/data/demoInstructors';
import { APP_NAME, APP_SLOGAN } from '@/utils/constants';

const pathTones = [
  'from-violet to-royal',
  'from-royal to-cyan',
  'from-teal to-green',
  'from-orange to-violet',
  'from-purple to-royal',
  'from-navy to-violet',
] as const;

const stats = [
  { label: 'Learners', value: '—', note: 'Pending' },
  { label: 'Official Courses', value: String(DEMO_COURSES.length), note: 'Monthly catalogue' },
  { label: 'Expert Instructors', value: '—', note: 'Pending approval' },
  { label: 'Completion Rate', value: '—', note: 'Pending' },
  { label: 'Certificates', value: '—', note: 'Pending' },
] as const;

const faqs = [
  {
    q: 'How do I register as a student?',
    a: 'Use Register Now to create your account, select a course, and pay with M-Pesa. Existing students can sign in from Student Login without re-registering.',
  },
  {
    q: 'How are course fees structured?',
    a: 'DASI has one monthly package. The confirmed price is KSh 5,000 per student per month, whether you select one course or all six. Access is limited to the courses you select, and it stays locked until Super Admin verifies the payment.',
  },
  {
    q: 'Can I buy multiple courses at once?',
    a: 'Yes. Select any combination of the six courses. The monthly total remains KSh 5,000. It is not charged once per course.',
  },
  {
    q: 'Is M-Pesa payment live?',
    a: 'Pay via M-Pesa Send Money and submit your transaction reference. Until Daraja credentials are configured, an authorised administrator verifies payments manually.',
  },
  {
    q: 'How do live classes work?',
    a: 'Teachers schedule sessions (for example Google Meet). Students with verified access to a course join from the student portal.',
  },
  {
    q: 'How long do I keep course access?',
    a: 'A new subscription runs for one calendar month from verification, or from the current expiry if you renew early. A course you already hold on a verified one-time enrolment stays available under that earlier arrangement.',
  },
  {
    q: 'Will I receive a certificate?',
    a: 'Certificate issuance is planned after verified course completion. The certificates area is prepared but not yet issuing live credentials.',
  },
  {
    q: 'Where do I find learning materials?',
    a: 'PDFs, recorded lessons and resources appear in the student portal for courses with an active verified subscription.',
  },
] as const;

function FaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-navy/10">
      <button
        type="button"
        className="flex w-full items-center justify-between gap-4 py-4 text-left"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span className="text-sm font-semibold text-navy sm:text-base">{question}</span>
        <ChevronDown
          size={18}
          className={`shrink-0 text-violet transition ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open ? <p className="pb-4 text-sm leading-relaxed text-navy/60">{answer}</p> : null}
    </div>
  );
}

export function LandingPage() {
  const [liveCourses, setLiveCourses] = useState<CourseDto[] | null>(null);
  const [packageLabel, setPackageLabel] = useState('Loading price…');

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [courses, status] = await Promise.all([
          fetchPublishedCourses(),
          api.get('/payments/mpesa/status'),
        ]);
        if (!cancelled) {
          setLiveCourses(courses);
          const amount = status.data?.data?.packagePriceKes as number | undefined;
          setPackageLabel(
            amount && amount >= 1
              ? `${formatKes(amount)} / month package`
              : 'Monthly package price not available',
          );
        }
      } catch {
        if (!cancelled) {
          setLiveCourses([]);
          setPackageLabel('Monthly package price not available');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const featured =
    liveCourses && liveCourses.length > 0
      ? liveCourses.map((course) => ({
          slug: course.slug,
          title: course.title,
          summary: course.description,
          level: course.level,
          duration: course.duration,
          topics: course.topics ?? [],
          priceLabel: packageLabel,
        }))
      : DEMO_COURSES.map((course) => ({
          slug: course.slug,
          title: course.title,
          summary: course.summary,
          level: course.level,
          duration: course.duration,
          topics: course.topics,
          priceLabel: packageLabel,
        }));

  return (
    <div className="min-h-screen bg-white">
      <SiteStatusBanner />
      {/* Hero — video background with readable overlay */}
      <section className="relative min-h-[100svh] overflow-hidden bg-[#071428]">
        <video
          className="absolute inset-0 h-full w-full object-cover motion-reduce:hidden"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster="/videos/dasi-hero-poster.svg"
          aria-hidden
        >
          <source src="/videos/dasi-hero-analytics.mp4" type="video/mp4" />
        </video>
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(105deg,rgba(7,20,40,0.82)_0%,rgba(11,31,74,0.72)_55%,rgba(7,20,40,0.78)_100%)] motion-reduce:bg-[#0B1F4A]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 hidden opacity-[0.14] motion-reduce:block"
          style={{
            backgroundImage:
              'radial-gradient(ellipse at 70% 40%, rgba(21,101,192,0.35), transparent 55%), linear-gradient(105deg,#071428 0%,#0b1f4a 45%,#132a5c 100%)',
          }}
        />
        <PublicNavbar variant="transparent" />

        <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-6xl items-center px-6 pb-16 pt-28 lg:pb-20 lg:pt-24">
          <div className="animate-fade-up max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2.5 rounded-full border border-gold/40 bg-navy/40 px-3 py-1.5 backdrop-blur">
              <InstitutionalLogo size="xs" variant="mark" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
                Data Analytic Solution Institute
              </span>
            </div>
            <h1 className="text-4xl font-bold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[3.25rem]">
              Build analytical skill that turns data into decisions
            </h1>
            <p className="mt-4 text-lg font-medium text-gold">{APP_SLOGAN}</p>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/80">
              Learn data analysis, Python, SQL and business intelligence through structured courses,
              live sessions, and a modern student portal.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                to="/courses"
                className="rounded-md bg-gold px-6 py-3 text-sm font-semibold text-navy transition hover:brightness-105"
              >
                Explore Courses
              </Link>
              <Link
                to="/register-and-pay"
                className="rounded-md border border-white/35 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/15"
              >
                Register Now
              </Link>
            </div>
            <div className="mt-10 grid gap-3 sm:grid-cols-3">
              {[
                { icon: Monitor, label: 'Online Learning' },
                { icon: GraduationCap, label: 'Expert Instructors' },
                { icon: BookOpen, label: 'Professional Courses' },
              ].map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="flex items-center gap-2 rounded-lg border border-white/12 bg-white/5 px-3 py-2.5 text-xs font-medium text-white/90 backdrop-blur"
                >
                  <Icon size={16} className="shrink-0 text-gold" />
                  {label}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Popular Learning Paths */}
      <section className="bg-light-grey px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet">Pathways</p>
          <h2 className="mt-3 text-3xl font-bold text-navy">Popular Learning Paths</h2>
          <p className="mt-3 max-w-2xl text-navy/60">
            The six official programmes. Open a course to see its monthly price when Super Admin has set one.
          </p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {DEMO_COURSES.map((path, index) => (
              <Link
                key={path.slug}
                to={`/courses/${path.slug}`}
                className="group overflow-hidden rounded-2xl border border-navy/8 bg-white shadow-sm shadow-violet/5 transition hover:-translate-y-1 hover:shadow-lg hover:shadow-violet/15"
              >
                <div className={`h-2 bg-gradient-to-r ${pathTones[index % pathTones.length]}`} />
                <div className="p-5">
                  <Sparkles size={18} className="text-violet" />
                  <h3 className="mt-3 text-sm font-semibold text-navy group-hover:text-violet">
                    {path.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-navy/55">{path.summary}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Institutional statistics — labelled placeholders */}
      <section className="bg-white px-6 py-16">
        <div className="mx-auto max-w-6xl">
          <DemoBanner>
            Institutional statistics below are placeholders until official figures are confirmed. Do
            not treat dashes as live results.
          </DemoBanner>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {stats.map((s) => (
              <div
                key={s.label}
                className="rounded-2xl border border-violet/15 bg-gradient-to-br from-violet/5 to-royal/5 p-5 text-center"
              >
                <p className="text-3xl font-bold text-navy">{s.value}</p>
                <p className="mt-1 text-sm font-semibold text-navy/80">{s.label}</p>
                <p className="mt-1 text-[11px] text-navy/45">{s.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured courses */}
      <section id="courses" className="bg-light-grey px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet">Catalogue</p>
              <h2 className="mt-3 text-3xl font-bold text-navy">Featured Courses</h2>
              <p className="mt-3 max-w-2xl text-navy/60">
                Advanced Excel, KoboToolbox, SPSS, Tableau, SQL, and Power BI. The fee is the monthly
                price configured for that course.
              </p>
            </div>
            <Link to="/courses" className="text-sm font-semibold text-violet hover:underline">
              View full catalogue →
            </Link>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((course) => (
              <article
                key={course.slug}
                className="flex flex-col rounded-2xl border border-navy/8 bg-white p-6 shadow-sm shadow-violet/5 transition hover:border-violet/30 hover:shadow-md"
              >
                <div className="flex h-28 items-center justify-center rounded-xl bg-gradient-to-br from-violet/15 to-royal/15">
                  <EducationalIllustration scene="learning" className="h-24 w-auto" />
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge>{course.level}</Badge>
                  <Badge variant="teal">Official</Badge>
                  <Badge variant="muted">{course.topics[0]}</Badge>
                </div>
                <h3 className="mt-3 text-lg font-semibold text-navy">{course.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-navy/60">{course.summary}</p>
                <ul className="mt-3 space-y-1 text-xs text-navy/55">
                  <li className="flex items-center gap-1">
                    <Clock3 size={12} /> {course.duration}
                  </li>
                  <li>Skills: {course.topics.slice(0, 3).join(', ')}</li>
                </ul>
                <p className="mt-4 text-sm font-semibold text-navy">{course.priceLabel}</p>
                <Link
                  to={`/courses/${course.slug}`}
                  className="mt-4 inline-flex justify-center rounded-md bg-gradient-to-r from-violet to-royal px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Enrol / View course
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* About */}
      <section className="bg-white px-6 py-20">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet">About DASI</p>
            <h2 className="mt-3 text-3xl font-bold text-navy">About the Institute</h2>
            <p className="mt-4 text-base leading-relaxed text-navy/65">
              {APP_NAME} is building a focused learning environment for data analytics education —
              combining institutional structure with practical tools and role-based access for
              students, teachers and administrators.
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {[
                {
                  title: 'Mission',
                  text: 'Equip learners to turn organisational data into clear insight.',
                },
                {
                  title: 'Vision',
                  text: 'A trusted institute for applied analytics education.',
                },
                {
                  title: 'Values',
                  text: 'Practical excellence, transparency and responsible impact.',
                },
                {
                  title: 'Methodology',
                  text: 'Lab-style practice, guided pathways and instructor support.',
                },
              ].map((item) => (
                <div key={item.title} className="rounded-xl border border-violet/15 bg-violet/5 p-4">
                  <h3 className="text-sm font-semibold text-navy">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-navy/60">{item.text}</p>
                </div>
              ))}
            </div>
            <Link
              to="/about"
              className="mt-6 inline-block text-sm font-semibold text-violet hover:underline"
            >
              Why choose DASI →
            </Link>
          </div>
          <EducationalIllustration scene="analytics" className="w-full max-w-md justify-self-center" />
        </div>
      </section>

      {/* Instructors — no human photos */}
      <section className="bg-light-grey px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet">Faculty</p>
              <h2 className="mt-3 text-3xl font-bold text-navy">Instructor directory</h2>
              <p className="mt-3 max-w-2xl text-navy/60">
                Initial-based avatars only. Staff identities are placeholders pending confirmation.
              </p>
            </div>
            <Link to="/instructors" className="text-sm font-semibold text-violet hover:underline">
              View all instructors →
            </Link>
          </div>
          <div className="mt-6">
            <DemoBanner>
              Placeholder instructor cards — replace with official DASI faculty records before launch.
            </DemoBanner>
          </div>
          <div className="mt-4 grid gap-6 md:grid-cols-3">
            {DEMO_INSTRUCTORS.map((person, idx) => (
              <Link
                key={person.slug}
                to={`/instructors/${person.slug}`}
                className="rounded-2xl border border-navy/8 bg-white p-6 shadow-sm transition hover:border-violet/30 hover:shadow-md"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-violet to-royal text-lg font-bold text-white">
                  {String(idx + 1).padStart(2, '0')}
                </div>
                <div className="mt-4">
                  <Badge variant="warning">Placeholder</Badge>
                </div>
                <h3 className="mt-3 text-base font-semibold text-navy">{person.displayName}</h3>
                <p className="mt-1 text-sm text-navy/55">{person.title}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Learning experience */}
      <section className="bg-white px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet">Experience</p>
          <h2 className="mt-3 text-3xl font-bold text-navy">Learning experience</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Laptop, title: 'Online learning', text: 'Access lessons and materials anywhere.' },
              { icon: Video, title: 'Live classes', text: 'Scheduled sessions with instructors.' },
              { icon: LineChart, title: 'Projects & assessments', text: 'Apply skills with practical work.' },
              { icon: Award, title: 'Certificates', text: 'Completion credentials when modules go live.' },
              { icon: BookOpen, title: 'Practical lessons', text: 'Tool-focused analytics practice.' },
              { icon: ShieldCheck, title: 'Assignments', text: 'Deadlines and submission workflows.' },
              { icon: Users, title: 'Student support', text: 'Messages and announcements channels.' },
              { icon: CheckCircle2, title: 'Course assessments', text: 'Quizzes and progress tracking.' },
            ].map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="rounded-2xl border border-navy/8 bg-gradient-to-br from-white to-violet/5 p-5 shadow-sm"
              >
                <Icon className="text-violet" size={22} />
                <h3 className="mt-3 text-sm font-semibold text-navy">{title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-navy/60">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Success stories placeholders */}
      <section className="bg-gradient-to-br from-violet/5 to-royal/5 px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet">Outcomes</p>
          <h2 className="mt-3 text-3xl font-bold text-navy">Student success stories</h2>
          <DemoBanner>
            No invented testimonials — layout placeholders until verified stories are supplied.
          </DemoBanner>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {['Story A', 'Story B', 'Story C'].map((label) => (
              <div
                key={label}
                className="rounded-2xl border border-dashed border-violet/25 bg-white p-6"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet/15 text-xs font-bold text-violet">
                  —
                </div>
                <Badge variant="muted">Pending approval</Badge>
                <p className="mt-4 text-sm italic text-navy/45">
                  “Approved student outcome narrative will appear here.”
                </p>
                <p className="mt-3 text-xs text-navy/40">{label}</p>
              </div>
            ))}
          </div>
          <Link
            to="/success-stories"
            className="mt-6 inline-block text-sm font-semibold text-violet hover:underline"
          >
            View success stories page →
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-white px-6 py-20">
        <div className="mx-auto max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet">FAQ</p>
          <h2 className="mt-3 text-3xl font-bold text-navy">Frequently asked questions</h2>
          <div className="mt-8 rounded-2xl border border-navy/8 bg-light-grey/60 px-5 sm:px-6">
            {faqs.map((item) => (
              <FaqItem key={item.q} question={item.q} answer={item.a} />
            ))}
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="bg-navy px-6 py-16">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-bold text-white sm:text-3xl">Ready to get started?</h2>
            <p className="mt-2 max-w-xl text-sm text-white/70">
              Contact admissions or create your student account today.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/contact"
              className="rounded-md bg-gold px-5 py-3 text-sm font-semibold text-navy"
            >
              Contact us
            </Link>
            <Link
              to="/register-and-pay"
              className="rounded-md border border-white/30 px-5 py-3 text-sm font-semibold text-white"
            >
              Register Now
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
