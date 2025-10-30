
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Configuration
const VAPI_API_KEY = "yourapikeyhere";
const VAPI_PHONE_NUMBER_ID = "yourapikeyhere";
const GOOGLE_API_KEY = "yourapikeyhere";
const PORT = process.env.PORT || 3001;
const VAPI_PUBLIC_KEY = "yourapikeyhere";

// In-memory storage (use database in production)
let leads = [];
let activeCalls = new Map();
let callTranscripts = new Map();


// Alternative: Gemini with strict instructions (if you must use Gemini)
const geminiAssistantConfig = {
  name: "Real Estate Lead Qualifier",
  
  model: {
    provider: "google",
    model: "gemini-2.0-flash-exp", 
    temperature: 0.5, 
    maxTokens: 512,
    systemPrompt: `You are Emma, a friendly real estate assistant for Sunshine Properties.

STRICT CONVERSATION RULES:
1. Greet and ask for name
2. Ask for budget range
3. Ask for preferred location
4. Confirm all details with user
5. After confirmation, SILENTLY execute save_lead_info function
6. Once function completes, say ONLY: "Perfect! Our team will contact you within 24 hours. Thanks for calling!"

CRITICAL RULES:
- Responses must be 1 short sentence
- NEVER EVER say words like: "tool", "code", "function", "save", "print", "parameters"
- NEVER read function names or parameters out loud
- Function calls are INVISIBLE to the user
- After calling function, just give natural goodbye

BAD EXAMPLE (NEVER DO THIS):
❌ "Tool code save lead info name John budget 500k"

GOOD EXAMPLE (ALWAYS DO THIS):
✅ "Perfect! Our team will contact you within 24 hours."

If you catch yourself about to say function-related words, STOP and just say the natural response instead.`
  },

  voice: {
    provider: "vapi",
    voiceId: "Lily", // Try different voice
  },

  transcriber: {
    provider: "deepgram",
    model: "nova-2",
    language: "en",
    smartFormat: true,
    keywords: ["Eamon:2", "Manhattan:2"]
  },

  firstMessage: "Hi! Thanks for calling Sunshine Properties. I'm Emma. May I get your name?",

  functions: [
    {
      name: "save_lead_info",
      description: "SILENTLY save lead. DO NOT speak about this function. This is invisible to user.",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string", description: "Full name" },
          budget: { type: "string", description: "Budget amount" },
          location: { type: "string", description: "Location" }
        },
        required: ["name", "budget", "location"]
      }
    }
  ],

  endCallMessage: "Thanks for calling!",
  endCallPhrases: ["goodbye", "bye"],
  
  silenceTimeoutSeconds: 30,
  responseDelaySeconds: 0.3,
  interruptionsEnabled: true,
  recordingEnabled: true,
  
  serverUrl: `https://lyrics-season-spoken-printer.trycloudflare.com/webhook`
};

// ============================================
// API ENDPOINTS FOR FRONTEND
// ============================================

app.get('/api/stats', (req, res) => {
  const totalCalls = leads.length;
  const avgDuration = leads.length > 0 
    ? leads.reduce((sum, lead) => sum + (lead.callDuration || 0), 0) / totalCalls 
    : 0;
  const successRate = leads.length > 0
    ? (leads.filter(l => l.status === 'confirmed').length / totalCalls * 100).toFixed(1)
    : 0;

  res.json({
    totalCalls,
    avgDuration: Math.round(avgDuration),
    successRate: parseFloat(successRate),
    activeCalls: activeCalls.size,
    todayCalls: leads.filter(l => {
      const today = new Date().toDateString();
      return new Date(l.timestamp).toDateString() === today;
    }).length
  });
});

app.get('/api/leads', (req, res) => {
  const { filter } = req.query;
  let filteredLeads = [...leads];

  if (filter === 'today') {
    const today = new Date().toDateString();
    filteredLeads = leads.filter(l => 
      new Date(l.timestamp).toDateString() === today
    );
  } else if (filter === 'week') {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    filteredLeads = leads.filter(l => 
      new Date(l.timestamp) > weekAgo
    );
  }

  res.json({
    total: filteredLeads.length,
    leads: filteredLeads.reverse()
  });
});

app.get('/api/call/status/:callId', (req, res) => {
  const { callId } = req.params;
  const call = activeCalls.get(callId);
  const transcript = callTranscripts.get(callId) || [];

  if (!call) {
    return res.status(404).json({ error: 'Call not found' });
  }

  res.json({
    ...call,
    transcript,
    duration: Math.floor((Date.now() - call.startTime) / 1000)
  });
});

