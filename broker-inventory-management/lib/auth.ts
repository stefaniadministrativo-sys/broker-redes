import { cookies } from "next/headers"
import { getDB } from "./domain/store"
import { verifyPassword, newToken } from "./domain/hash"
import type { Permission, User } from "./domain/types"
import { hasPermission } from "./domain/rbac"

const COOKIE_NAME = "erp_session"

export interface SessionUser {
  id: string
  name: string
  email: string
  role: User["role"]
  brokerId: string | null
}

function toSessionUser(user: User): SessionUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    brokerId: user.brokerId,
  }
}

export async function login(
  email: string,
  password: string,
): Promise<{ ok: boolean; error?: string }> {
  const db = getDB()
  const user = db.users.find(
    (u) => u.email.toLowerCase() === email.toLowerCase(),
  )
  if (!user || !user.active) {
    return { ok: false, error: "Usuário ou senha inválidos." }
  }
  if (!verifyPassword(password, user.passwordHash)) {
    return { ok: false, error: "Usuário ou senha inválidos." }
  }
  const token = newToken()
  db.sessions[token] = { userId: user.id, createdAt: new Date().toISOString() }
  const store = await cookies()
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  })
  return { ok: true }
}

export async function logout(): Promise<void> {
  const store = await cookies()
  const token = store.get(COOKIE_NAME)?.value
  if (token) {
    const db = getDB()
    delete db.sessions[token]
    store.delete(COOKIE_NAME)
  }
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies()
  const token = store.get(COOKIE_NAME)?.value
  if (!token) return null
  const db = getDB()
  const session = db.sessions[token]
  if (!session) return null
  const user = db.users.find((u) => u.id === session.userId)
  if (!user || !user.active) return null
  return toSessionUser(user)
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) throw new Error("UNAUTHORIZED")
  return user
}

export function can(user: SessionUser | null, permission: Permission): boolean {
  if (!user) return false
  return hasPermission(user.role, permission)
}

// Escopo por broker: usuário BROKER só enxerga o próprio brokerId
export function scopedBrokerId(user: SessionUser): string | undefined {
  return user.role === "BROKER" ? (user.brokerId ?? "__none__") : undefined
}
