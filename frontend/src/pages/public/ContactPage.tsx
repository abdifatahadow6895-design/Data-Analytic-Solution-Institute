import { useState, type FormEvent } from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { APP_NAME } from '@/utils/constants';
import { DemoBanner } from '@/components/ui/DemoBanner';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      setFeedback('Please complete all fields.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFeedback('Enter a valid email address.');
      return;
    }
    setFeedback(
      'Thank you — your message was validated locally. Contact delivery is not connected in this demonstration build.',
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">Contact</p>
      <h1 className="mt-3 text-3xl font-bold text-navy sm:text-4xl">Get in touch</h1>
      <p className="mt-3 max-w-2xl text-base text-navy/60">
        Reach the {APP_NAME} team for admissions, partnerships, and technical support.
      </p>

      <div className="mt-6">
        <DemoBanner>This form checks the message locally. It does not send email.</DemoBanner>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div className="space-y-5">
          <div className="flex gap-3 rounded-xl border border-navy/8 bg-white p-5">
            <Mail className="mt-0.5 text-royal" size={18} />
            <div>
              <p className="text-sm font-semibold text-navy">Email</p>
              <a href="mailto:Dasiinstitute@gmail.com" className="mt-1 block text-sm text-navy/60 hover:text-royal">
                Dasiinstitute@gmail.com
              </a>
            </div>
          </div>
          <div className="flex gap-3 rounded-xl border border-navy/8 bg-white p-5">
            <Phone className="mt-0.5 text-royal" size={18} />
            <div>
              <p className="text-sm font-semibold text-navy">Phone</p>
              <a href="tel:+254715238217" className="mt-1 block text-sm text-navy/60 hover:text-royal">
                +254715238217
              </a>
            </div>
          </div>
          <div className="flex gap-3 rounded-xl border border-navy/8 bg-white p-5">
            <MapPin className="mt-0.5 text-royal" size={18} />
            <div>
              <p className="text-sm font-semibold text-navy">Campus</p>
              <p className="mt-1 text-sm text-navy/60">Dadaab Refugee Camp, Fafi, Garissa County, Kenya.</p>
            </div>
          </div>
        </div>

        <form
          className="rounded-xl border border-navy/8 bg-white p-6 shadow-sm shadow-navy/5"
          onSubmit={onSubmit}
        >
          <p className="text-sm font-semibold text-navy">Send a message</p>
          <p className="mt-1 text-xs text-navy/45">
            Validates locally; does not send email in this build.
          </p>
          <label className="mt-5 block text-xs font-semibold uppercase tracking-wide text-navy/50">
            Full name
            <input
              className="mt-1.5 w-full rounded-md border border-navy/15 bg-light-grey px-3 py-2.5 text-sm text-navy outline-none focus:border-royal"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              required
            />
          </label>
          <label className="mt-4 block text-xs font-semibold uppercase tracking-wide text-navy/50">
            Email
            <input
              className="mt-1.5 w-full rounded-md border border-navy/15 bg-light-grey px-3 py-2.5 text-sm text-navy outline-none focus:border-royal"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </label>
          <label className="mt-4 block text-xs font-semibold uppercase tracking-wide text-navy/50">
            Message
            <textarea
              className="mt-1.5 min-h-28 w-full rounded-md border border-navy/15 bg-light-grey px-3 py-2.5 text-sm text-navy outline-none focus:border-royal"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can we help?"
              required
            />
          </label>
          {feedback ? <p className="mt-4 text-sm text-amber-800">{feedback}</p> : null}
          <button
            type="submit"
            className="mt-5 w-full rounded-md bg-navy px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-navy/90"
          >
            Submit
          </button>
        </form>
      </div>
    </div>
  );
}
