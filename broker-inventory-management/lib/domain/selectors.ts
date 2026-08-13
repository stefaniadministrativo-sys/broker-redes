import { getDB } from "./store"
import { motherOrderBalance } from "./calculations"
import type {
  Broker,
  Customer,
  MotherOrder,
  Product,
  SalesInvoice,
} from "./types"

// Helpers de leitura com escopo por broker (segurança: broker só vê o próprio)

export function brokersFor(scopeBrokerId?: string): Broker[] {
  const db = getDB()
  return db.brokers.filter((b) => !scopeBrokerId || b.id === scopeBrokerId)
}

export function brokerById(id: string): Broker | undefined {
  return getDB().brokers.find((b) => b.id === id)
}

export function customerById(id: string): Customer | undefined {
  return getDB().customers.find((c) => c.id === id)
}

export function productById(id: string): Product | undefined {
  return getDB().products.find((p) => p.id === id)
}

export function motherOrderById(id: string): MotherOrder | undefined {
  return getDB().motherOrders.find((o) => o.id === id)
}

export function motherOrdersFor(scopeBrokerId?: string): MotherOrder[] {
  const db = getDB()
  return db.motherOrders.filter(
    (o) => !scopeBrokerId || o.brokerId === scopeBrokerId,
  )
}

export function salesFor(scopeBrokerId?: string): SalesInvoice[] {
  const db = getDB()
  return db.salesInvoices.filter(
    (s) => !scopeBrokerId || s.brokerId === scopeBrokerId,
  )
}

// Nome de exibição
export function brokerName(id: string): string {
  return brokerById(id)?.tradeName ?? "-"
}
export function customerName(id: string): string {
  return customerById(id)?.tradeName ?? "-"
}
export function productName(id: string): string {
  return productById(id)?.description ?? "-"
}
export function motherOrderCode(id: string): string {
  return motherOrderById(id)?.code ?? "-"
}

// Vendas por mês (valor-fábrica) para o gráfico de linha
export function salesByMonth(scopeBrokerId?: string): {
  month: string
  factory: number
  sale: number
}[] {
  const sales = salesFor(scopeBrokerId).filter((s) => s.status !== "CANCELADA")
  const map = new Map<string, { factory: number; sale: number }>()
  for (const s of sales) {
    const key = s.issueDate.slice(0, 7)
    const cur = map.get(key) ?? { factory: 0, sale: 0 }
    cur.factory += s.factoryValue
    cur.sale += s.saleTotalValue
    map.set(key, cur)
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, v]) => ({ month, ...v }))
}

// Vendas por broker
export function salesByBroker(scopeBrokerId?: string): {
  broker: string
  value: number
}[] {
  const sales = salesFor(scopeBrokerId).filter((s) => s.status !== "CANCELADA")
  const map = new Map<string, number>()
  for (const s of sales) {
    map.set(s.brokerId, (map.get(s.brokerId) ?? 0) + s.factoryValue)
  }
  return [...map.entries()].map(([id, value]) => ({
    broker: brokerName(id),
    value,
  }))
}

// Estoque por broker (quantidade)
export function stockByBroker(scopeBrokerId?: string): {
  broker: string
  quantity: number
}[] {
  const db = getDB()
  const brokers = brokersFor(scopeBrokerId)
  return brokers.map((b) => {
    const orders = db.motherOrders.filter(
      (o) => o.brokerId === b.id && o.status !== "CANCELADO",
    )
    const quantity = orders.reduce(
      (a, o) => a + motherOrderBalance(o).balanceQuantity,
      0,
    )
    return { broker: b.tradeName, quantity }
  })
}
