import type { ReactNode } from 'react';

type PageHeaderProps = {
  title: string;
  eyebrow?: string;
  description?: string;
  action?: ReactNode;
};

/** Title band for every page except Home. */
export function PageHeader({ title, eyebrow, description, action }: PageHeaderProps) {
  return (
    <div className="texture edge-glow border-b">
      <div className="shell space-y-4 py-14 sm:py-20">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1 className="text-title">{title}</h1>
        {description ? <p className="max-w-2xl text-lg text-muted">{description}</p> : null}
        {action}
      </div>
    </div>
  );
}
