"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireOwnerSession } from "@/lib/owner-auth";
import { resolveRequestContext } from "@/lib/request-context";

export type StaffFormState = {
  error?: string;
  ok?: boolean;
};

async function getAuthedShopId(): Promise<string | null> {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") return null;

  try {
    await requireOwnerSession(ctx.shop.id);
    return ctx.shop.id;
  } catch {
    return null;
  }
}

export async function addStaffMember(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Staff member name is required." };

  try {
    await prisma.stylist.create({
      data: { shopId, name, active: true },
    });
    revalidatePath("/admin/staff");
    revalidatePath("/admin");
    return { ok: true };
  } catch {
    return { error: "Could not add staff member." };
  }
}

export async function updateStaffMember(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const active = formData.get("active") === "true";

  if (!id || !name) return { error: "Staff member name is required." };

  const stylist = await prisma.stylist.findFirst({ where: { id, shopId } });
  if (!stylist) return { error: "Staff member not found." };

  try {
    await prisma.stylist.update({
      where: { id },
      data: { name, active },
    });
    revalidatePath("/admin/staff");
    revalidatePath("/admin");
    return { ok: true };
  } catch {
    return { error: "Could not update staff member." };
  }
}

export async function deleteStaffMember(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing staff member." };

  const stylist = await prisma.stylist.findFirst({
    where: { id, shopId },
    include: { _count: { select: { appointments: true } } },
  });
  if (!stylist) return { error: "Staff member not found." };

  if (stylist._count.appointments > 0) {
    try {
      await prisma.stylist.update({
        where: { id },
        data: { active: false },
      });
      revalidatePath("/admin/staff");
      revalidatePath("/admin");
      return { ok: true };
    } catch {
      return { error: "Could not deactivate staff member." };
    }
  }

  try {
    await prisma.stylist.delete({ where: { id } });
    revalidatePath("/admin/staff");
    revalidatePath("/admin");
    return { ok: true };
  } catch {
    return { error: "Could not remove staff member." };
  }
}
