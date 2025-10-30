
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "https://lyrics-season-spoken-printer.trycloudflare.com"

export async function startCall(phoneNumber: string, isTest: boolean = false) {
  const response = await fetch(`${API_BASE_URL}/api/call/start`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ phoneNumber, testMode: isTest }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || "Failed to start call")
  }

  const data = await response.json()
  return { 
    callId: Date.now().toString(), // Generate local call ID
    publicKey: data.publicKey,
    assistantConfig: data.assistantConfig
  }
}

export async function endCall(callId: string) {
  const response = await fetch(`${API_BASE_URL}/api/call/end/${callId}`, {
    method: "POST",
  })

  if (!response.ok) {
    throw new Error("Failed to end call")
  }

  return response.json()
}

export async function getCallStatus(callId: string) {
  const response = await fetch(`${API_BASE_URL}/api/call/status/${callId}`)

  if (!response.ok) {
    throw new Error("Failed to get call status")
  }

  return response.json()
}

export async function getStats(): Promise<CallStats> {
  const response = await fetch(`${API_BASE_URL}/api/stats`)

  if (!response.ok) {
    throw new Error("Failed to get stats")
  }

  return response.json()
}

export async function getLeads(): Promise<{ total: number; leads: Lead[] }> {
  const response = await fetch(`${API_BASE_URL}/api/leads`)

  if (!response.ok) {
    throw new Error("Failed to get leads")
  }

  return response.json()
}

export async function exportLeads() {
  const response = await fetch(`${API_BASE_URL}/api/leads/export`)
  
  if (!response.ok) {
    throw new Error("Failed to export leads")
  }

  const blob = await response.blob()
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = "leads.json"
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  window.URL.revokeObjectURL(url)
}

export type Lead = {
  id: string
  name: string
  budget: string
  location: string
  timestamp: string
  callId: string
  status: string
  callDuration: number
}

export type CallStats = {
  totalCalls: number
  avgDuration: number
  successRate: number
  activeCalls: number
  todayCalls: number
}