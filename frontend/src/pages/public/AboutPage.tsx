import { Target, Eye, Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_NAME, APP_SLOGAN } from '@/utils/constants';
import { DemoBanner } from '@/components/ui/DemoBanner';

const values = [
  {
    icon: Target,
    title: 'Practical excellence',
    text: 'Programmes emphasise workplace-ready analytics skills — cleaning, querying, visualising and explaining data.',
  },
  {
    icon: Eye,
    title: 'Transparent learning paths',
    text: 'Clear course structures, monthly access models and role-based portals for students, teachers and administrators.',
  },
  {
    icon: Heart,
    title: 'Responsible impact',
    text: 'We teach analysts to turn data into decisions that support institutions and communities with integrity.',
  },
] as const;

export function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">About</p>
      <h1 className="mt-3 text-3xl font-bold text-navy sm:text-4xl">About the Institute</h1>
      <p className="mt-4 max-w-3xl text-base leading-relaxed text-navy/65">
        {APP_NAME} is building a focused learning environment for data analytics education —
        combining institutional structure with practical tools, courses and secure role-based access.
      </p>
      <p className="mt-3 max-w-3xl text-base font-medium text-navy">{APP_SLOGAN}</p>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-navy/8 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-navy">Mission</h2>
          <p className="mt-3 text-sm leading-relaxed text-navy/65">
            Equip learners with the analytical skills and professional habits required to turn
            organisational data into clear insight and responsible decisions.
          </p>
        </section>
        <section className="rounded-2xl border border-navy/8 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-navy">Vision</h2>
          <p className="mt-3 text-sm leading-relaxed text-navy/65">
            To be a trusted institute for applied data analytics education — where students, teachers
            and administrators collaborate on a modern learning platform.
          </p>
        </section>
      </div>

      <h2 className="mt-12 text-2xl font-bold text-navy">Values</h2>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {values.map((item) => (
          <div key={item.title} className="rounded-2xl border border-navy/8 bg-light-grey/70 p-5">
            <item.icon className="text-royal" size={22} />
            <h3 className="mt-3 text-base font-semibold text-navy">{item.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-navy/60">{item.text}</p>
          </div>
        ))}
      </div>

      <div className="mt-10">
        <DemoBanner>
          Institutional history, leadership listings and formal accreditations will be published when
          officially confirmed. This page does not invent achievements.
        </DemoBanner>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <Link to="/courses" className="rounded-md bg-navy px-5 py-2.5 text-sm font-semibold text-white">
          Explore courses
        </Link>
        <Link
          to="/instructors"
          className="rounded-md border border-navy/15 px-5 py-2.5 text-sm font-semibold text-navy"
        >
          Instructor directory
        </Link>
      </div>
    </div>
  );
}
