"use client";

import { useActionState } from "react";
import { createAdminAccount, type AccountState } from "@/app/admin/accounts/actions";

export function AccountForm() {
  const [state, action, pending] = useActionState<AccountState, FormData>(createAdminAccount, {});
  return <form action={action} className="admin-form">
    <label>Email<input name="email" type="email" autoComplete="off" required maxLength={254} /></label>
    <label>Password<input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} /></label>
    <label>Confirm password<input name="confirmation" type="password" autoComplete="new-password" required minLength={12} maxLength={128} /></label>
    <p>New accounts have administrator access. Share the password securely with the account holder.</p>
    {state.error && <p role="alert" className="admin-error">{state.error}</p>}
    {state.success && <p role="status" className="cms-notice">{state.success}</p>}
    <button type="submit" disabled={pending}>{pending ? "Creating…" : "Create administrator"}</button>
  </form>;
}
