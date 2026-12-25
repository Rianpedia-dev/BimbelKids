import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { BADGE_TONE_CLASSES, type BadgeTone, type StatusMeta } from "@/lib/status-maps";

export function StatusBadge({
  meta,
  label,
  tone,
  className,
}: {
  meta?: StatusMeta;
  label?: string;
  tone?: BadgeTone;
  className?: string;
}) {
  const finalLabel = meta?.label ?? label ?? "-";
  const finalTone = meta?.tone ?? tone ?? "neutral";
  return (
    <Badge
      variant="outline"
      className={cn(
        "h-auto rounded-full whitespace-nowrap px-2.5 py-0.5 text-[11px] font-medium",
        BADGE_TONE_CLASSES[finalTone],
        className
      )}
    >
      {finalLabel}
    </Badge>
  );
}
