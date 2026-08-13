import type { Permission } from "./domain/types"

export interface NavItem {
  label: string
  href: string
  icon: string // nome do ícone lucide
  permission: Permission
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Visão geral",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: "LayoutDashboard", permission: "dashboard.view" },
    ],
  },
  {
    label: "Operação",
    items: [
      { label: "Pedidos Mãe", href: "/pedidos-mae", icon: "PackageOpen", permission: "mother_orders.view" },
      { label: "Remessas", href: "/remessas", icon: "Truck", permission: "shipments.view" },
      { label: "Vendas", href: "/vendas", icon: "ReceiptText", permission: "sales.view" },
      { label: "Estoque", href: "/estoque", icon: "Boxes", permission: "inventory.view" },
    ],
  },
  {
    label: "Financeiro",
    items: [
      { label: "Boletos", href: "/boletos", icon: "FileText", permission: "finance.view" },
      { label: "Comissões", href: "/comissoes", icon: "HandCoins", permission: "commissions.view" },
    ],
  },
  {
    label: "Cadastros",
    items: [
      { label: "Brokers", href: "/brokers", icon: "Building2", permission: "brokers.view" },
      { label: "Clientes / Redes", href: "/clientes", icon: "Store", permission: "customers.view" },
      { label: "Produtos", href: "/produtos", icon: "Package", permission: "products.view" },
    ],
  },
  {
    label: "Análise",
    items: [
      { label: "Extrato do Broker", href: "/extrato", icon: "ScrollText", permission: "finance.view" },
      { label: "Relatórios", href: "/relatorios", icon: "BarChart3", permission: "reports.view" },
      { label: "Auditoria", href: "/auditoria", icon: "ShieldCheck", permission: "audit.view" },
    ],
  },
  {
    label: "Administração",
    items: [
      { label: "Usuários", href: "/usuarios", icon: "Users", permission: "users.manage" },
      { label: "Configurações", href: "/configuracoes", icon: "Settings", permission: "settings.manage" },
    ],
  },
]
