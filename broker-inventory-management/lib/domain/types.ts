// ============================================================
// Tipos de domínio do sistema de controle de Brokers / Pedido Mãe
// ============================================================

export type RoleName = "ADMIN" | "FISCAL" | "FINANCEIRO" | "GESTOR" | "BROKER"

export type Permission =
  | "dashboard.view"
  | "mother_orders.view"
  | "mother_orders.manage"
  | "shipments.view"
  | "shipments.manage"
  | "sales.view"
  | "sales.manage"
  | "brokers.view"
  | "brokers.manage"
  | "customers.view"
  | "customers.manage"
  | "products.view"
  | "products.manage"
  | "inventory.view"
  | "finance.view"
  | "finance.manage"
  | "commissions.view"
  | "commissions.manage"
  | "reports.view"
  | "audit.view"
  | "users.manage"
  | "settings.manage"

export interface User {
  id: string
  name: string
  email: string
  passwordHash: string
  role: RoleName
  brokerId: string | null // preenchido quando role === "BROKER"
  active: boolean
  createdAt: string
}

export interface Company {
  id: string
  legalName: string
  tradeName: string
  cnpj: string
  address: string
  taxInfo: string
}

export type EntityStatus = "ATIVO" | "INATIVO"

export interface Broker {
  id: string
  legalName: string
  tradeName: string
  cnpj: string
  address: string
  contactName: string
  contactEmail: string
  contactPhone: string
  commissionPercent: number // percentual aplicado sobre o valor-fábrica
  commercialTerms: string
  status: EntityStatus
  createdAt: string
}

export interface Customer {
  id: string
  legalName: string
  tradeName: string
  cnpj: string
  address: string
  brokerId: string
  status: EntityStatus
  createdAt: string
}

export interface Product {
  id: string
  code: string
  sku: string
  description: string
  unit: string
  referencePrice: number
  ncm: string
  ean: string
  status: EntityStatus
  createdAt: string
}

export type MotherOrderStatus =
  | "RASCUNHO"
  | "ABERTO"
  | "PARCIALMENTE_CONSUMIDO"
  | "ENCERRADO"
  | "CANCELADO"

export interface MotherOrder {
  id: string
  code: string // PM-000001
  brokerId: string
  shipmentInvoiceId: string
  productId: string
  referencePrice: number // preço de referência congelado na remessa
  initialQuantity: number
  initialValue: number
  status: MotherOrderStatus
  issueDate: string
  notes: string
  createdAt: string
}

export type ShipmentStatus = "REGISTRADA" | "PROCESSADA" | "CANCELADA"

export interface ShipmentInvoice {
  id: string
  number: string
  series: string
  accessKey: string
  brokerId: string
  productId: string
  quantity: number
  unitValue: number
  totalValue: number
  issueDate: string
  status: ShipmentStatus
  createdAt: string
}

export type SalesInvoiceStatus =
  | "REGISTRADA"
  | "PROCESSADA"
  | "CANCELADA"
  | "DEVOLVIDA"

export interface SalesInvoice {
  id: string
  number: string
  series: string
  accessKey: string
  brokerId: string
  motherOrderId: string
  customerId: string
  productId: string
  quantity: number
  saleUnitValue: number // preço de venda ao cliente
  saleTotalValue: number
  factoryUnitValue: number // preço de referência da fábrica
  factoryValue: number // valor devido à fábrica (referência x qtd)
  commissionValue: number // percentual do broker x valor-fábrica
  issueDate: string
  status: SalesInvoiceStatus
  overrideAuthorized: boolean // venda autorizada acima do saldo
  createdAt: string
}

export type InventoryMovementType =
  | "REMESSA"
  | "VENDA"
  | "DEVOLUCAO"
  | "AJUSTE"
  | "PERDA"

export interface InventoryMovement {
  id: string
  brokerId: string
  motherOrderId: string
  type: InventoryMovementType
  documentRef: string // ex: "NF 501"
  quantityIn: number
  quantityOut: number
  date: string
  notes: string
  createdAt: string
}

export type ReceivableStatus =
  | "EM_ABERTO"
  | "PAGO"
  | "VENCIDO"
  | "CANCELADO"
  | "PARCIALMENTE_PAGO"

// Boleto / parcela de conta a receber (uma NF de venda pode ter várias)
export interface Receivable {
  id: string
  salesInvoiceId: string
  brokerId: string
  installmentNumber: number
  totalInstallments: number
  amount: number // valor total da parcela (proporcional ao valor da venda)
  factoryAmount: number // parte da fábrica (proporcional)
  commissionAmount: number // parte de comissão (proporcional)
  paidAmount: number
  dueDate: string
  status: ReceivableStatus
  createdAt: string
}

export interface Payment {
  id: string
  receivableId: string
  amount: number
  date: string
  method: string
  createdAt: string
}

export type CommissionStatus = "PENDENTE" | "LIBERADA" | "PAGA" | "CANCELADA"

// Comissão vinculada a uma parcela (rastreável por boleto)
export interface Commission {
  id: string
  receivableId: string
  salesInvoiceId: string
  brokerId: string
  totalAmount: number // comissão total desta parcela
  releasedAmount: number // liberada proporcionalmente ao pago
  paidAmount: number // efetivamente paga ao broker
  status: CommissionStatus
  createdAt: string
}

export interface AuditLog {
  id: string
  userId: string
  userName: string
  action: string
  entity: string
  entityId: string
  previousValue: string | null
  newValue: string | null
  createdAt: string
}

export interface Database {
  users: User[]
  company: Company
  brokers: Broker[]
  customers: Customer[]
  products: Product[]
  motherOrders: MotherOrder[]
  shipmentInvoices: ShipmentInvoice[]
  salesInvoices: SalesInvoice[]
  inventoryMovements: InventoryMovement[]
  receivables: Receivable[]
  payments: Payment[]
  commissions: Commission[]
  auditLogs: AuditLog[]
  sessions: Record<string, { userId: string; createdAt: string }>
}
