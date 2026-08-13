import { buildAlerts, type AlertLevel } from "@/lib/domain/alerts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertTriangle, Info, AlertCircle, CheckCircle2 } from "lucide-react"

const LEVEL_STYLES: Record<
  AlertLevel,
  { icon: typeof AlertTriangle; wrap: string; iconClass: string }
> = {
  danger: {
    icon: AlertCircle,
    wrap: "border-destructive/30 bg-destructive/5",
    iconClass: "text-destructive",
  },
  warning: {
    icon: AlertTriangle,
    wrap: "border-warning/40 bg-warning/10",
    iconClass: "text-warning",
  },
  info: {
    icon: Info,
    wrap: "border-info/30 bg-info/5",
    iconClass: "text-info",
  },
}

export function AlertsPanel({ scopeBrokerId }: { scopeBrokerId?: string }) {
  const alerts = buildAlerts(scopeBrokerId)

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
        <CardTitle className="text-base font-semibold">
          Alertas operacionais
        </CardTitle>
        <span className="text-xs text-muted-foreground">
          {alerts.length} ativo(s)
        </span>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <div className="flex items-center gap-2 rounded-md border border-success/30 bg-success/5 px-3 py-4 text-sm text-muted-foreground">
            <CheckCircle2 className="size-4 text-success" />
            Nenhum alerta no momento.
          </div>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {alerts.map((a, i) => {
              const style = LEVEL_STYLES[a.level]
              const Icon = style.icon
              return (
                <li
                  key={i}
                  className={`flex items-start gap-3 rounded-md border px-3 py-2.5 ${style.wrap}`}
                >
                  <Icon className={`mt-0.5 size-4 shrink-0 ${style.iconClass}`} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      {a.title}
                    </p>
                    <p className="text-xs text-muted-foreground text-pretty">
                      {a.detail}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
