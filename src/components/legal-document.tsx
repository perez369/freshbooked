import Link from "next/link";
import { card, pageMain, pageSubtitle, pageTitle } from "@/lib/ui-classes";

type Props = {
  title: string;
  lastUpdated: string;
  children: React.ReactNode;
};

export function LegalDocument(props: Props) {
  return (
    <main className={pageMain}>
      <div>
        <h1 className={pageTitle}>{props.title}</h1>
        <p className={pageSubtitle}>Last updated: {props.lastUpdated}</p>
      </div>

      <article
        className={`${card} max-w-3xl space-y-6 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300`}
      >
        {props.children}
      </article>

      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        <Link href="/login" className="underline hover:text-zinc-700 dark:hover:text-zinc-200">
          Back to sign in
        </Link>
      </p>
    </main>
  );
}

export function LegalSection(props: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">{props.title}</h2>
      <div className="mt-2 space-y-3">{props.children}</div>
    </section>
  );
}
