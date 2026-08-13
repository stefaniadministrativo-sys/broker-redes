"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { NAV_GROUPS } from "@/lib/nav"
import type { Permission } from "@/lib/domain/types"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { logoutAction } from "@/app/actions/auth"
import {
  Boxes,
  LayoutDashboard,
  PackageOpen,
  Truck,
  ReceiptText,
  FileText,
  HandCoins,
  Building2,
  Store,
  Package,
  ScrollText,
  BarChart3,
  ShieldCheck,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  type LucideIcon,
} from "lucide-react"

const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard,
  PackageOpen,
  Truck,
  ReceiptText,
  Boxes,
  FileText,
  HandCoins,
  Building2,
  Store,
  Package,
  ScrollText,
  BarChart3,
  ShieldCheck,
  Users,
  Settings,
}

interface Props {
  permissions: Permission[]
  user: { name: string; role: string }
}

export function AppSidebar({ permissions, user }: Props) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const permSet = new Set(permissions)

  const content = (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-2 px-4 py-4">
        <div className="flex size-9 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
          <Boxes className="size-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">Broker Control</p>
          <p className="truncate text-xs text-sidebar-foreground/60">
            Gestão de Pedido Mãe
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-2">
        {NAV_GROUPS.map((group) => {
          const items = group.items.filter((i) => permSet.has(i.permission))
          if (items.length === 0) return null
          return (
            <div key={group.label}>
              <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/40">
                {group.label}
              </p>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const Icon = ICONS[item.icon] ?? LayoutDashboard
                  const active =
                    pathname === item.href ||
                    pathname.startsWith(item.href + "/")
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className={cn(
                          "flex items-center gap-3 rounded-md px-2 py-2 text-sm transition-colors",
                          active
                            ? "bg-sidebar-primary text-sidebar-primary-foreground"
                            : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                        )}
                      >
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })}
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <div className="mb-2 px-1">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-sidebar-foreground/60">
            {user.role}
          </p>
        </div>
        <form action={logoutAction}>
          <Button
            type="submit"
            variant="ghost"
            className="w-full justify-start gap-2 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Sair
          </Button>
        </form>
      </div>
    </div>
  )

  return (
    <>
      {/* Topbar mobile */}
      <div className="flex items-center gap-2 border-b bg-sidebar px-4 py-3 text-sidebar-foreground md:hidden">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setOpen(true)}
          className="text-sidebar-foreground hover:bg-sidebar-accent"
          aria-label="Abrir menu"
        >
          <Menu className="size-5" />
        </Button>
        <span className="text-sm font-semibold">Broker Control</span>
      </div>

      {/* Sidebar desktop */}
      <aside className="hidden w-64 shrink-0 border-r border-sidebar-border md:block">
        {content}
      </aside>

      {/* Drawer mobile */}
      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute left-0 top-0 h-full w-64">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setOpen(false)}
              className="absolute right-2 top-2 z-10 text-sidebar-foreground hover:bg-sidebar-accent"
              aria-label="Fechar menu"
            >
              <X className="size-5" />
            </Button>
            {content}
          </div>
        </div>
      )}
    </>
  )
}
