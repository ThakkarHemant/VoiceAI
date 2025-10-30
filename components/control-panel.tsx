"use client"

import type React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Phone, Zap, Brain, Volume2, Mic } from "lucide-react"

interface ControlPanelProps {
  phoneNumber: string
  setPhoneNumber: (value: string) => void
  isCallActive: boolean
  onStartCall: () => void
  isLoading?: boolean
}

export default function ControlPanel({
  phoneNumber,
  setPhoneNumber,
  isCallActive,
  onStartCall,
  isLoading,
}: ControlPanelProps) {
  return (
    <div className="space-y-6">
      {/* Start Call Section */}
      <Card className="bg-card/40 backdrop-blur-md border border-border/20 p-6 space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-semibold text-foreground">Test Phone Number</label>
          <div className="flex gap-3">
            <Input
              type="tel"
              placeholder="+1 (555) 123-4567"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              disabled={isCallActive || isLoading}
              className="flex-1 bg-input/50 border-border/30 focus:border-primary/50"
            />
            <Button
              onClick={onStartCall}
              disabled={isCallActive || isLoading}
              className="gradient-primary text-primary-foreground font-semibold px-8 gap-2"
            >
              <Phone className="w-4 h-4" />
              {isLoading ? "Starting..." : "Start Test Call"}
            </Button>
          </div>
        </div>
      </Card>

      {/* Configuration Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <ConfigCard icon={<Mic className="w-5 h-5" />} label="Voice Model" value="Vapi - Riley" />
        <ConfigCard icon={<Brain className="w-5 h-5" />} label="AI Model" value="Google Gemini 1.5 Flash" />
        <ConfigCard icon={<Zap className="w-5 h-5" />} label="Response Time" value="< 1s" />
        <ConfigCard icon={<Volume2 className="w-5 h-5" />} label="Success Rate" value="94%" />
      </div>

      {/* Agent Status */}
      <Card className="bg-card/40 backdrop-blur-md border border-border/20 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-3 h-3 rounded-full bg-success"></div>
            <div className="absolute inset-0 w-3 h-3 rounded-full bg-success animate-pulse"></div>
          </div>
          <div>
            <p className="text-sm font-semibold">Agent Status</p>
            <p className="text-xs text-muted-foreground">{isCallActive ? "On Call" : "Ready"}</p>
          </div>
        </div>
        <span className="text-sm font-semibold text-success">{isCallActive ? "Active" : "Available"}</span>
      </Card>
    </div>
  )
}

interface ConfigCardProps {
  icon: React.ReactNode
  label: string
  value: string
}

function ConfigCard({ icon, label, value }: ConfigCardProps) {
  return (
    <Card className="bg-card/40 backdrop-blur-md border border-border/20 p-4 space-y-2">
      <div className="flex items-center gap-2 text-primary">
        {icon}
        <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      </div>
      <p className="text-sm font-semibold text-foreground">{value}</p>
    </Card>
  )
}
