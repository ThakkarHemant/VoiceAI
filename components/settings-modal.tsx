"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { X } from "lucide-react"

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const [apiUrl, setApiUrl] = useState("")
  const [voiceModel, setVoiceModel] = useState("eleven_labs")
  const [aiModel, setAiModel] = useState("gemini-1.5-flash")
  const [testMode, setTestMode] = useState(false)

  useEffect(() => {
    if (isOpen) {
      // Load settings from localStorage
      const savedSettings = localStorage.getItem("voiceAISettings")
      if (savedSettings) {
        const settings = JSON.parse(savedSettings)
        setApiUrl(settings.apiUrl || "http://localhost:3001")
        setVoiceModel(settings.voiceModel || "eleven_labs")
        setAiModel(settings.aiModel || "gemini-1.5-flash")
        setTestMode(settings.testMode || false)
      } else {
        setApiUrl(process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001")
      }
    }
  }, [isOpen])

  const handleSave = () => {
    const settings = {
      apiUrl,
      voiceModel,
      aiModel,
      testMode,
    }
    localStorage.setItem("voiceAISettings", JSON.stringify(settings))
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card border border-border/20 rounded-lg shadow-xl max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border/20">
          <h2 className="text-xl font-bold">Settings</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Settings Content */}
        <div className="p-6 space-y-6">
          {/* API URL */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Backend API URL</label>
            <input
              type="text"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-border/20 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="http://localhost:3001"
            />
            <p className="text-xs text-muted-foreground">Configure the backend server URL</p>
          </div>

          {/* Voice Model */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Voice Model</label>
            <select
              value={voiceModel}
              onChange={(e) => setVoiceModel(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-border/20 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="eleven_labs">ElevenLabs</option>
              <option value="google">Google Cloud</option>
              <option value="azure">Azure</option>
            </select>
          </div>

          {/* AI Model */}
          <div className="space-y-2">
            <label className="text-sm font-medium">AI Model</label>
            <select
              value={aiModel}
              onChange={(e) => setAiModel(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-border/20 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="gemini-1.5-flash">Gemini 1.5 Flash</option>
              <option value="gpt-4">GPT-4</option>
              <option value="claude-3">Claude 3</option>
            </select>
          </div>

          {/* Test Mode */}
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Test Mode</label>
            <button
              onClick={() => setTestMode(!testMode)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                testMode ? "bg-primary" : "bg-muted"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  testMode ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 p-6 border-t border-border/20">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSave}>
            Save Settings
          </Button>
        </div>
      </div>
    </div>
  )
}
