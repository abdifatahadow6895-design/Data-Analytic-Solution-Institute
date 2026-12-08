import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import type { CourseDto } from '@/services/billing';

interface CourseMultiSelectProps {
  courses: CourseDto[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
  status: 'loading' | 'ready' | 'empty' | 'error';
  error?: string | null;
}

export function CourseMultiSelect({
  courses,
  selectedIds,
  onToggle,
  onRemove,
  status,
  error,
}: CourseMultiSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = useMemo(
    () => courses.filter((course) => selectedIds.includes(course.id)),
    [courses, selectedIds],
  );

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const summary =
    selected.length === 0
      ? 'Select course(s)'
      : selected.length === 1
        ? selected[0].title
        : `${selected.length} courses selected`;

  return (
    <div ref={rootRef} className="relative">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#0B1F4A]/55">Select course(s)</p>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={status !== 'ready'}
        onClick={() => setOpen((value) => !value)}
        className="mt-1.5 flex w-full items-center justify-between rounded-xl border border-[#0B1F4A]/15 bg-[#F4F7FB] px-3.5 py-2.5 text-left text-sm text-[#0B1F4A] outline-none hover:border-[#1565C0]/40 focus:border-[#1565C0] disabled:opacity-70"
      >
        <span className={selected.length === 0 ? 'text-[#0B1F4A]/45' : 'font-medium'}>{summary}</span>
        <ChevronDown size={16} className={open ? 'rotate-180' : ''} />
      </button>

      {selected.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-2">
          {selected.map((course) => (
            <li
              key={course.id}
              className="inline-flex items-center gap-1 rounded-full border border-[#1565C0]/25 bg-[#1565C0]/10 px-2.5 py-1 text-xs font-medium text-[#0B1F4A]"
            >
              {course.title}
              <button
                type="button"
                aria-label={`Remove ${course.title}`}
                onClick={() => onRemove(course.id)}
                className="rounded-full p-0.5 hover:bg-[#1565C0]/20"
              >
                <X size={12} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {open && status === 'ready' ? (
        <ul
          role="listbox"
          aria-multiselectable="true"
          className="absolute z-20 mt-2 max-h-72 w-full overflow-auto rounded-xl border border-[#0B1F4A]/12 bg-white p-1 shadow-xl"
        >
          {courses.map((course) => {
            const checked = selectedIds.includes(course.id);
            return (
              <li key={course.id} role="option" aria-selected={checked}>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg px-3 py-2.5 hover:bg-[#F4F7FB]">
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 accent-[#1565C0]"
                    checked={checked}
                    onChange={() => onToggle(course.id)}
                  />
                  <span className="flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#0B1F4A]">{course.title}</span>
                      {checked ? <Check size={14} className="text-[#1565C0]" /> : null}
                    </span>
                    <span className="mt-0.5 block text-xs text-[#0B1F4A]/55">
                      {course.level} · Included in the monthly package
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      ) : null}

      {status === 'loading' ? (
        <p className="mt-2 text-sm text-[#0B1F4A]/55">Loading courses…</p>
      ) : null}
      {status === 'empty' || status === 'error' ? (
        <p className="mt-2 text-sm text-red-700">{error}</p>
      ) : null}
    </div>
  );
}
