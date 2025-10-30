
"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Settings, FileText, Download, Mic } from "lucide-react"
import ControlPanel from "@/components/control-panel"
import CallStatus from "@/components/call-status"
import LeadsTable from "@/components/leads-table"
import StatsCards from "@/components/stats-cards"
import Toast from "@/components/toast"
import LogsModal from "@/components/logs-modal"
import SettingsModal from "@/components/settings-modal"
import {
  getStats,
  getLeads,
  startCall,
  endCall,
  getCallStatus,
  exportLeads,
  type Lead,
  type CallStats,
} from "@/lib/api"

export default function Dashboard() {
  const [isCallActive, setIsCallActive] = useState(false)
  const [phoneNumber, setPhoneNumber] = useState("")
  const [callId, setCallId] = useState<string | null>(null)
  const [publicKey, setPublicKey] = useState<string | null>(null)
  const [assistantConfig, setAssistantConfig] = useState<any>(null)
  const [callDuration, setCallDuration] = useState(0)
  const [toast, setToast] = useState<{ message: string; type: "success" | "info" | "error" } | null>(null)
  const [leads, setLeads] = useState<Lead[]>([])
  const [stats, setStats] = useState<CallStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isStartingCall, setIsStartingCall] = useState(false)
  const [isLogsOpen, setIsLogsOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  const callTimerRef = useRef<NodeJS.Timeout | null>(null)
  const pollRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [statsData, leadsData] = await Promise.all([getStats(), getLeads()])
        setStats(statsData)
        setLeads(leadsData.leads)
      } catch (error) {
        console.error("[v0] Error fetching initial data:", error)
        setToast({ message: "Failed to load dashboard data. Check backend connection.", type: "error" })
      } finally {
        setIsLoading(false)
      }
    }

    fetchInitialData()
  }, [])

  // useEffect(() => {
  //   if (isCallActive && callId) {
  //     pollRef.current = setInterval(async () => {
  //       try {
  //         const callStatus = await getCallStatus(callId)
  //         console.log("[v0] Call status updated:", callStatus)
  //       } catch (error) {
  //         console.error("[v0] Error polling call status:", error)
  //       }
  //     }, 2000)
  //   }

  //   return () => {
  //     if (pollRef.current) clearInterval(pollRef.current)
  //   }
  // }, [isCallActive, callId])

  useEffect(() => {
    if (isCallActive) {
      callTimerRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1)
      }, 1000)
    } else {
      if (callTimerRef.current) clearInterval(callTimerRef.current)
      setCallDuration(0)
    }

    return () => {
      if (callTimerRef.current) clearInterval(callTimerRef.current)
    }
  }, [isCallActive])

  const handleStartCall = async () => {
    if (!phoneNumber.trim()) {
      setToast({ message: "Please enter a phone number", type: "error" })
      return
    }

    setIsStartingCall(true)
    try {
      const { callId: newCallId, publicKey: key, assistantConfig: config } = await startCall(phoneNumber, false)
      setCallId(newCallId)
      setPublicKey(key)
      setAssistantConfig(config)
      setIsCallActive(true)
      setToast({ message: `Call started with ${phoneNumber}`, type: "success" })
    } catch (error: any) {
      console.error("[v0] Error starting call:", error)
      setToast({ message: `Failed to start call: ${error.message}`, type: "error" })
    } finally {
      setIsStartingCall(false)
    }
  }

  const handleEndCall = async () => {
    if (!callId) return

    try {
      await endCall(callId)
      setIsCallActive(false)
      setCallId(null)
      setPublicKey(null)
      setAssistantConfig(null)
      setPhoneNumber("")

      // Refresh leads and stats
      const [updatedStats, updatedLeads] = await Promise.all([getStats(), getLeads()])
      setStats(updatedStats)
      setLeads(updatedLeads.leads)

      setToast({ message: "Call ended. Lead captured!", type: "success" })
    } catch (error) {
      console.error("[v0] Error ending call:", error)
      setToast({ message: "Failed to end call", type: "error" })
    }
  }

  const handleExport = async () => {
    try {
      await exportLeads()
      setToast({ message: "Leads exported successfully", type: "success" })
    } catch (error) {
      console.error("[v0] Error exporting leads:", error)
      setToast({ message: "Failed to export leads", type: "error" })
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-primary to-accent mx-auto animate-pulse" />
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border/20 bg-card/20 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Mic className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">VoiceAI</h1>
              <p className="text-sm text-muted-foreground">Real Estate Lead Qualification</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="gap-2 bg-transparent" onClick={() => setIsLogsOpen(true)}>
              <FileText className="w-4 h-4" />
              Logs
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-2 bg-transparent"
              onClick={() => setIsSettingsOpen(true)}
            >
              <Settings className="w-4 h-4" />
              Settings
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {stats && <StatsCards stats={stats} />}

        <ControlPanel
          phoneNumber={phoneNumber}
          setPhoneNumber={setPhoneNumber}
          isCallActive={isCallActive}
          onStartCall={handleStartCall}
          isLoading={isStartingCall}
        />

        {isCallActive && callId && publicKey && assistantConfig && (
          <CallStatus 
            phoneNumber={phoneNumber} 
            callDuration={callDuration} 
            onEndCall={handleEndCall} 
            callId={callId}
            publicKey={publicKey}
            assistantConfig={assistantConfig}
          />
        )}

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">Leads Collected</h2>
              <p className="text-sm text-muted-foreground">
                Total: <span className="font-semibold text-foreground">{leads.length}</span> leads
              </p>
            </div>
            <Button onClick={handleExport} className="gap-2">
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
          </div>
          <LeadsTable leads={leads} />
        </div>
      </main>

      {/* Toast Notification */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <LogsModal isOpen={isLogsOpen} onClose={() => setIsLogsOpen(false)} />
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </div>
  )
}