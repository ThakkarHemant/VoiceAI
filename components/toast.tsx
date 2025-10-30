"use client"

import { useEffect } from "react"
import { CheckCircle, AlertCircle, Info, X } from "lucide-react"

interface ToastProps {
  message: string
  type: "success" | "error" | "info"
  onClose: () => void
}

export default function Toast({ message, type, onClose }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000)
    return () => clearTimeout(timer)
  }, [onClose])

  const bgColor = {
    success: "bg-success/20 border-success/30",
    error: "bg-destructive/20 border-destructive/30",
    info: "bg-primary/20 border-primary/30",
  }[type]

  const icon = {
    success: <CheckCircle className="w-5 h-5 text-success" />,
    error: <AlertCircle className="w-5 h-5 text-destructive" />,
    info: <Info className="w-5 h-5 text-primary" />,
  }[type]

  return (
    <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-bottom-4 duration-300">
      <div
        className={`bg-card/40 backdrop-blur-md border border-border/20 ${bgColor} p-4 rounded-lg flex items-center gap-3 max-w-sm`}
      >
        {icon}
        <p className="text-sm font-medium text-foreground flex-1">{message}</p>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
