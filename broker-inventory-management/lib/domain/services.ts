import { getDB, nextId } from "./store"
import { round2, todayISO } from "./money"
import { addAudit } from "./audit"
import {
  motherOrderBalance,
  recomputeCommissionForReceivable,
  recomputeMotherOrderStatus,
  recomputeReceivableStatus,
} from "./calculations"
import type { SessionUser } from "../auth"

// ============================================================
// Serviços de domínio (mutações com auditoria e recálculos)
// ============================================================

interface Actor {
  id: string
  name: string
}

function actorFrom(user: SessionUser): Actor {
  return { id: user.id, name: user.name }
}

// ---------- Venda com abatimento automático ----------
export interface CreateSaleInput {
  number: string
  series: string
  accessKey: string
  brokerId: string
  motherOrderId: string
  customerId: string
  productId: string
  quantity: number
  saleUnitValue: number
  issueDate: string
  installments: { amount: number; dueDate: string }[]
  overrideAuthorized?: boolean
}

export function createSale(
  user: SessionUser,
  input: CreateSaleInput,
): { ok: boolean; error?: string; saleId?: string; warning?: string } {
  const db = getDB()
  const actor = actorFrom(user)

  const order = db.motherOrders.find((o) => o.id === input.motherOrderId)
  if (!order) return { ok: false, error: "Pedido Mãe não encontrado." }
  if (order.status === "CANCELADO" || order.status === "ENCERRADO") {
    return { ok: false, error: "Pedido Mãe não está disponível para vendas." }
  }
  if (order.brokerId !== input.brokerId) {
    return { ok: false, error: "Pedido Mãe não pertence ao broker informado." }
  }

  const broker = db.brokers.find((b) => b.id === input.brokerId)
  if (!broker) return { ok: false, error: "Broker não encontrado." }

  if (input.quantity <= 0) {
    return { ok: false, error: "Quantidade deve ser maior que zero." }
  }

  const balance = motherOrderBalance(order)
  let warning: string | undefined
  if (input.quantity > balance.balanceQuantity) {
    if (!input.overrideAuthorized) {
      return {
        ok: false,
        error: `Venda (${input.quantity}) excede o saldo disponível (${balance.balanceQuantity}). É necessário autorizar para prosseguir.`,
      }
    }
    warning = `Venda registrada ACIMA do saldo disponível (saldo era ${balance.balanceQuantity}). Autorização registrada.`
  }

  const factoryUnitValue = order.referencePrice
  const factoryValue = round2(input.quantity * factoryUnitValue)
  const saleTotalValue = round2(input.quantity * input.saleUnitValue)
  const commissionValue = round2((factoryValue * broker.commissionPercent) / 100)

  const saleId = nextId("sale", db.salesInvoices)
  db.salesInvoices.push({
    id: saleId,
    number: input.number,
    series: input.series,
    accessKey: input.accessKey,
    brokerId: input.brokerId,
    motherOrderId: input.motherOrderId,
    customerId: input.customerId,
    productId: input.productId,
    quantity: input.quantity,
    saleUnitValue: input.saleUnitValue,
    saleTotalValue,
    factoryUnitValue,
    factoryValue,
    commissionValue,
    issueDate: input.issueDate,
    status: "PROCESSADA",
    overrideAuthorized: !!input.overrideAuthorized,
    createdAt: new Date().toISOString(),
  })

  // Movimento de estoque (saída)
  db.inventoryMovements.push({
    id: nextId("mov", db.inventoryMovements),
    brokerId: input.brokerId,
    motherOrderId: input.motherOrderId,
    type: "VENDA",
    documentRef: `NF ${input.number}`,
    quantityIn: 0,
    quantityOut: input.quantity,
    date: input.issueDate,
    notes: "Saída por venda",
    createdAt: new Date().toISOString(),
  })

  // Parcelas (contas a receber) + comissão por parcela
  const installments =
    input.installments.length > 0
      ? input.installments
      : [{ amount: saleTotalValue, dueDate: input.issueDate }]

  const totalInstallments = installments.length
  installments.forEach((inst, idx) => {
    const ratio = saleTotalValue > 0 ? inst.amount / saleTotalValue : 0
    const factoryAmount = round2(factoryValue * ratio)
    const commissionAmount = round2(commissionValue * ratio)
    const recId = nextId("rec", db.receivables)
    db.receivables.push({
      id: recId,
      salesInvoiceId: saleId,
      brokerId: input.brokerId,
      installmentNumber: idx + 1,
      totalInstallments,
      amount: round2(inst.amount),
      factoryAmount,
      commissionAmount,
      paidAmount: 0,
      dueDate: inst.dueDate,
      status: "EM_ABERTO",
      createdAt: new Date().toISOString(),
    })
    db.commissions.push({
      id: nextId("com", db.commissions),
      receivableId: recId,
      salesInvoiceId: saleId,
      brokerId: input.brokerId,
      totalAmount: commissionAmount,
      releasedAmount: 0,
      paidAmount: 0,
      status: "PENDENTE",
      createdAt: new Date().toISOString(),
    })
    recomputeReceivableStatus(recId)
  })

  recomputeMotherOrderStatus(order.id)

  addAudit({
    userId: actor.id,
    userName: actor.name,
    action: "CREATE",
    entity: "sales_invoice",
    entityId: saleId,
    newValue: {
      number: input.number,
      quantity: input.quantity,
      saleTotalValue,
      factoryValue,
      commissionValue,
    },
  })

  return { ok: true, saleId, warning }
}

