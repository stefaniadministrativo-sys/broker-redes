import { getDB } from "./store"
import { round2 } from "./money"
import type { MotherOrder } from "./types"

// ============================================================
// Derivações a partir do ledger (fonte da verdade = movimentos e lançamentos)
// ============================================================

export interface MotherOrderBalance {
  soldQuantity: number
  returnedQuantity: number
  adjustedQuantity: number // perdas/ajustes negativos
  balanceQuantity: number
  consumedValue: number // valor-fábrica consumido
  balanceValue: number
  consumedPercent: number
}

export function motherOrderBalance(order: MotherOrder): MotherOrderBalance {
  const db = getDB()
  const movements = db.inventoryMovements.filter(
    (m) => m.motherOrderId === order.id,
  )

  let soldQuantity = 0
  let returnedQuantity = 0
  let adjustedQuantity = 0

  for (const m of movements) {
    if (m.type === "VENDA") soldQuantity += m.quantityOut
    else if (m.type === "DEVOLUCAO") returnedQuantity += m.quantityIn
    else if (m.type === "PERDA") adjustedQuantity += m.quantityOut
    else if (m.type === "AJUSTE") adjustedQuantity += m.quantityOut - m.quantityIn
  }

  const balanceQuantity =
    order.initialQuantity - soldQuantity + returnedQuantity - adjustedQuantity

  // valor consumido usa sempre o preço de referência da fábrica
  const netSold = soldQuantity - returnedQuantity
  const consumedValue = round2(netSold * order.referencePrice)
  const balanceValue = round2(order.initialValue - consumedValue)
  const consumedPercent =
    order.initialValue > 0
      ? round2((consumedValue / order.initialValue) * 100)
      : 0

  return {
    soldQuantity,
    returnedQuantity,
    adjustedQuantity,
    balanceQuantity,
    consumedValue,
    balanceValue,
    consumedPercent,
  }
}

// Saldo de estoque teórico por broker (todas as ordens)
export function brokerInventory(brokerId: string): {
  shipped: number
  sold: number
  returned: number
  balance: number
} {
  const db = getDB()
  const orders = db.motherOrders.filter(
    (o) => o.brokerId === brokerId && o.status !== "CANCELADO",
  )
  let shipped = 0
  let sold = 0
  let returned = 0
  let balance = 0
  for (const o of orders) {
    const b = motherOrderBalance(o)
    shipped += o.initialQuantity
    sold += b.soldQuantity
    returned += b.returnedQuantity
    balance += b.balanceQuantity
  }
  return { shipped, sold, returned, balance }
}

export interface ReceivableView {
  paid: number
  open: number
}

// Recalcula a comissão liberada para uma parcela (proporcional ao pago)
export function recomputeCommissionForReceivable(receivableId: string): void {
  const db = getDB()
  const rec = db.receivables.find((r) => r.id === receivableId)
  if (!rec) return
  const commission = db.commissions.find((c) => c.receivableId === receivableId)
  if (!commission) return
  if (commission.status === "CANCELADA") return

  const ratio = rec.amount > 0 ? rec.paidAmount / rec.amount : 0
  const released = round2(rec.commissionAmount * ratio)
  commission.releasedAmount = released
  commission.totalAmount = rec.commissionAmount

  if (commission.paidAmount >= commission.totalAmount && commission.totalAmount > 0) {
    commission.status = "PAGA"
  } else if (released > 0) {
    commission.status = "LIBERADA"
  } else {
    commission.status = "PENDENTE"
  }
}

// Atualiza o status de uma parcela conforme pagamentos e vencimento
export function recomputeReceivableStatus(receivableId: string): void {
  const db = getDB()
  const rec = db.receivables.find((r) => r.id === receivableId)
  if (!rec) return
  if (rec.status === "CANCELADO") return

  const today = new Date().toISOString().slice(0, 10)
  if (rec.paidAmount >= rec.amount && rec.amount > 0) {
    rec.status = "PAGO"
  } else if (rec.paidAmount > 0) {
    rec.status = "PARCIALMENTE_PAGO"
  } else if (rec.dueDate < today) {
    rec.status = "VENCIDO"
  } else {
    rec.status = "EM_ABERTO"
  }
}

