import { requireUser, scopedBrokerId } from "@/lib/auth"
import { dashboardMetrics } from "@/lib/domain/calculations"
import {
  salesByBroker,
  salesByMonth,
  stockByBroker,
} from "@/lib/domain/selectors"
import { formatBRL, formatNumber } from "@/lib/domain/money"
import { PageHeader } from "@/components/page-header"
import { MetricCard } from "@/components/metric-card"
import { DashboardCharts } from "@/components/dashboard-charts"
import { AlertsPanel } from "@/components/alerts-panel"
import {
  Building2,
  PackageOpen,
  Truck,
  TrendingUp,
  Boxes,
  ReceiptText,
  FileText,
  AlertTriangle,
  HandCoins,
  CheckCircle2,
  Banknote,
  Clock,
} from "lucide-react"

export default async function DashboardPage() {
  const user = await requireUser()
  const scope = scopedBrokerId(user)
  const m = dashboardMetrics(scope)

  return (
    <div>
      <PageHeader
        title="Dashboard executivo"
        description="Visão consolidada de estoque em brokers, vendas, financeiro e comissões."
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <MetricCard label="Brokers ativos" value={formatNumber(m.activeBrokers)} icon={Building2} />
        <MetricCard label="Pedidos Mãe em aberto" value={formatNumber(m.openMotherOrders)} icon={PackageOpen} tone="info" />
        <MetricCard label="Total enviado aos brokers" value={formatBRL(m.totalShippedValue)} icon={Truck} />
        <MetricCard label="Total vendido (valor-fábrica)" value={formatBRL(m.totalSoldValue)} icon={TrendingUp} tone="success" />
        <MetricCard label="Estoque nos brokers (valor)" value={formatBRL(m.totalStockValue)} hint={`${formatNumber(m.totalStockQuantity)} unidades`} icon={Boxes} />
        <MetricCard label="Vendas realizadas" value={formatNumber(m.totalSalesCount)} icon={ReceiptText} />
        <MetricCard label="Boletos em aberto" value={formatNumber(m.openReceivables)} icon={FileText} tone="info" />
        <MetricCard label="Boletos vencidos" value={formatNumber(m.overdueReceivables)} icon={AlertTriangle} tone="danger" />
        <MetricCard label="Comissões pendentes" value={formatBRL(m.pendingCommissions)} icon={Clock} tone="warning" />
        <MetricCard label="Comissões liberadas" value={formatBRL(m.releasedCommissions)} icon={HandCoins} tone="success" />
        <MetricCard label="Total recebido" value={formatBRL(m.totalReceived)} icon={CheckCircle2} tone="success" />
        <MetricCard label="Total a receber" value={formatBRL(m.totalToReceive)} icon={Banknote} tone="warning" />
      </div>

      <div className="mt-6">
        <AlertsPanel scopeBrokerId={scope} />
      </div>

      <div className="mt-6">
        <DashboardCharts
          salesByMonth={salesByMonth(scope)}
          salesByBroker={salesByBroker(scope)}
          stockByBroker={stockByBroker(scope)}
          receivedVsPending={{ received: m.totalReceived, pending: m.totalToReceive }}
        />
      </div>
    </div>
  )
}
