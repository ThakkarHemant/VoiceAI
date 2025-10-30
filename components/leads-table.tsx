"use client"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Eye, RotateCcw, CheckCircle, Clock } from "lucide-react"

interface Lead {
  id: number
  name: string
  budget: string
  location: string
  timestamp: string
  status: "Confirmed" | "Pending"
}

interface LeadsTableProps {
  leads: Lead[]
}

export default function LeadsTable({ leads }: LeadsTableProps) {
  return (
    <Card className="bg-card/40 backdrop-blur-md border border-border/20 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border/20 bg-card/50">
              <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground">Name</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground">Budget</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground">Location</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground">Timestamp</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground">Status</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground">Actions</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr key={lead.id} className="border-b border-border/10 hover:bg-card/30 transition-colors">
                <td className="px-6 py-4 text-sm font-semibold text-foreground">{lead.name}</td>
                <td className="px-6 py-4 text-sm text-foreground">{lead.budget}</td>
                <td className="px-6 py-4 text-sm text-foreground">{lead.location}</td>
                <td className="px-6 py-4 text-sm text-muted-foreground">{lead.timestamp}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    {lead.status === "Confirmed" ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-success" />
                        <span className="text-xs font-semibold text-success">Confirmed</span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-4 h-4 text-warning" />
                        <span className="text-xs font-semibold text-warning">Pending</span>
                      </>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" className="gap-1">
                      <Eye className="w-4 h-4" />
                      <span className="hidden sm:inline">Details</span>
                    </Button>
                    <Button variant="ghost" size="sm" className="gap-1">
                      <RotateCcw className="w-4 h-4" />
                      <span className="hidden sm:inline">Callback</span>
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
