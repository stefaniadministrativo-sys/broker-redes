"use server"

import { redirect } from "next/navigation"
import { login, logout } from "@/lib/auth"

export async function loginAction(
  _prev: { error?: string } | undefined,
  formData: FormData,
): Promise<{ error?: string }> {
  const email = String(formData.get("email") ?? "").trim()
  const password = String(formData.get("password") ?? "")
  if (!email || !password) {
    return { error: "Informe email e senha." }
  }
  const result = await login(email, password)
  if (!result.ok) {
    return { error: result.error ?? "Falha no login." }
  }
  redirect("/dashboard")
}

export async function logoutAction(): Promise<void> {
  await logout()
  redirect("/login")
}
