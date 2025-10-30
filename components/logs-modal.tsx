"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { X } from "lucide-react"

interface LogEntry {
  timestamp: string
  level: "info" | "error" | "success"
  message: string
}

interface LogsModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function LogsModal({ isOpen, onClose }: LogsModalProps) {
  const [logs, setLogs] = useState<LogEntry[]>([])

  useEffect(() => {
    if (isOpen) {
      // Retrieve logs from localStorage
      const storedLogs = localStorage.getItem("voiceAILogs")
      if (storedLogs) {
        setLogs(JSON.parse(storedLogs))
      }
    }
  }, [isOpen])

  const clearLogs = () => {
    setLogs([])
    localStorage.removeItem("voiceAILogs")
  }

  const downloadLogs = () => {
    const logsText = logs.map((log) => `[${log.timestamp}] ${log.level.toUpperCase()}: ${log.message}`).join("\n")
    const blob = new Blob([logsText], { type: "text/plain" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "voice-ai-logs.txt"
    a.click()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card border border-border/20 rounded-lg shadow-xl max-w-2xl w-full max-h-96 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border/20">
          <h2 className="text-xl font-bold">System Logs</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Logs Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-2 font-mono text-sm">
          {logs.length === 0 ? (
            <p className="text-muted-foreground">No logs available</p>
          ) : (
            logs.map((log, idx) => (
              <div
                key={idx}
                className={`flex gap-3 ${
                  log.level === "error" ? "text-red-400" : log.level === "success" ? "text-green-400" : "text-blue-400"
                }`}
              >
                <span className="text-muted-foreground">[{log.timestamp}]</span>
                <span className="font-semibold">{log.level.toUpperCase()}</span>
                <span>{log.message}</span>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 p-6 border-t border-border/20">
          <Button variant="outline" size="sm" onClick={clearLogs}>
            Clear Logs
          </Button>
          <Button variant="outline" size="sm" onClick={downloadLogs} disabled={logs.length === 0}>
            Download
          </Button>
          <Button size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  )
}