// Atualiza o status do Pedido Mãe conforme o saldo
export function recomputeMotherOrderStatus(motherOrderId: string): void {
  const db = getDB()
  const order = db.motherOrders.find((o) => o.id === motherOrderId)
  if (!order) return
  if (order.status === "CANCELADO" || order.status === "RASCUNHO") return

  const b = motherOrderBalance(order)
  if (b.balanceQuantity <= 0) {
    order.status = "ENCERRADO"
  } else if (b.soldQuantity > 0) {
    order.status = "PARCIALMENTE_CONSUMIDO"
  } else {
    order.status = "ABERTO"
  }
}

// ============================================================
// Métricas agregadas para o dashboard
// ============================================================

export interface DashboardMetrics {
  activeBrokers: number
  openMotherOrders: number
  totalShippedValue: number
  totalSoldValue: number
  totalStockValue: number
  totalStockQuantity: number
  totalSalesCount: number
  openReceivables: number
  overdueReceivables: number
  pendingCommissions: number
  releasedCommissions: number
  totalReceived: number
  totalToReceive: number
}

export function dashboardMetrics(brokerId?: string): DashboardMetrics {
  const db = getDB()
  const orders = db.motherOrders.filter(
    (o) => (!brokerId || o.brokerId === brokerId) && o.status !== "CANCELADO",
  )
  const sales = db.salesInvoices.filter(
    (s) => (!brokerId || s.brokerId === brokerId) && s.status !== "CANCELADA",
  )
  const receivables = db.receivables.filter(
    (r) => !brokerId || r.brokerId === brokerId,
  )
  const commissions = db.commissions.filter(
    (c) => !brokerId || c.brokerId === brokerId,
  )

  let totalShippedValue = 0
  let totalStockValue = 0
  let totalStockQuantity = 0
  for (const o of orders) {
    const b = motherOrderBalance(o)
    totalShippedValue += o.initialValue
    totalStockValue += b.balanceValue
    totalStockQuantity += b.balanceQuantity
  }

  const totalSoldValue = sales.reduce((a, s) => a + s.factoryValue, 0)

  const today = new Date().toISOString().slice(0, 10)
  let openReceivables = 0
  let overdueReceivables = 0
  let totalReceived = 0
  let totalToReceive = 0
  for (const r of receivables) {
    if (r.status === "CANCELADO") continue
    totalReceived += r.paidAmount
    const remaining = round2(r.amount - r.paidAmount)
    if (remaining > 0) {
      totalToReceive += remaining
      openReceivables += 1
      if (r.dueDate < today) overdueReceivables += 1
    }
  }

  let pendingCommissions = 0
  let releasedCommissions = 0
  for (const c of commissions) {
    if (c.status === "CANCELADA") continue
    pendingCommissions += round2(c.totalAmount - c.releasedAmount)
    releasedCommissions += c.releasedAmount
  }

  const activeBrokers = db.brokers.filter(
    (b) => b.status === "ATIVO" && (!brokerId || b.id === brokerId),
  ).length

  const openMotherOrders = orders.filter(
    (o) => o.status === "ABERTO" || o.status === "PARCIALMENTE_CONSUMIDO",
  ).length

  return {
    activeBrokers,
    openMotherOrders,
    totalShippedValue: round2(totalShippedValue),
    totalSoldValue: round2(totalSoldValue),
    totalStockValue: round2(totalStockValue),
    totalStockQuantity,
    totalSalesCount: sales.length,
    openReceivables,
    overdueReceivables,
    pendingCommissions: round2(pendingCommissions),
    releasedCommissions: round2(releasedCommissions),
    totalReceived: round2(totalReceived),
    totalToReceive: round2(totalToReceive),
  }
}
