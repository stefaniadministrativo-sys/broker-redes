"use client"

import { useActionState } from "react"
import { useFormStatus } from "react-dom"
import { loginAction } from "@/app/actions/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { AlertCircle } from "lucide-react"

const DEMO_ACCOUNTS = [
  { role: "Administrador", email: "admin@fabrica.com", password: "admin123" },
  { role: "Fiscal", email: "fiscal@fabrica.com", password: "fiscal123" },
  { role: "Financeiro", email: "financeiro@fabrica.com", password: "financeiro123" },
  { role: "Gestor", email: "gestor@fabrica.com", password: "gestor123" },
  { role: "Broker", email: "broker@abc.com", password: "broker123" },
]

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? "Entrando..." : "Entrar"}
    </Button>
  )
}

export function LoginForm() {
  const [state, formAction] = useActionState(loginAction, undefined)

  return (
    <Card className="border-sidebar-border/40 shadow-lg">
      <CardHeader>
        <CardTitle className="text-base">Acessar o sistema</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="voce@empresa.com"
              defaultValue="admin@fabrica.com"
              required
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Senha</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              defaultValue="admin123"
              required
            />
          </div>
          {state?.error && (
            <p className="flex items-center gap-2 text-sm text-destructive">
              <AlertCircle className="size-4" aria-hidden="true" />
              {state.error}
            </p>
          )}
          <SubmitButton />
        </form>

        <div className="mt-6 border-t pt-4">
          <p className="mb-2 text-xs font-medium text-muted-foreground">
            Contas de demonstração
          </p>
          <ul className="flex flex-col gap-1">
            {DEMO_ACCOUNTS.map((a) => (
              <li
                key={a.email}
                className="flex items-center justify-between gap-2 text-xs text-muted-foreground"
              >
                <span className="font-medium text-foreground">{a.role}</span>
                <span className="font-mono">
                  {a.email} · {a.password}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}
