"use client";

import { useActionState, useState } from "react";
import {
  addService,
  updateService,
  deleteService,
  type ServiceFormState,
} from "@/app/actions/services";
import { AdminServicesLayoutPicker } from "@/components/admin-services-layout-picker";
import { ServiceImagePicker } from "@/components/service-image-picker";
import type { ServicesLayout } from "@/lib/services-layout";
import {
  btn,
  btnSm,
  card,
  cardText,
  cardTitle,
  input,
  labelUpper,
  pageMain,
  pageSubtitle,
  pageTitle,
  tableHead,
  tableRow,
  tableWrap,
} from "@/lib/ui-classes";

type ServiceRow = {
  id: string;
  name: string;
  durationMinutes: number;
  priceCents: number;
  imageUrl: string | null;
  _count: { appointments: number };
};

function formatPrice(cents: number) {
  return (cents / 100).toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
  });
}

function formatPriceInput(cents: number) {
  return (cents / 100).toFixed(2);
}

function EditRow(props: { service: ServiceRow; onDone: () => void; pexelsEnabled: boolean }) {
  const { service, onDone, pexelsEnabled } = props;
  const [updateState, updateAction, updatePending] = useActionState(
    async (prev: ServiceFormState, fd: FormData) => {
      const result = await updateService(prev, fd);
      if (result.ok) onDone();
      return result;
    },
    {} as ServiceFormState,
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    async (prev: ServiceFormState, fd: FormData) => {
      const result = await deleteService(prev, fd);
      if (result.ok) onDone();
      return result;
    },
    {} as ServiceFormState,
  );

  return (
    <tr className={tableRow}>
      <td className="px-3 py-3" colSpan={5}>
        <form action={updateAction} className="grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="id" value={service.id} />
          <label className="sm:col-span-2">
            <span className={labelUpper}>Name</span>
            <input name="name" required defaultValue={service.name} className={input} />
          </label>
          <label>
            <span className={labelUpper}>Duration (minutes)</span>
            <input
              name="durationMinutes"
              type="number"
              min={1}
              max={1440}
              required
              defaultValue={service.durationMinutes}
              className={input}
            />
          </label>
          <label>
            <span className={labelUpper}>Price ($)</span>
            <input
              name="price"
              type="number"
              min={0}
              step="0.01"
              required
              defaultValue={formatPriceInput(service.priceCents)}
              className={input}
            />
          </label>
          <div className="sm:col-span-2">
            <ServiceImagePicker
              defaultValue={service.imageUrl ?? ""}
              pexelsEnabled={pexelsEnabled}
            />
          </div>
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" disabled={updatePending} className={btnSm}>
              {updatePending ? "Saving…" : "Save"}
            </button>
            <button type="button" onClick={onDone} className={btnSm}>
              Cancel
            </button>
          </div>
        </form>
        {updateState.error ? (
          <p className="mt-2 text-sm text-red-600 dark:text-red-400">{updateState.error}</p>
        ) : null}

        <form action={deleteAction} className="mt-3 flex items-center gap-3 border-t border-zinc-100 pt-3 dark:border-zinc-800">
          <input type="hidden" name="id" value={service.id} />
          <button
            type="submit"
            disabled={deletePending || service._count.appointments > 0}
            className="text-sm text-red-600 hover:underline disabled:cursor-not-allowed disabled:opacity-50 dark:text-red-400"
          >
            Remove
          </button>
          {service._count.appointments > 0 ? (
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              Has {service._count.appointments} appointment
              {service._count.appointments === 1 ? "" : "s"} — cannot be removed.
            </span>
          ) : null}
          {deleteState.error ? (
            <span className="text-sm text-red-600 dark:text-red-400">{deleteState.error}</span>
          ) : null}
        </form>
      </td>
    </tr>
  );
}

export function AdminServicesPage(props: {
  services: ServiceRow[];
  servicesLayout: ServicesLayout;
  pexelsEnabled: boolean;
}) {
  const { services, servicesLayout, pexelsEnabled } = props;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addState, addAction, addPending] = useActionState(
    addService,
    {} as ServiceFormState,
  );

  return (
    <main className={pageMain}>
      <div>
        <h1 className={pageTitle}>Services</h1>
        <p className={pageSubtitle}>
          Add and manage the services customers can book on your storefront.
        </p>
      </div>

      <AdminServicesLayoutPicker layout={servicesLayout} />

      <section className={card}>
        <h2 className={cardTitle}>Add service</h2>
        <p className={cardText}>
          New services appear on your public booking page and in appointment forms.
        </p>
        <form
          action={addAction}
          className="mt-3 grid gap-3 sm:grid-cols-2 sm:items-end"
          key={addState.ok ? "added" : "form"}
        >
          <label className="sm:col-span-2">
            <span className={labelUpper}>Name</span>
            <input name="name" required className={input} placeholder="Haircut" />
          </label>
          <label>
            <span className={labelUpper}>Duration (minutes)</span>
            <input
              name="durationMinutes"
              type="number"
              min={1}
              max={1440}
              required
              defaultValue={30}
              className={input}
            />
          </label>
          <label>
            <span className={labelUpper}>Price ($)</span>
            <input
              name="price"
              type="number"
              min={0}
              step="0.01"
              required
              defaultValue="35.00"
              className={input}
            />
          </label>
          <div className="sm:col-span-2">
            <ServiceImagePicker pexelsEnabled={pexelsEnabled} />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" disabled={addPending} className={btn}>
              {addPending ? "Adding…" : "Add service"}
            </button>
          </div>
        </form>
        {addState.error ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{addState.error}</p>
        ) : null}
        {addState.ok ? (
          <p className="mt-3 text-sm text-green-700 dark:text-green-400">Service added.</p>
        ) : null}
      </section>

      <section className={`min-w-0 ${card}`}>
        <h2 className={cardTitle}>Current services</h2>
        <p className={cardText}>
          {services.length === 0
            ? "No services added yet."
            : `${services.length} service${services.length === 1 ? "" : "s"}.`}
        </p>

        {services.length > 0 ? (
          <div className={`mt-4 ${tableWrap}`}>
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead>
                <tr className={tableHead}>
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Duration</th>
                  <th className="px-3 py-2 font-medium">Price</th>
                  <th className="px-3 py-2 font-medium">Bookings</th>
                  <th className="w-20 px-3 py-2" aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {services.map((s) =>
                  editingId === s.id ? (
                    <EditRow
                      key={s.id}
                      service={s}
                      pexelsEnabled={pexelsEnabled}
                      onDone={() => setEditingId(null)}
                    />
                  ) : (
                    <tr key={s.id} className={tableRow}>
                      <td className="px-3 py-3 font-medium text-zinc-900 dark:text-zinc-50">
                        {s.name}
                      </td>
                      <td className="px-3 py-3 text-zinc-600 dark:text-zinc-400">
                        {s.durationMinutes} min
                      </td>
                      <td className="px-3 py-3 text-zinc-600 dark:text-zinc-400">
                        {formatPrice(s.priceCents)}
                      </td>
                      <td className="px-3 py-3 text-zinc-600 dark:text-zinc-400">
                        {s._count.appointments}
                      </td>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => setEditingId(s.id)}
                          className={btnSm}
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </main>
  );
}
