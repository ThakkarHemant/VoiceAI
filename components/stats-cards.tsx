"use client"

import { Card } from "@/components/ui/card"
import { TrendingUp, Clock, Zap } from "lucide-react"
import type { CallStats } from "@/lib/api"

interface StatsCardsProps {
  stats: CallStats
}

export default function StatsCards({ stats }: StatsCardsProps) {
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <Card className="bg-card/40 backdrop-blur-md border border-border/20 p-6 space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-muted-foreground">Total Calls</p>
          <Zap className="w-5 h-5 text-primary" />
        </div>
        <p className="text-3xl font-bold text-foreground">{stats.totalCalls}</p>
        <p className="text-xs text-muted-foreground">Leads captured</p>
      </Card>

      <Card className="bg-card/40 backdrop-blur-md border border-border/20 p-6 space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-muted-foreground">Avg Duration</p>
          <Clock className="w-5 h-5 text-accent" />
        </div>
        <p className="text-3xl font-bold text-foreground">{formatDuration(stats.avgDuration)}</p>
        <p className="text-xs text-muted-foreground">Per call</p>
      </Card>

      <Card className="bg-card/40 backdrop-blur-md border border-border/20 p-6 space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-muted-foreground">Conversion Rate</p>
          <TrendingUp className="w-5 h-5 text-success" />
        </div>
        <p className="text-3xl font-bold text-foreground">{stats.successRate}%</p>
        <p className="text-xs text-muted-foreground">
          {Math.round((stats.successRate / 100) * stats.totalCalls)} confirmed
        </p>
      </Card>
    </div>
  )
}
