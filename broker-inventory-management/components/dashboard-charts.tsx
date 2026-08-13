"use client"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts"
import { formatBRL } from "@/lib/domain/money"

interface Props {
  salesByMonth: { month: string; factory: number; sale: number }[]
  salesByBroker: { broker: string; value: number }[]
  stockByBroker: { broker: string; quantity: number }[]
  receivedVsPending: { received: number; pending: number }
}

const PIE_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
]

function monthLabel(m: string) {
  const [y, mo] = m.split("-")
  return `${mo}/${y.slice(2)}`
}

export function DashboardCharts({
  salesByMonth,
  salesByBroker,
  stockByBroker,
  receivedVsPending,
}: Props) {
  const financePie = [
    { name: "Recebido", value: receivedVsPending.received },
    { name: "A receber", value: receivedVsPending.pending },
  ]

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">
            Vendas por período (valor-fábrica x venda)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={{
              factory: { label: "Valor fábrica", color: "var(--chart-1)" },
              sale: { label: "Valor venda", color: "var(--chart-2)" },
            }}
            className="h-[240px] w-full"
          >
            <AreaChart data={salesByMonth.map((d) => ({ ...d, label: monthLabel(d.month) }))}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={48}
                tickFormatter={(v) => `${v / 1000}k`}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area
                dataKey="factory"
                type="monotone"
                fill="var(--color-factory)"
                fillOpacity={0.2}
                stroke="var(--color-factory)"
              />
              <Area
                dataKey="sale"
                type="monotone"
                fill="var(--color-sale)"
                fillOpacity={0.1}
                stroke="var(--color-sale)"
              />
            </AreaChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Vendas por broker (valor-fábrica)</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={{ value: { label: "Valor", color: "var(--chart-1)" } }}
            className="h-[240px] w-full"
          >
            <BarChart data={salesByBroker} layout="vertical" margin={{ left: 8 }}>
              <CartesianGrid horizontal={false} strokeDasharray="3 3" />
              <XAxis type="number" tickFormatter={(v) => `${v / 1000}k`} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="broker" width={90} tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="value" fill="var(--color-value)" radius={4} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Estoque por broker (unidades)</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={{ quantity: { label: "Unidades", color: "var(--chart-3)" } }}
            className="h-[240px] w-full"
          >
            <BarChart data={stockByBroker}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="broker" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} width={48} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="quantity" fill="var(--color-quantity)" radius={4} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Recebido x A receber</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={{
              Recebido: { label: "Recebido", color: "var(--chart-2)" },
              "A receber": { label: "A receber", color: "var(--chart-3)" },
            }}
            className="mx-auto aspect-square h-[240px]"
          >
            <PieChart>
              <ChartTooltip
                content={<ChartTooltipContent formatter={(v) => formatBRL(Number(v))} />}
              />
              <Pie data={financePie} dataKey="value" nameKey="name" innerRadius={55} strokeWidth={2}>
                {financePie.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i + 1]} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
          <div className="mt-2 flex justify-center gap-6 text-sm">
            <span className="flex items-center gap-2">
              <span className="size-3 rounded-full" style={{ background: "var(--chart-2)" }} />
              Recebido: {formatBRL(receivedVsPending.received)}
            </span>
            <span className="flex items-center gap-2">
              <span className="size-3 rounded-full" style={{ background: "var(--chart-3)" }} />
              A receber: {formatBRL(receivedVsPending.pending)}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
