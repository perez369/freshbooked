import { card, cardTitle } from "@/lib/ui-classes";
import { RemoteImage } from "@/components/remote-image";
import type { ServicesLayout } from "@/lib/services-layout";

export type StorefrontService = {
  id: string;
  name: string;
  durationMinutes: number;
  priceCents: number;
  imageUrl: string | null;
};

function formatPrice(cents: number) {
  return (cents / 100).toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
  });
}

function ServiceMeta(props: { service: StorefrontService }) {
  const { service } = props;
  return (
    <span className="text-zinc-600 dark:text-zinc-400">
      {service.durationMinutes} min · {formatPrice(service.priceCents)}
    </span>
  );
}

function ServiceImagePlaceholder(props: { className?: string }) {
  const { className = "" } = props;
  return (
    <div
      className={`flex items-center justify-center bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500 ${className}`}
      aria-hidden
    >
      <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0 0 22.5 18.75V5.25A2.25 2.25 0 0 0 20.25 3H3.75A2.25 2.25 0 0 0 1.5 5.25v13.5A2.25 2.25 0 0 0 3.75 21Z"
        />
      </svg>
    </div>
  );
}

function ServiceImage(props: { service: StorefrontService; className?: string }) {
  const { service, className = "" } = props;
  if (!service.imageUrl) {
    return <ServiceImagePlaceholder className={className} />;
  }

  return (
    <RemoteImage
      src={service.imageUrl}
      className={`object-cover ${className}`}
      fallback={<ServiceImagePlaceholder className={className} />}
    />
  );
}

function ServicesList(props: { services: StorefrontService[] }) {
  return (
    <ul className="mt-3 space-y-2">
      {props.services.map((s) => (
        <li
          key={s.id}
          className="flex justify-between border border-zinc-100 px-4 py-3 text-sm dark:border-zinc-800"
        >
          <span className="font-medium text-zinc-900 dark:text-zinc-50">{s.name}</span>
          <ServiceMeta service={s} />
        </li>
      ))}
    </ul>
  );
}

function ServicesGrid(props: { services: StorefrontService[] }) {
  return (
    <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {props.services.map((s) => (
        <li
          key={s.id}
          className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
        >
          <ServiceImage service={s} className="aspect-[4/3] w-full" />
          <div className="p-4">
            <p className="font-medium text-zinc-900 dark:text-zinc-50">{s.name}</p>
            <p className="mt-1 text-sm">
              <ServiceMeta service={s} />
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function ServicesFullwidth(props: { services: StorefrontService[] }) {
  return (
    <ul className="mt-4 space-y-0">
      {props.services.map((s, index) => (
        <li
          key={s.id}
          className={`border-y border-zinc-200 px-4 py-6 first:border-t-0 last:border-b-0 dark:border-zinc-800 ${
            index % 2 === 0 ? "bg-zinc-50 dark:bg-zinc-900/50" : "bg-white dark:bg-zinc-950"
          }`}
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">{s.name}</h3>
            <p className="text-sm sm:text-base">
              <ServiceMeta service={s} />
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function StorefrontServicesBlock(props: {
  services: StorefrontService[];
  layout: ServicesLayout;
  className?: string;
}) {
  const { services, layout, className = "" } = props;
  if (services.length === 0) return null;

  const sectionClass =
    layout === "FULLWIDTH" ? `overflow-hidden ${className}` : `${card} ${className}`;

  return (
    <section className={sectionClass}>
      <h2 className={cardTitle}>Services</h2>
      {layout === "GRID" ? (
        <ServicesGrid services={services} />
      ) : layout === "FULLWIDTH" ? (
        <ServicesFullwidth services={services} />
      ) : (
        <ServicesList services={services} />
      )}
    </section>
  );
}
