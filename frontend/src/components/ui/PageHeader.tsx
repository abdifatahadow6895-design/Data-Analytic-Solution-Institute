interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  tone?: 'light' | 'dark';
}

export function PageHeader({ title, description, actions, tone = 'light' }: PageHeaderProps) {
  const dark = tone === 'dark';
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1
          className={`text-2xl font-bold tracking-tight sm:text-3xl ${
            dark ? 'text-white' : 'text-navy'
          }`}
        >
          {title}
        </h1>
        {description ? (
          <p
            className={`mt-2 max-w-2xl text-sm leading-relaxed ${
              dark ? 'text-slate-400' : 'text-navy/60'
            }`}
          >
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