// ---------- Registrar pagamento de parcela ----------
export function registerPayment(
  user: SessionUser,
  receivableId: string,
  amount: number,
  date: string,
  method: string,
): { ok: boolean; error?: string } {
  const db = getDB()
  const rec = db.receivables.find((r) => r.id === receivableId)
  if (!rec) return { ok: false, error: "Parcela não encontrada." }
  if (rec.status === "CANCELADO") {
    return { ok: false, error: "Parcela cancelada." }
  }
  if (amount <= 0) return { ok: false, error: "Valor inválido." }
  const remaining = round2(rec.amount - rec.paidAmount)
  if (amount > remaining + 0.001) {
    return {
      ok: false,
      error: `Valor excede o saldo em aberto da parcela (${remaining}).`,
    }
  }

  const previous = { paidAmount: rec.paidAmount, status: rec.status }

  db.payments.push({
    id: nextId("pay", db.payments),
    receivableId,
    amount: round2(amount),
    date,
    method,
    createdAt: new Date().toISOString(),
  })
  rec.paidAmount = round2(rec.paidAmount + amount)

  recomputeReceivableStatus(receivableId)
  recomputeCommissionForReceivable(receivableId)

  addAudit({
    userId: user.id,
    userName: user.name,
    action: "PAYMENT",
    entity: "receivable",
    entityId: receivableId,
    previousValue: previous,
    newValue: { paidAmount: rec.paidAmount, status: rec.status },
  })

  return { ok: true }
}

// ---------- Pagar comissão liberada ao broker ----------
export function payCommission(
  user: SessionUser,
  commissionId: string,
): { ok: boolean; error?: string } {
  const db = getDB()
  const commission = db.commissions.find((c) => c.id === commissionId)
  if (!commission) return { ok: false, error: "Comissão não encontrada." }
  if (commission.releasedAmount <= 0) {
    return { ok: false, error: "Comissão ainda não liberada." }
  }
  if (commission.paidAmount >= commission.releasedAmount) {
    return { ok: false, error: "Comissão já paga." }
  }
  const previous = { paidAmount: commission.paidAmount, status: commission.status }
  commission.paidAmount = commission.releasedAmount
  if (
    commission.paidAmount >= commission.totalAmount &&
    commission.totalAmount > 0
  ) {
    commission.status = "PAGA"
  }
  addAudit({
    userId: user.id,
    userName: user.name,
    action: "COMMISSION_PAYMENT",
    entity: "commission",
    entityId: commissionId,
    previousValue: previous,
    newValue: { paidAmount: commission.paidAmount, status: commission.status },
  })
  return { ok: true }
}

