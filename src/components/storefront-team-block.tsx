import { card, cardTitle } from "@/lib/ui-classes";
import { RemoteImage } from "@/components/remote-image";

export type TeamMember = {
  id: string;
  name: string;
  instagramHandle: string | null;
  instagramUsername: string | null;
  instagramProfileImageUrl: string | null;
};

function memberInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function instagramUrl(handle: string) {
  return `https://www.instagram.com/${handle}/`;
}

export function StorefrontTeamBlock(props: { members: TeamMember[] }) {
  const { members } = props;
  if (members.length === 0) return null;

  return (
    <section className={card}>
      <h2 className={cardTitle}>Team</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {members.map((member) => {
          const handle = member.instagramUsername || member.instagramHandle;
          return (
            <li
              key={member.id}
              className="flex items-center gap-3 rounded-xl border border-zinc-100 px-3 py-3 dark:border-zinc-800"
            >
              {member.instagramProfileImageUrl ? (
                <RemoteImage
                  src={member.instagramProfileImageUrl}
                  className="h-12 w-12 shrink-0 rounded-full object-cover"
                  fallback={
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-sm font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                      aria-hidden
                    >
                      {memberInitials(member.name)}
                    </div>
                  }
                />
              ) : (
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-sm font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                  aria-hidden
                >
                  {memberInitials(member.name)}
                </div>
              )}
              <div className="min-w-0">
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{member.name}</p>
                {handle ? (
                  <a
                    href={instagramUrl(handle)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-zinc-600 underline decoration-zinc-300 underline-offset-2 hover:text-zinc-900 dark:text-zinc-400 dark:decoration-zinc-600 dark:hover:text-zinc-200"
                  >
                    @{handle}
                  </a>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
