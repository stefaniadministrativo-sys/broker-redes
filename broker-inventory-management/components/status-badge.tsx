import { cn } from "@/lib/utils"

type Tone = "neutral" | "info" | "success" | "warning" | "danger"

const TONE_CLASSES: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  info: "bg-info/10 text-info",
  success: "bg-success/15 text-success",
  warning: "bg-warning/20 text-warning-foreground",
  danger: "bg-destructive/10 text-destructive",
}

const STATUS_MAP: Record<string, { label: string; tone: Tone }> = {
  // Pedido Mãe
  RASCUNHO: { label: "Rascunho", tone: "neutral" },
  ABERTO: { label: "Aberto", tone: "info" },
  PARCIALMENTE_CONSUMIDO: { label: "Parcial", tone: "warning" },
  ENCERRADO: { label: "Encerrado", tone: "success" },
  CANCELADO: { label: "Cancelado", tone: "danger" },
  // NF
  REGISTRADA: { label: "Registrada", tone: "neutral" },
  PROCESSADA: { label: "Processada", tone: "info" },
  CANCELADA: { label: "Cancelada", tone: "danger" },
  DEVOLVIDA: { label: "Devolvida", tone: "warning" },
  // Boleto
  EM_ABERTO: { label: "Em aberto", tone: "info" },
  PAGO: { label: "Pago", tone: "success" },
  VENCIDO: { label: "Vencido", tone: "danger" },
  PARCIALMENTE_PAGO: { label: "Parcial", tone: "warning" },
  // Comissão
  PENDENTE: { label: "Pendente", tone: "warning" },
  LIBERADA: { label: "Liberada", tone: "info" },
  PAGA: { label: "Paga", tone: "success" },
  // Entidades
  ATIVO: { label: "Ativo", tone: "success" },
  INATIVO: { label: "Inativo", tone: "neutral" },
}

export function StatusBadge({ status }: { status: string }) {
  const config = STATUS_MAP[status] ?? { label: status, tone: "neutral" as Tone }
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        TONE_CLASSES[config.tone],
      )}
    >
      {config.label}
    </span>
  )
}
