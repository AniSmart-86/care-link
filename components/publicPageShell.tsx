import type { ReactNode } from "react";

interface PublicPageShellProps {
  eyebrow?: string;
  title: string;
  description: string;
  children: ReactNode;
}

export default function PublicPageShell({
  eyebrow = "NdụLinka",
  title,
  description,
  children,
}: PublicPageShellProps) {
  return (
    <div className="min-h-[65vh] bg-background">
      <div className="container mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6 sm:py-16">
        <header className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">{eyebrow}</p>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">{title}</h1>
          <p className="text-base leading-relaxed text-muted-foreground">{description}</p>
        </header>
        <div className="space-y-6 text-sm leading-7 text-gray-300 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-white [&_h3]:mb-1 [&_h3]:font-semibold [&_h3]:text-emerald-300 [&_p+p]:mt-3 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
          {children}
        </div>
      </div>
    </div>
  );
}
