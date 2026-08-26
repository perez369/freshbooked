"use client";

import { useEffect, useRef } from "react";
import { completeOwnerImpersonation } from "@/app/actions/impersonate";

export function ImpersonateHandoff({ token }: { token: string }) {
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void completeOwnerImpersonation(token);
  }, [token]);

  return (
    <main className="mx-auto flex min-h-[40vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <p className="text-sm text-neutral-600">Opening merchant admin…</p>
    </main>
  );
}
