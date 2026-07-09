export function BrandMark(props: { className?: string }) {
  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-sm font-bold text-white dark:bg-zinc-100 dark:text-zinc-900 ${props.className ?? ""}`}
      aria-hidden
    >
      FB
    </span>
  );
}
