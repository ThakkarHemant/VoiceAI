"use client"

import { useEffect, useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { PhoneOff, AlertCircle, Mic } from "lucide-react"

interface CallStatusProps {
  phoneNumber: string
  callDuration: number
  onEndCall: () => void
  callId: string
  publicKey: string
  assistantConfig: any
}

const conversationStages = [
  { id: 1, name: "Greeting", emoji: "👋" },
  { id: 2, name: "Name", emoji: "📝" },
  { id: 3, name: "Budget", emoji: "💰" },
  { id: 4, name: "Location", emoji: "📍" },
  { id: 5, name: "Confirmation", emoji: "✓" },
]

export default function CallStatus({ 
  phoneNumber, 
  callDuration, 
  onEndCall, 
  callId,
  publicKey,
  assistantConfig
}: CallStatusProps) {
  const [currentStage, setCurrentStage] = useState(1)
  const [displayedMessages, setDisplayedMessages] = useState<Array<{ role: string; text: string; timestamp: number }>>([])
  const [vapiStarted, setVapiStarted] = useState(false)
  const [vapiError, setVapiError] = useState<string | null>(null)
  const [micPermission, setMicPermission] = useState<'pending' | 'granted' | 'denied'>('pending')
  const vapiRef = useRef<any>(null)

  // Request microphone permission first
  useEffect(() => {
    const requestMicPermission = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        console.log('✅ Microphone permission granted')
        setMicPermission('granted')
        // Stop the stream immediately - Vapi will handle it
        stream.getTracks().forEach(track => track.stop())
      } catch (error: any) {
        console.error('❌ Microphone permission denied:', error)
        setMicPermission('denied')
        setVapiError('Microphone permission denied. Please allow microphone access and refresh.')
      }
    }

    requestMicPermission()
  }, [])

  // Initialize Vapi Web SDK only after mic permission
  useEffect(() => {
    if (micPermission !== 'granted') {
      console.log('⏳ Waiting for microphone permission...')
      return
    }

    const initVapi = async () => {
      try {
        console.log('🚀 Initializing Vapi...')
        console.log('Public Key:', publicKey ? `${publicKey.substring(0, 10)}...` : 'MISSING')
        console.log('Assistant Config:', assistantConfig)
        
        if (!publicKey) {
          setVapiError('Public key is missing')
          return
        }
        
        // Dynamically import Vapi SDK
        const Vapi = (await import('@vapi-ai/web')).default
        
        vapiRef.current = new Vapi(publicKey)
        
        // Listen for events BEFORE starting
        vapiRef.current.on('call-start', () => {
          console.log('✅ Call started successfully')
          setVapiStarted(true)
          setVapiError(null)
        })
        
        vapiRef.current.on('speech-start', () => {
          console.log('🎤 User started speaking')
        })
        
        vapiRef.current.on('speech-end', () => {
          console.log('🎤 User stopped speaking')
        })
        
        vapiRef.current.on('message', (message: any) => {
          console.log('📨 Message received:', message)
          
          // Handle transcript messages - only add COMPLETE messages
          if (message.type === 'transcript' && message.transcriptType === 'final') {
            const role = message.role === 'assistant' ? 'Agent' : 'Caller'
            const text = message.transcript || message.text || ''
            
            if (text.trim()) {
              setDisplayedMessages(prev => {
                // Check if this message already exists
                const exists = prev.some(m => 
                  m.role === role && m.text === text && 
                  Math.abs(m.timestamp - Date.now()) < 1000
                )
                
                if (!exists) {
                  return [...prev, {
                    role,
                    text,
                    timestamp: Date.now()
                  }]
                }
                return prev
              })
              
              // Update stage based on conversation
              const lowerText = text.toLowerCase()
              if (lowerText.includes('name')) {
                setCurrentStage(2)
              } else if (lowerText.includes('budget')) {
                setCurrentStage(3)
              } else if (lowerText.includes('location') || lowerText.includes('area')) {
                setCurrentStage(4)
              } else if (lowerText.includes('confirm')) {
                setCurrentStage(5)
              }
            }
          }
        })
        
        vapiRef.current.on('call-end', () => {
          console.log('📞 Call ended')
          setVapiStarted(false)
          onEndCall()
        })
        
        vapiRef.current.on('error', (error: any) => {
          console.error('❌ Vapi error details:', {
            error,
            errorString: JSON.stringify(error),
            errorMessage: error?.message || 'Unknown error',
            errorType: typeof error,
            stack: error?.stack
          })
          
          // Don't set error state for empty errors
          if (error && (error.message || Object.keys(error).length > 0)) {
            const errorMsg = error?.message || JSON.stringify(error) || 'Unknown error occurred'
            setVapiError(errorMsg)
          }
        })
        
        // Start the call
        console.log('🎬 Starting call with config:', assistantConfig)
        await vapiRef.current.start(assistantConfig)
        console.log('✅ Call start command sent')
        
      } catch (error: any) {
        console.error('❌ Error initializing Vapi:', error)
        setVapiError(error.message || 'Failed to initialize call')
        setVapiStarted(false)
      }
    }
    
    initVapi()
    
    return () => {
      console.log('🧹 Cleaning up Vapi...')
      if (vapiRef.current) {
        try {
          vapiRef.current.stop()
        } catch (e) {
          console.error('Error stopping Vapi:', e)
        }
      }
    }
  }, [publicKey, assistantConfig, micPermission])

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const handleEndCall = () => {
    if (vapiRef.current) {
      vapiRef.current.stop()
    }
    onEndCall()
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Microphone Permission Alert */}
      {micPermission === 'denied' && (
        <Card className="bg-destructive/10 border-destructive/50 p-4 lg:col-span-3">
          <div className="flex items-center gap-3">
            <Mic className="w-5 h-5 text-destructive" />
            <div>
              <p className="font-semibold text-destructive">Microphone Access Required</p>
              <p className="text-sm text-destructive/80">Please allow microphone access in your browser settings and refresh the page.</p>
            </div>
          </div>
        </Card>
      )}

      {/* Error Alert */}
      {vapiError && micPermission !== 'denied' && (
        <Card className="bg-destructive/10 border-destructive/50 p-4 lg:col-span-3">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-destructive" />
            <div>
              <p className="font-semibold text-destructive">Call Error</p>
              <p className="text-sm text-destructive/80">{vapiError}</p>
            </div>
          </div>
        </Card>
      )}

      {/* Waveform Visualization */}
      <Card className="bg-card/40 backdrop-blur-md border border-border/20 p-6 lg:col-span-1 flex flex-col items-center justify-center min-h-64">
        <div className="flex items-end justify-center gap-1 h-32">
          {[...Array(5)].map((_, i) => (
            <div 
              key={i} 
              className={`waveform-bar w-2 bg-gradient-to-t from-primary to-accent rounded-full ${vapiStarted ? '' : 'opacity-50'}`}
            />
          ))}
        </div>
        <div className="mt-6 text-center space-y-2">
          <p className="text-sm text-muted-foreground">Call Duration</p>
          <p className="text-3xl font-bold text-primary">{formatDuration(callDuration)}</p>
          {micPermission === 'pending' ? (
            <div className="flex items-center justify-center gap-2 mt-2">
              <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
              <span className="text-xs text-blue-500 font-semibold">Requesting mic permission...</span>
            </div>
          ) : vapiStarted ? (
            <div className="flex items-center justify-center gap-2 mt-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              <span className="text-xs text-green-500 font-semibold">Connected - Speak now!</span>
            </div>
          ) : vapiError || micPermission === 'denied' ? (
            <div className="flex items-center justify-center gap-2 mt-2">
              <div className="w-2 h-2 rounded-full bg-red-500"></div>
              <span className="text-xs text-red-500 font-semibold">Error</span>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2 mt-2">
              <div className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse"></div>
              <span className="text-xs text-yellow-500 font-semibold">Connecting...</span>
            </div>
          )}
        </div>
      </Card>

      {/* Transcript */}
      <Card className="bg-card/40 backdrop-blur-md border border-border/20 p-6 lg:col-span-2 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Live Transcript</h3>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${vapiStarted ? 'bg-success animate-pulse' : 'bg-muted'}`}></div>
            <span className={`text-xs font-semibold ${vapiStarted ? 'text-success' : 'text-muted-foreground'}`}>
              {vapiStarted ? 'Live' : 'Waiting...'}
            </span>
          </div>
        </div>

        {/* Transcript Messages */}
        <div className="space-y-3 max-h-64 overflow-y-auto">
          {displayedMessages.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              {micPermission === 'denied' ? (
                <p className="text-sm">Enable microphone access to start conversation</p>
              ) : vapiError ? (
                <p className="text-sm">Unable to start conversation. Check configuration.</p>
              ) : vapiStarted ? (
                <>
                  <p className="text-sm font-semibold">Emma is listening...</p>
                  <p className="text-xs mt-2">Start speaking to begin the conversation</p>
                </>
              ) : (
                <p className="text-sm">Connecting to Emma...</p>
              )}
            </div>
          ) : (
            displayedMessages.map((msg, idx) => (
              <div key={idx} className="animate-in fade-in slide-in-from-bottom-2 duration-500">
                <div className="flex gap-3">
                  <div className="flex-shrink-0">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold ${
                        msg.role === "Agent" ? "bg-primary/20 text-primary" : "bg-accent/20 text-accent"
                      }`}
                    >
                      {msg.role === "Agent" ? "A" : "C"}
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-muted-foreground mb-1">{msg.role}</p>
                    <p className="text-sm text-foreground">{msg.text}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Progress Stages */}
      <Card className="bg-card/40 backdrop-blur-md border border-border/20 p-6 lg:col-span-3 space-y-4">
        <h3 className="text-lg font-semibold">Conversation Progress</h3>
        <div className="flex items-center justify-between gap-2">
          {conversationStages.map((stage, idx) => (
            <div key={stage.id} className="flex flex-col items-center flex-1">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center text-lg font-semibold transition-all duration-300 ${
                  stage.id <= currentStage
                    ? "bg-primary text-primary-foreground scale-110"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {stage.emoji}
              </div>
              <p className="text-xs font-semibold mt-2 text-center">{stage.name}</p>
              {idx < conversationStages.length - 1 && (
                <div
                  className={`h-1 flex-1 mt-2 rounded-full transition-all duration-300 ${
                    stage.id < currentStage ? "bg-primary" : "bg-muted"
                  }`}
                  style={{ width: "100%" }}
                />
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* End Call Button */}
      <div className="lg:col-span-3 flex justify-end">
        <Button onClick={handleEndCall} variant="destructive" className="gap-2 px-6">
          <PhoneOff className="w-4 h-4" />
          End Call
        </Button>
      </div>
    </div>
  )
}