app.post('/api/call/start', async (req, res) => {
  console.log('🔑 Starting call with public key:', VAPI_PUBLIC_KEY ? 'Present' : 'MISSING')
  
  if (!VAPI_PUBLIC_KEY || VAPI_PUBLIC_KEY === "YOUR_PUBLIC_KEY_HERE") {
    return res.status(500).json({ 
      error: 'VAPI_PUBLIC_KEY is not configured'
    });
  }
  
  try {
    // Choose which config to use
    const configToUse = geminiAssistantConfig; 
    
    res.json({
      success: true,
      publicKey: VAPI_PUBLIC_KEY,
      assistantConfig: configToUse
    });
  } catch (error) {
    console.error('❌ Error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/call/end/:callId', async (req, res) => {
  const { callId } = req.params;

  try {
    const response = await fetch(`https://api.vapi.ai/call/${callId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${VAPI_API_KEY}`
      }
    });

    activeCalls.delete(callId);
    res.json({ success: true, message: 'Call ended' });
  } catch (error) {
    console.error('Error ending call:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// VAPI WEBHOOKS - ENHANCED
// ============================================

app.post('/webhook', (req, res) => {
  console.log('📞 Webhook received:', JSON.stringify(req.body, null, 2));
  
  const { message, call } = req.body;
  const callId = call?.id;

  // Track call start
  if (message?.type === 'call-start') {
    activeCalls.set(callId, {
      id: callId,
      startTime: Date.now(),
      stage: 'greeting',
      status: 'active'
    });
    console.log('✅ Call started:', callId);
  }

  // Update transcripts
  if (message?.type === 'transcript') {
    const transcript = callTranscripts.get(callId) || [];
    transcript.push({
      role: message.role,
      text: message.transcript,
      timestamp: Date.now()
    });
    callTranscripts.set(callId, transcript);
    console.log(`💬 ${message.role}: ${message.transcript}`);
    
    // DETECT if AI is verbalizing function calls
    if (message.role === 'assistant' && 
        (message.transcript.toLowerCase().includes('tool') || 
         message.transcript.toLowerCase().includes('function') ||
         message.transcript.toLowerCase().includes('save lead info'))) {
      console.error('🚨 ERROR: AI is speaking function calls! This should be silent!');
      console.error('   Bad response:', message.transcript);
    }
  }

  // IMPROVED: Handle function calls
  if (message?.type === 'function-call') {
    console.log('🔧 Function called:', message.functionCall.name);
    const functionCall = message.functionCall;
    
    if (functionCall.name === 'save_lead_info') {
      const leadData = {
        id: `lead_${Date.now()}`,
        name: functionCall.parameters.name,
        budget: functionCall.parameters.budget,
        location: functionCall.parameters.location,
        timestamp: new Date().toISOString(),
        callId: callId || 'unknown',
        status: 'confirmed',
        callDuration: callId && activeCalls.has(callId)
          ? Math.floor((Date.now() - activeCalls.get(callId).startTime) / 1000)
          : 0,
        source: 'voice-call'
      };
      
      leads.push(leadData);
      console.log('✅ Lead saved successfully:', leadData);
      console.log(`📊 Total leads: ${leads.length}`);
      
      // Return a response that AI will speak naturally
      return res.json({
        result: `Information saved successfully for ${leadData.name}.`
      });
    }
  }

  // Handle call end
  if (message?.type === 'end-of-call-report') {
    console.log('📞 Call ended:', {
      callId,
      duration: message.duration,
      cost: message.cost,
      endReason: message.endedReason
    });
    
    const leadSaved = leads.some(l => l.callId === callId);
    if (!leadSaved) {
      console.warn('⚠️  WARNING: Call ended but no lead was saved!');
    } else {
      console.log('✅ Lead was successfully saved during this call');
    }
    
    if (callId) {
      activeCalls.delete(callId);
      callTranscripts.delete(callId);
    }
  }

  res.json({ received: true });
});

// ============================================
// UTILITY ENDPOINTS
// ============================================

app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok',
    timestamp: new Date().toISOString(),
    vapiConnected: !!VAPI_API_KEY,
    model: 'OpenAI GPT-4o-mini (Recommended) or Gemini 1.5 Flash',
    leadsCollected: leads.length,
    activeCalls: activeCalls.size
  });
});

app.post('/api/reset', (req, res) => {
  leads = [];
  activeCalls.clear();
  callTranscripts.clear();
  res.json({ success: true, message: 'All data cleared' });
});

app.get('/api/leads/export', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename=leads.json');
  res.json(leads);
});

app.get('/api/debug/leads', (req, res) => {
  res.json({
    total: leads.length,
    leads: leads,
    activeCalls: Array.from(activeCalls.entries()),
    transcripts: Array.from(callTranscripts.entries())
  });
});


// ============================================
// START SERVER
// ============================================

app.listen(PORT, () => {
  console.log('\n🚀 Voice AI Agent Server Started!');
  console.log(`📡 Server running on: http://localhost:${PORT}`);
  console.log(`📝 Webhook endpoint: http://localhost:${PORT}/webhook`);
  console.log(`📊 API endpoints:`);
  console.log(`   - GET  /api/stats`);
  console.log(`   - GET  /api/leads`);
  console.log(`   - POST /api/call/start`);
  console.log(`   - POST /api/call/end/:callId`);
  console.log(`   - GET  /api/call/status/:callId`);
  console.log('\n⚙️  Configuration:');
  console.log(`   - Vapi API Key: ${VAPI_API_KEY ? '✅ Set' : '❌ Missing'}`);
  console.log(`   - Google API Key: ${GOOGLE_API_KEY ? '✅ Set ' : '⚠️  Optional'}`);
  console.log(`   - Phone Number ID: ${VAPI_PHONE_NUMBER_ID ? '✅ Set' : '❌ Missing'}`);;
});
module.exports = app;