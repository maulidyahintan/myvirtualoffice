'use client';

import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';

/**
 * Form for a server action that does not revalidate: after the action it refreshes the page with
 * router.refresh(), which keeps the scroll position, so a long list does not jump back to the top.
 */
export function StayInPlaceForm({ action, children }: { action: (form: FormData) => Promise<void>; children: ReactNode }) {
  const router = useRouter();
  const submit = async (form: FormData) => {
    await action(form);
    router.refresh();
  };
  return <form action={submit}>{children}</form>;
}