// ---------- Criar Pedido Mãe + Remessa ----------
export interface CreateMotherOrderInput {
  brokerId: string
  productId: string
  quantity: number
  referencePrice: number
  shipmentNumber: string
  shipmentSeries: string
  accessKey: string
  issueDate: string
  notes: string
}

export function createMotherOrder(
  user: SessionUser,
  input: CreateMotherOrderInput,
): { ok: boolean; error?: string; motherOrderId?: string } {
  const db = getDB()
  if (input.quantity <= 0 || input.referencePrice <= 0) {
    return { ok: false, error: "Quantidade e preço de referência devem ser positivos." }
  }
  const broker = db.brokers.find((b) => b.id === input.brokerId)
  if (!broker) return { ok: false, error: "Broker não encontrado." }
  const product = db.products.find((p) => p.id === input.productId)
  if (!product) return { ok: false, error: "Produto não encontrado." }

  const totalValue = round2(input.quantity * input.referencePrice)

  const shipmentId = nextId("shipment", db.shipmentInvoices)
  db.shipmentInvoices.push({
    id: shipmentId,
    number: input.shipmentNumber,
    series: input.shipmentSeries,
    accessKey: input.accessKey,
    brokerId: input.brokerId,
    productId: input.productId,
    quantity: input.quantity,
    unitValue: input.referencePrice,
    totalValue,
    issueDate: input.issueDate,
    status: "PROCESSADA",
    createdAt: new Date().toISOString(),
  })

  const orderId = nextId("mother", db.motherOrders)
  const code = `PM-${String(db.motherOrders.length + 1).padStart(6, "0")}`
  db.motherOrders.push({
    id: orderId,
    code,
    brokerId: input.brokerId,
    shipmentInvoiceId: shipmentId,
    productId: input.productId,
    referencePrice: input.referencePrice,
    initialQuantity: input.quantity,
    initialValue: totalValue,
    status: "ABERTO",
    issueDate: input.issueDate,
    notes: input.notes,
    createdAt: new Date().toISOString(),
  })

  db.inventoryMovements.push({
    id: nextId("mov", db.inventoryMovements),
    brokerId: input.brokerId,
    motherOrderId: orderId,
    type: "REMESSA",
    documentRef: `NF ${input.shipmentNumber}`,
    quantityIn: input.quantity,
    quantityOut: 0,
    date: input.issueDate,
    notes: "Entrada por remessa",
    createdAt: new Date().toISOString(),
  })

  addAudit({
    userId: user.id,
    userName: user.name,
    action: "CREATE",
    entity: "mother_order",
    entityId: orderId,
    newValue: { code, quantity: input.quantity, totalValue },
  })

  return { ok: true, motherOrderId: orderId }
}

// ---------- Devolução (retorna estoque ao broker) ----------
export function registerReturn(
  user: SessionUser,
  input: {
    motherOrderId: string
    quantity: number
    documentRef: string
    date: string
    notes: string
  },
): { ok: boolean; error?: string } {
  const db = getDB()
  const order = db.motherOrders.find((o) => o.id === input.motherOrderId)
  if (!order) return { ok: false, error: "Pedido Mãe não encontrado." }
  if (input.quantity <= 0) return { ok: false, error: "Quantidade inválida." }

  db.inventoryMovements.push({
    id: nextId("mov", db.inventoryMovements),
    brokerId: order.brokerId,
    motherOrderId: order.id,
    type: "DEVOLUCAO",
    documentRef: input.documentRef,
    quantityIn: input.quantity,
    quantityOut: 0,
    date: input.date,
    notes: input.notes,
    createdAt: new Date().toISOString(),
  })
  recomputeMotherOrderStatus(order.id)
  addAudit({
    userId: user.id,
    userName: user.name,
    action: "RETURN",
    entity: "inventory_movement",
    entityId: order.id,
    newValue: { quantity: input.quantity, documentRef: input.documentRef },
  })
  return { ok: true }
}

