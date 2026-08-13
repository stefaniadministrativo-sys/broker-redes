import { getDB } from "./store"
import { motherOrderBalance } from "./calculations"
import { brokerName } from "./selectors"

export type AlertLevel = "danger" | "warning" | "info"

export interface Alert {
  level: AlertLevel
  title: string
  detail: string
}

const LOW_STOCK_PERCENT = 15 // % restante considerado baixo
const NO_MOVEMENT_DAYS = 30
const DUE_SOON_DAYS = 5

export function buildAlerts(scopeBrokerId?: string): Alert[] {
  const db = getDB()
  const alerts: Alert[] = []
  const today = new Date()
  const todayStr = today.toISOString().slice(0, 10)

  const orders = db.motherOrders.filter(
    (o) =>
      (!scopeBrokerId || o.brokerId === scopeBrokerId) &&
      o.status !== "CANCELADO" &&
      o.status !== "ENCERRADO",
  )

  for (const o of orders) {
    const b = motherOrderBalance(o)
    const remainingPct =
      o.initialQuantity > 0
        ? (b.balanceQuantity / o.initialQuantity) * 100
        : 0

    if (b.balanceQuantity <= 0) {
      alerts.push({
        level: "warning",
        title: `${o.code} sem saldo`,
        detail: `${brokerName(o.brokerId)} — saldo esgotado, avaliar encerramento.`,
      })
    } else if (remainingPct <= LOW_STOCK_PERCENT) {
      alerts.push({
        level: "warning",
        title: `${o.code} próximo de acabar`,
        detail: `${brokerName(o.brokerId)} — restam ${b.balanceQuantity.toLocaleString("pt-BR")} un (${remainingPct.toFixed(0)}%).`,
      })
    }

    // Sem movimentação
    const movements = db.inventoryMovements.filter(
      (m) => m.motherOrderId === o.id && m.type !== "REMESSA",
    )
    const lastDate = movements.reduce(
      (acc, m) => (m.date > acc ? m.date : acc),
      o.issueDate,
    )
    const daysSince =
      (today.getTime() - new Date(lastDate).getTime()) / (1000 * 60 * 60 * 24)
    if (daysSince > NO_MOVEMENT_DAYS) {
      alerts.push({
        level: "info",
        title: `${o.code} sem movimentação`,
        detail: `${brokerName(o.brokerId)} — sem vendas há ${Math.floor(daysSince)} dias.`,
      })
    }
  }

  // Boletos
  const receivables = db.receivables.filter(
    (r) => !scopeBrokerId || r.brokerId === scopeBrokerId,
  )
  for (const r of receivables) {
    if (r.status === "CANCELADO" || r.status === "PAGO") continue
    const remaining = r.amount - r.paidAmount
    if (remaining <= 0) continue
    const due = new Date(r.dueDate)
    const daysToDue =
      (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    if (r.dueDate < todayStr) {
      alerts.push({
        level: "danger",
        title: "Boleto vencido",
        detail: `${brokerName(r.brokerId)} — parcela vencida em ${new Date(r.dueDate).toLocaleDateString("pt-BR", { timeZone: "UTC" })}.`,
      })
    } else if (daysToDue <= DUE_SOON_DAYS) {
      alerts.push({
        level: "warning",
        title: "Boleto a vencer",
        detail: `${brokerName(r.brokerId)} — vence em ${Math.ceil(daysToDue)} dia(s).`,
      })
    }
  }

  return alerts
}
