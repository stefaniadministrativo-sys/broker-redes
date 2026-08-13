import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/auth"
import { LoginForm } from "@/components/login-form"
import { Boxes } from "lucide-react"

export default async function LoginPage() {
  const user = await getCurrentUser()
  if (user) redirect("/dashboard")

  return (
    <main className="flex min-h-screen items-center justify-center bg-sidebar px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="flex size-12 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <Boxes className="size-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-semibold text-sidebar-foreground">
            Broker Control
          </h1>
          <p className="mt-1 text-sm text-sidebar-foreground/70">
            Gestão de Pedido Mãe, estoque em broker e comissões
          </p>
        </div>
        <LoginForm />
      </div>
    </main>
  )
}
