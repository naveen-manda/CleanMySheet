import { cn } from "@/lib/utils";
import {
  MARK_MOTION,
  MARK_SHEET_D,
  MARK_SPARKLE_D,
  MARK_VIEWBOX,
} from "@/lib/brand-mark";

function MarkShapes() {
  return (
    <>
      {MARK_MOTION.map((m) => (
        <g key={m.y}>
          <circle cx={m.x} cy={m.y} r={2.2} />
          <rect x={m.x + 1.15} y={m.y - 1.15} width={m.w} height={2.3} rx={1.15} />
        </g>
      ))}
      <path fillRule="evenodd" d={MARK_SHEET_D} />
      <g transform="translate(67 66) rotate(-38)">
        <rect x="-16" y="-3.5" width="32" height="7" rx="2.4" />
        <rect x="-2.8" y="2.4" width="5.6" height="16.5" rx="2.4" />
      </g>
      <path d={MARK_SPARKLE_D} />
    </>
  );
}

export function BrandMark({
  className,
  size,
  color,
}: {
  className?: string;
  size?: number;
  color?: string;
}) {
  return (
    <svg
      viewBox={MARK_VIEWBOX}
      fill={color ?? "currentColor"}
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      className={cn("shrink-0 overflow-visible", className)}
      shapeRendering="geometricPrecision"
      aria-hidden
    >
      <MarkShapes />
    </svg>
  );
}

export function BrandLogo({
  className,
  height = 32,
}: {
  className?: string;
  height?: number;
  priority?: boolean;
}) {
  const textPx = Math.round(height * 0.68);
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-[0.4em]", className)}>
      <BrandMark size={height} className="shrink-0 text-primary" />
      <span
        className="truncate font-semibold tracking-[-0.04em] text-foreground"
        style={{ fontSize: textPx, lineHeight: 1 }}
      >
        Clean
        <span className="text-primary">My</span>
        Sheet
      </span>
    </span>
  );
}

export function BrandIcon({
  className,
  size = 32,
  alt = "",
}: {
  className?: string;
  size?: number;
  alt?: string;
  priority?: boolean;
}) {
  return (
    <span className={cn("inline-flex", className)} role={alt ? "img" : undefined} aria-label={alt || undefined}>
      <BrandMark size={size} className="text-primary" />
    </span>
  );
}
