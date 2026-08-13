// Utilitários monetários e de formatação (pt-BR)

// Arredonda para 2 casas evitando erros de ponto flutuante
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value ?? 0)
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("pt-BR").format(value ?? 0)
}

export function formatDate(value: string): string {
  if (!value) return "-"
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(d)
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}