// ---------- Ajuste / Perda ----------
export function registerAdjustment(
  user: SessionUser,
  input: {
    motherOrderId: string
    type: "AJUSTE" | "PERDA"
    quantity: number
    documentRef: string
    date: string
    notes: string
  },
): { ok: boolean; error?: string } {
  const db = getDB()
  const order = db.motherOrders.find((o) => o.id === input.motherOrderId)
  if (!order) return { ok: false, error: "Pedido Mãe não encontrado." }
  if (input.quantity <= 0) return { ok: false, error: "Quantidade inválida." }

  db.inventoryMovements.push({
    id: nextId("mov", db.inventoryMovements),
    brokerId: order.brokerId,
    motherOrderId: order.id,
    type: input.type,
    documentRef: input.documentRef || input.type,
    quantityIn: 0,
    quantityOut: input.quantity,
    date: input.date,
    notes: input.notes,
    createdAt: new Date().toISOString(),
  })
  recomputeMotherOrderStatus(order.id)
  addAudit({
    userId: user.id,
    userName: user.name,
    action: input.type,
    entity: "inventory_movement",
    entityId: order.id,
    newValue: { quantity: input.quantity },
  })
  return { ok: true }
}

// ---------- CRUD simples de cadastros ----------
export function upsertBroker(
  user: SessionUser,
  data: {
    id?: string
    legalName: string
    tradeName: string
    cnpj: string
    address: string
    contactName: string
    contactEmail: string
    contactPhone: string
    commissionPercent: number
    commercialTerms: string
    status: "ATIVO" | "INATIVO"
  },
): { ok: boolean; id: string } {
  const db = getDB()
  if (data.id) {
    const existing = db.brokers.find((b) => b.id === data.id)
    if (existing) {
      const prev = { ...existing }
      Object.assign(existing, data)
      addAudit({
        userId: user.id,
        userName: user.name,
        action: "UPDATE",
        entity: "broker",
        entityId: existing.id,
        previousValue: prev,
        newValue: existing,
      })
      return { ok: true, id: existing.id }
    }
  }
  const id = nextId("broker", db.brokers)
  db.brokers.push({ id, createdAt: new Date().toISOString(), ...data })
  addAudit({
    userId: user.id,
    userName: user.name,
    action: "CREATE",
    entity: "broker",
    entityId: id,
    newValue: data,
  })
  return { ok: true, id }
}

export function upsertCustomer(
  user: SessionUser,
  data: {
    id?: string
    legalName: string
    tradeName: string
    cnpj: string
    address: string
    brokerId: string
    status: "ATIVO" | "INATIVO"
  },
): { ok: boolean; id: string } {
  const db = getDB()
  if (data.id) {
    const existing = db.customers.find((c) => c.id === data.id)
    if (existing) {
      const prev = { ...existing }
      Object.assign(existing, data)
      addAudit({
        userId: user.id,
        userName: user.name,
        action: "UPDATE",
        entity: "customer",
        entityId: existing.id,
        previousValue: prev,
        newValue: existing,
      })
      return { ok: true, id: existing.id }
    }
  }
  const id = nextId("customer", db.customers)
  db.customers.push({ id, createdAt: new Date().toISOString(), ...data })
  addAudit({
    userId: user.id,
    userName: user.name,
    action: "CREATE",
    entity: "customer",
    entityId: id,
    newValue: data,
  })
  return { ok: true, id }
}

export function upsertProduct(
  user: SessionUser,
  data: {
    id?: string
    code: string
    sku: string
    description: string
    unit: string
    referencePrice: number
    ncm: string
    ean: string
    status: "ATIVO" | "INATIVO"
  },
): { ok: boolean; id: string } {
  const db = getDB()
  if (data.id) {
    const existing = db.products.find((p) => p.id === data.id)
    if (existing) {
      const prev = { ...existing }
      Object.assign(existing, data)
      addAudit({
        userId: user.id,
        userName: user.name,
        action: "UPDATE",
        entity: "product",
        entityId: existing.id,
        previousValue: prev,
        newValue: existing,
      })
      return { ok: true, id: existing.id }
    }
  }
  const id = nextId("product", db.products)
  db.products.push({ id, createdAt: new Date().toISOString(), ...data })
  addAudit({
    userId: user.id,
    userName: user.name,
    action: "CREATE",
    entity: "product",
    entityId: id,
    newValue: data,
  })
  return { ok: true, id }
}

export { todayISO }
