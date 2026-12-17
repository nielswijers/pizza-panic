import { getStuckSignal } from "@pizza-panic/shared";
import type { OrderStatus } from "@pizza-panic/shared";
import { useEffect, useState } from "react";
import { cn } from "~/lib/utils";

const REFRESH_MS = 1000;

export function StuckSignal({
  status,
  statusChangedAt,
}: {
  status: typeof OrderStatus.Type;
  statusChangedAt: string;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), REFRESH_MS);
    return () => clearInterval(id);
  }, []);

  const signal = getStuckSignal(status, statusChangedAt, now);
  if (!signal) {
    return null;
  }
  const seconds = Math.ceil(signal.remainingMs / 1000);
  const timer = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        signal.level === "stuck" && "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
        signal.level === "warning" &&
          "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
        signal.level === "ok" && "text-muted-foreground opacity-0 group-hover:opacity-100",
      )}
    >
      {signal.level === "stuck" ? "Te lang" : <span className="tabular-nums">{timer}</span>}
    </span>
  );
}
