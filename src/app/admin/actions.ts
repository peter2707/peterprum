"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";

export async function login(_previous: string, form: FormData): Promise<string> {
  try {
    await signIn("credentials", { email: form.get("email"), password: form.get("password"), redirectTo: "/admin" });
    return "";
  } catch (error) {
    if (error instanceof AuthError) return "Sign-in failed. Check your credentials or try again later.";
    throw error;
  }
}

export async function logout() {
  await signOut({ redirectTo: "/admin/login" });
}
