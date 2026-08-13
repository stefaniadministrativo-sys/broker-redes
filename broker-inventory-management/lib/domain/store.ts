import type { Database } from "./types"
import { hashPassword } from "./hash"
import { round2 } from "./money"

// ============================================================
// Store em memória (singleton via globalThis para sobreviver ao HMR).
// A troca por PostgreSQL/Neon depois substitui apenas esta camada.
// ============================================================

declare global {
  // eslint-disable-next-line no-var
  var __ERP_DB__: Database | undefined
}

function id(prefix: string, n: number): string {
  return `${prefix}_${String(n).padStart(4, "0")}`
}

function seed(): Database {
  const now = new Date().toISOString()

  const company = {
    id: "company_0001",
    legalName: "Indústria Modelo Fabricação S.A.",
    tradeName: "Fábrica Modelo",
    cnpj: "12.345.678/0001-90",
    address: "Av. Industrial, 1000 - São Paulo/SP",
    taxInfo: "Regime: a validar pelo setor fiscal/contábil",
  }

  // ---------- Usuários ----------
  const users = [
    {
      id: "user_0001",
      name: "Administrador",
      email: "admin@fabrica.com",
      passwordHash: hashPassword("admin123"),
      role: "ADMIN" as const,
      brokerId: null,
      active: true,
      createdAt: now,
    },
    {
      id: "user_0002",
      name: "Ana Fiscal",
      email: "fiscal@fabrica.com",
      passwordHash: hashPassword("fiscal123"),
      role: "FISCAL" as const,
      brokerId: null,
      active: true,
      createdAt: now,
    },
    {
      id: "user_0003",
      name: "Felipe Financeiro",
      email: "financeiro@fabrica.com",
      passwordHash: hashPassword("financeiro123"),
      role: "FINANCEIRO" as const,
      brokerId: null,
      active: true,
      createdAt: now,
    },
    {
      id: "user_0004",
      name: "Gabriela Gestora",
      email: "gestor@fabrica.com",
      passwordHash: hashPassword("gestor123"),
      role: "GESTOR" as const,
      brokerId: null,
      active: true,
      createdAt: now,
    },
    {
      id: "user_0005",
      name: "Broker ABC",
      email: "broker@abc.com",
      passwordHash: hashPassword("broker123"),
      role: "BROKER" as const,
      brokerId: "broker_0001",
      active: true,
      createdAt: now,
    },
  ]

  // ---------- Brokers ----------
  const brokers = [
    {
      id: "broker_0001",
      legalName: "Broker ABC Ltda.",
      tradeName: "Broker ABC",
      cnpj: "98.765.432/0001-10",
      address: "Rua dos Distribuidores, 500 - Campinas/SP",
      contactName: "Carlos Souza",
      contactEmail: "contato@abc.com",
      contactPhone: "(19) 99999-0001",
      commissionPercent: 15,
      commercialTerms: "Comissão de 15% sobre o valor-fábrica. Repasse mediante pagamento do cliente.",
      status: "ATIVO" as const,
      createdAt: now,
    },
    {
      id: "broker_0002",
      legalName: "Distribuidora Sul Ltda.",
      tradeName: "Broker Sul",
      cnpj: "11.222.333/0001-44",
      address: "Av. Beira Rio, 200 - Porto Alegre/RS",
      contactName: "Mariana Lima",
      contactEmail: "contato@sul.com",
      contactPhone: "(51) 98888-0002",
      commissionPercent: 12,
      commercialTerms: "Comissão de 12% sobre o valor-fábrica.",
      status: "ATIVO" as const,
      createdAt: now,
    },
  ]

  // ---------- Clientes / Redes ----------
  const customers = [
    {
      id: "customer_0001",
      legalName: "Rede A Supermercados S.A.",
      tradeName: "Rede A",
      cnpj: "22.333.444/0001-55",
      address: "Av. Central, 10 - São Paulo/SP",
      brokerId: "broker_0001",
      status: "ATIVO" as const,
      createdAt: now,
    },
    {
      id: "customer_0002",
      legalName: "Rede B Atacado Ltda.",
      tradeName: "Rede B",
      cnpj: "33.444.555/0001-66",
      address: "Rua do Comércio, 20 - Campinas/SP",
      brokerId: "broker_0001",
      status: "ATIVO" as const,
      createdAt: now,
    },
    {
      id: "customer_0003",
      legalName: "Rede C Varejo S.A.",
      tradeName: "Rede C",
      cnpj: "44.555.666/0001-77",
      address: "Av. das Nações, 30 - Santos/SP",
      brokerId: "broker_0001",
      status: "ATIVO" as const,
      createdAt: now,
    },
  ]

  // ---------- Produtos ----------
  const products = [
    {
      id: "product_0001",
      code: "PA-001",
      sku: "SKU-PRODUTO-A",
      description: "Produto A",
      unit: "UN",
      referencePrice: 10,
      ncm: "0000.00.00",
      ean: "7890000000017",
      status: "ATIVO" as const,
      createdAt: now,
    },
  ]

  // ---------- NF de Remessa ----------
  const shipmentInvoices = [
    {
      id: "shipment_0001",
      number: "12345",
      series: "1",
      accessKey: "35260812345678000190550010000123451000000015",
      brokerId: "broker_0001",
      productId: "product_0001",
      quantity: 10000,
      unitValue: 10,
      totalValue: 100000,
      issueDate: "2026-08-12",
      status: "PROCESSADA" as const,
      createdAt: now,
    },
  ]

  // ---------- Pedido Mãe ----------
  const motherOrders = [
    {
      id: "mother_0001",
      code: "PM-000001",
      brokerId: "broker_0001",
      shipmentInvoiceId: "shipment_0001",
      productId: "product_0001",
      referencePrice: 10,
      initialQuantity: 10000,
      initialValue: 100000,
      status: "PARCIALMENTE_CONSUMIDO" as const,
      issueDate: "2026-08-12",
      notes: "Remessa inicial de Produto A para Broker ABC.",
      createdAt: now,
    },
  ]

  // ---------- Movimentos de estoque (ledger) ----------
  const inventoryMovements = [
    {
      id: "mov_0001",
      brokerId: "broker_0001",
      motherOrderId: "mother_0001",
      type: "REMESSA" as const,
      documentRef: "NF 12345",
      quantityIn: 10000,
      quantityOut: 0,
      date: "2026-08-12",
      notes: "Entrada por remessa",
      createdAt: now,
    },
  ]

  // ---------- Vendas + parcelas + comissões ----------
  const commissionPct = 15

  function buildSale(
    n: number,
    number: string,
    customerId: string,
    quantity: number,
    saleUnitValue: number,
    date: string,
  ) {
    const saleTotalValue = round2(quantity * saleUnitValue)
    const factoryUnitValue = 10
    const factoryValue = round2(quantity * factoryUnitValue)
    const commissionValue = round2((factoryValue * commissionPct) / 100)
    return {
      id: id("sale", n),
      number,
      series: "1",
      accessKey: `35260898765432000110550010000${number}1000000010`,
      brokerId: "broker_0001",
      motherOrderId: "mother_0001",
      customerId,
      productId: "product_0001",
      quantity,
      saleUnitValue,
      saleTotalValue,
      factoryUnitValue,
      factoryValue,
      commissionValue,
      issueDate: date,
      status: "PROCESSADA" as const,
      overrideAuthorized: false,
      createdAt: now,
      _movId: id("mov", n + 1),
    }
  }

  const s1 = buildSale(1, "501", "customer_0001", 1000, 15, "2026-08-15")
  const s2 = buildSale(2, "502", "customer_0002", 2000, 15, "2026-08-17")
  const s3 = buildSale(3, "503", "customer_0003", 500, 15, "2026-08-19")

  const salesInvoices = [s1, s2, s3].map(({ _movId, ...rest }) => rest)

  ;[s1, s2, s3].forEach((s) => {
    inventoryMovements.push({
      id: s._movId,
      brokerId: "broker_0001",
      motherOrderId: "mother_0001",
      type: "VENDA" as const,
      documentRef: `NF ${s.number}`,
      quantityIn: 0,
      quantityOut: s.quantity,
      date: s.issueDate,
      notes: "Saída por venda",
      createdAt: now,
    })
  })

  // Parcela única por venda no seed (o sistema suporta múltiplas parcelas)
  function buildReceivable(
    n: number,
    sale: (typeof salesInvoices)[number],
    dueDate: string,
    status: "EM_ABERTO" | "PAGO" | "VENCIDO",
    paidAmount: number,
  ) {
    return {
      id: id("rec", n),
      salesInvoiceId: sale.id,
      brokerId: sale.brokerId,
      installmentNumber: 1,
      totalInstallments: 1,
      amount: sale.saleTotalValue,
      factoryAmount: sale.factoryValue,
      commissionAmount: sale.commissionValue,
      paidAmount,
      dueDate,
      status,
      createdAt: now,
    }
  }

  const r1 = buildReceivable(1, s1, "2026-09-15", "PAGO", s1.saleTotalValue)
  const r2 = buildReceivable(2, s2, "2026-09-17", "EM_ABERTO", 0)
  const r3 = buildReceivable(3, s3, "2026-07-30", "VENCIDO", 0)
  const receivables = [r1, r2, r3]

  const payments = [
    {
      id: "pay_0001",
      receivableId: r1.id,
      amount: r1.amount,
      date: "2026-09-10",
      method: "Boleto",
      createdAt: now,
    },
  ]

  // Comissão liberada proporcionalmente ao pago
  function buildCommission(
    n: number,
    rec: (typeof receivables)[number],
    sale: (typeof salesInvoices)[number],
  ) {
    const ratio = rec.amount > 0 ? rec.paidAmount / rec.amount : 0
    const released = round2(rec.commissionAmount * ratio)
    return {
      id: id("com", n),
      receivableId: rec.id,
      salesInvoiceId: sale.id,
      brokerId: sale.brokerId,
      totalAmount: rec.commissionAmount,
      releasedAmount: released,
      paidAmount: 0,
      status: (released >= rec.commissionAmount && released > 0
        ? "LIBERADA"
        : released > 0
          ? "LIBERADA"
          : "PENDENTE") as "PENDENTE" | "LIBERADA",
      createdAt: now,
    }
  }

  const commissions = [
    buildCommission(1, r1, s1),
    buildCommission(2, r2, s2),
    buildCommission(3, r3, s3),
  ]

  const auditLogs = [
    {
      id: "audit_0001",
      userId: "user_0001",
      userName: "Sistema (seed)",
      action: "SEED",
      entity: "system",
      entityId: "-",
      previousValue: null,
      newValue: "Dados de demonstração carregados (PM-000001).",
      createdAt: now,
    },
  ]

  return {
    users,
    company,
    brokers,
    customers,
    products,
    motherOrders,
    shipmentInvoices,
    salesInvoices,
    inventoryMovements,
    receivables,
    payments,
    commissions,
    auditLogs,
    sessions: {},
  }
}

export function getDB(): Database {
  if (!globalThis.__ERP_DB__) {
    globalThis.__ERP_DB__ = seed()
  }
  return globalThis.__ERP_DB__
}

export function resetDB(): void {
  globalThis.__ERP_DB__ = seed()
}

// Gera próximo id sequencial para uma coleção
export function nextId(prefix: string, collection: { id: string }[]): string {
  const max = collection.reduce((acc, item) => {
    const n = Number.parseInt(item.id.split("_")[1] ?? "0", 10)
    return Number.isNaN(n) ? acc : Math.max(acc, n)
  }, 0)
  return `${prefix}_${String(max + 1).padStart(4, "0")}`
}
