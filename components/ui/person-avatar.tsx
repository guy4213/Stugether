import { cn } from "cn";
import { getAvatarUrl } from "@/lib/storage";
import { personTone } from "@/lib/ui/people";
import { defaultAvatarFor } from "@/lib/avatars/presets";

// The student's photo, or their chosen ready-made avatar, or — if they have
// neither — an automatic one picked by id (no initials, client QA 11.2026).
// `ring` draws the blue→teal gradient ring used for "you" and available users.
export function PersonAvatar({
  id,
  name,
  avatarPath,
  className,
  ring = false,
  online = false,
}: {
  id: string;
  name: string;
  avatarPath?: string | null;
  className?: string;
  ring?: boolean;
  online?: boolean;
}) {
  const face = (
    <span
      className={cn(
        "flex size-full items-center justify-center overflow-hidden rounded-full font-bold",
        personTone(id),
        ring && "border-2 border-white",
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- public storage URL, tiny avatar */}
      <img
        src={getAvatarUrl(avatarPath || defaultAvatarFor(id))}
        alt=""
        className="size-full object-cover"
      />
    </span>
  );

  return (
    <span
      role="img"
      // The green dot is colour only: say it in the name too (WCAG 1.4.1).
      aria-label={online ? `${name}, מחובר/ת עכשיו` : name}
      className={cn(
        "relative inline-flex size-10 shrink-0 rounded-full text-sm",
        ring && "bg-brand-diag p-0.5",
        className,
      )}
    >
      {face}
      {online && (
        <span className="absolute bottom-0 left-0 size-[26%] min-h-2.5 min-w-2.5 rounded-full border-2 border-white bg-success" />
      )}
    </span>
  );
}
