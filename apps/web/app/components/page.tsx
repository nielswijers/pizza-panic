import { ArrowLeftIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { cn } from "~/lib/utils";

export function Page({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("flex flex-col gap-4", className)}>{children}</div>;
}

export function PageTitle({ children }: { children: ReactNode }) {
  return <h1 className="text-xl font-semibold">{children}</h1>;
}

export function PageDescription({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

export function PageHeader({ title, actions }: { title: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <PageTitle>{title}</PageTitle>
      {actions}
    </div>
  );
}

export function PageBackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="flex items-center gap-1 text-sm text-muted-foreground hover:underline">
      <ArrowLeftIcon className="size-4" /> {children}
    </Link>
  );
}
