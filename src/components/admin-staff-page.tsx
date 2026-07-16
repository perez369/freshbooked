"use client";

import { useActionState, useState } from "react";
import {
  addStaffMember,
  updateStaffMember,
  deleteStaffMember,
  type StaffFormState,
} from "@/app/actions/staff";
import {
  badge,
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

type StaffMember = {
  id: string;
  name: string;
  active: boolean;
  instagramHandle: string | null;
  instagramUsername: string | null;
  instagramProfileImageUrl: string | null;
  _count: { appointments: number };
};

function EditRow(props: { member: StaffMember; onDone: () => void }) {
  const { member, onDone } = props;
  const [updateState, updateAction, updatePending] = useActionState(
    async (prev: StaffFormState, fd: FormData) => {
      const result = await updateStaffMember(prev, fd);
      if (result.ok) onDone();
      return result;
    },
    {} as StaffFormState,
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    async (prev: StaffFormState, fd: FormData) => {
      const result = await deleteStaffMember(prev, fd);
      if (result.ok) onDone();
      return result;
    },
    {} as StaffFormState,
  );

  return (
    <tr className={tableRow}>
      <td className="px-3 py-3" colSpan={5}>
        <form action={updateAction} className="grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="id" value={member.id} />
          <label className="sm:col-span-2">
            <span className={labelUpper}>Name</span>
            <input name="name" required defaultValue={member.name} className={input} />
          </label>
          <label className="sm:col-span-2">
            <span className={labelUpper}>Instagram handle</span>
            <input
              name="instagramHandle"
              defaultValue={member.instagramHandle ? `@${member.instagramHandle}` : ""}
              className={input}
              placeholder="@username"
            />
          </label>
          {member.instagramProfileImageUrl ? (
            <div className="flex items-center gap-2 sm:col-span-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={member.instagramProfileImageUrl}
                alt=""
                className="h-10 w-10 rounded-full object-cover"
              />
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Profile photo from @{member.instagramUsername || member.instagramHandle}
              </p>
            </div>
          ) : null}
          <label className="flex items-center gap-2 self-center sm:col-span-2">
            <input
              type="checkbox"
              name="active"
              value="true"
              defaultChecked={member.active}
              className="h-4 w-4 rounded border-zinc-300 dark:border-zinc-700"
            />
            <span className="text-sm text-zinc-700 dark:text-zinc-300">Active</span>
          </label>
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
          <input type="hidden" name="id" value={member.id} />
          <button type="submit" disabled={deletePending} className="text-sm text-red-600 hover:underline dark:text-red-400">
            {member._count.appointments > 0 ? "Deactivate" : "Remove"}
          </button>
          {member._count.appointments > 0 ? (
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              Has {member._count.appointments} appointment{member._count.appointments === 1 ? "" : "s"} — will be deactivated instead of deleted.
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

export function AdminStaffPage(props: { staff: StaffMember[] }) {
  const { staff } = props;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addState, addAction, addPending] = useActionState(
    addStaffMember,
    {} as StaffFormState,
  );

  return (
    <main className={pageMain}>
      <div>
        <h1 className={pageTitle}>Staff</h1>
        <p className={pageSubtitle}>
          Add and manage the team members who can be booked for appointments.
        </p>
      </div>

      <section className={card}>
        <h2 className={cardTitle}>Add staff member</h2>
        <p className={cardText}>They&apos;ll appear as a bookable option on your public site.</p>
        <form
          action={addAction}
          className="mt-3 grid gap-3 sm:grid-cols-2 sm:items-end"
          key={addState.ok ? "added" : "form"}
        >
          <label>
            <span className={labelUpper}>Name</span>
            <input name="name" required className={input} placeholder="Alex" />
          </label>
          <label>
            <span className={labelUpper}>Instagram handle</span>
            <input name="instagramHandle" className={input} placeholder="@username" />
          </label>
          <div className="sm:col-span-2">
            <button type="submit" disabled={addPending} className={btn}>
              {addPending ? "Adding…" : "Add"}
            </button>
          </div>
        </form>
        {addState.error ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{addState.error}</p>
        ) : null}
        {addState.ok ? (
          <p className="mt-3 text-sm text-green-700 dark:text-green-400">Staff member added.</p>
        ) : null}
      </section>

      <section className={`min-w-0 ${card}`}>
        <h2 className={cardTitle}>Current staff</h2>
        <p className={cardText}>
          {staff.length === 0
            ? "No staff added yet."
            : `${staff.length} team member${staff.length === 1 ? "" : "s"}.`}
        </p>

        {staff.length > 0 ? (
          <div className={`mt-4 ${tableWrap}`}>
            <table className="w-full min-w-[28rem] text-left text-sm">
              <thead>
                <tr className={tableHead}>
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Instagram</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium">Appointments</th>
                  <th className="w-20 px-3 py-2" aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {staff.map((m) =>
                  editingId === m.id ? (
                    <EditRow key={m.id} member={m} onDone={() => setEditingId(null)} />
                  ) : (
                    <tr key={m.id} className={tableRow}>
                      <td className="px-3 py-3 font-medium text-zinc-900 dark:text-zinc-50">
                        {m.name}
                      </td>
                      <td className="px-3 py-3 text-zinc-600 dark:text-zinc-400">
                        {m.instagramHandle ? `@${m.instagramHandle}` : "—"}
                      </td>
                      <td className="px-3 py-3">
                        <span className={badge}>
                          {m.active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-zinc-600 dark:text-zinc-400">
                        {m._count.appointments}
                      </td>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => setEditingId(m.id)}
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
