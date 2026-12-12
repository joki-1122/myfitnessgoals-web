/**
 * Branded placeholder for a trainer's cover slot when they have no cover photo.
 * Layers a dot grid and two soft brand-colored glows over the parent's gradient
 * so the banner still reads as an intentional design instead of an empty band.
 * Pure presentational — safe in both server and client components.
 */
export function CoverFallback() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {/* Dot grid — ties into the site's background texture */}
      <div
        className="absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage: 'radial-gradient(var(--primary) 1px, transparent 1px)',
          backgroundSize: '16px 16px',
        }}
      />
      {/* Soft brand glows for depth */}
      <div className="absolute -right-10 -top-12 h-44 w-44 rounded-full bg-teal-accent/20 blur-2xl" />
      <div className="absolute -left-10 bottom-0 h-36 w-36 rounded-full bg-primary/20 blur-2xl" />
    </div>
  );
}
