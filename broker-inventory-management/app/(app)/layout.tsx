import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/auth"
import { ROLE_PERMISSIONS, ROLE_LABELS } from "@/lib/domain/rbac"
import { AppSidebar } from "@/components/app-sidebar"

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const permissions = ROLE_PERMISSIONS[user.role] ?? []

  return (
    <div className="flex min-h-screen w-full flex-col md:flex-row">
      <AppSidebar
        permissions={permissions}
        user={{ name: user.name, role: ROLE_LABELS[user.role] }}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="flex-1 bg-background p-4 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
