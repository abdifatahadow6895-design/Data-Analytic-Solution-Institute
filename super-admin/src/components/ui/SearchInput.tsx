import { Search } from 'lucide-react';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  tone?: 'light' | 'dark';
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search…',
  className = '',
  tone = 'light',
}: SearchInputProps) {
  const dark = tone === 'dark';
  return (
    <label className={`relative block ${className}`}>
      <Search
        size={16}
        className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${
          dark ? 'text-slate-500' : 'text-navy/40'
        }`}
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full rounded-md border py-2.5 pl-9 pr-3 text-sm outline-none transition ${
          dark
            ? 'border-white/10 bg-[#111827] text-slate-100 focus:border-violet-400'
            : 'border-navy/15 bg-white text-navy focus:border-royal'
        }`}
      />
    </label>
  );
}
