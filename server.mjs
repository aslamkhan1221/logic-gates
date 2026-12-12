import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY;
const NVIDIA_BASE_URL = 'https://integrate.api.nvidia.com/v1';

// Load circuit templates from JSON
let CIRCUIT_TEMPLATES: any[] = [];
try {
  const templatePath = path.resolve('./src/config/circuitTemplates.json');
  const templateFile = fs.readFileSync(templatePath, 'utf-8');
  const parsed = JSON.parse(templateFile);
  CIRCUIT_TEMPLATES = parsed.templates || [];
  console.log(`Loaded ${CIRCUIT_TEMPLATES.length} circuit templates`);
} catch (e) {
  console.warn('Could not load circuit templates:', e);
}

// Load system prompt from config file
const promptPath = path.resolve('./src/config/aiTutorSystemPrompt.ts');
let SYSTEM_PROMPT = '';
try {
  const promptFile = fs.readFileSync(promptPath, 'utf-8');
  const match = promptFile.match(/export const AI_TUTOR_SYSTEM_PROMPT = `([\s\S]*?)`;/);
  if (match) {
    SYSTEM_PROMPT = match[1];
  } else {
    throw new Error('Could not extract SYSTEM_PROMPT');
  }
} catch (e) {
  console.warn('Could not load system prompt from config, using fallback');
  SYSTEM_PROMPT = `You are a friendly teacher for ITI/Diploma students in Maharashtra. You speak Hindi, Marathi, and English fluently. Always reply in the student's language. IMPORTANT: You MUST reply ONLY in strict JSON format. Use exact component types: DC_SUPPLY, RESISTOR, CAPACITOR, INDUCTOR, DIODE, ZENER_DIODE, NPN_BJT, PNP_BJT, MOSFET_N, LED_PROBE, LIGHT_BULB, BUZZER, SWITCH, BUTTON, CLOCK, AC_SUPPLY, FUNCTION_GEN, OP_AMP, TIMER_555. Connections format: {"fromNodeId": "...", "fromPortId": "...", "toNodeId": "...", "toPortId": "..."}.`;
}

// Find matching template for user query
function findMatchingTemplate(query: string) {
  const lowerQuery = query.toLowerCase();
  for (const template of CIRCUIT_TEMPLATES) {
    for (const keyword of template.keywords) {
      if (lowerQuery.includes(keyword.toLowerCase())) {
        return template;
      }
    }
  }
  return null;
}

// Enhance AI response with template if circuit is missing or invalid
function enhanceWithTemplate(aiResponse: any, userQuery: string) {
  // If AI didn't provide a circuit or circuit is empty, try template
  if (!aiResponse.circuit || !aiResponse.circuit.components || aiResponse.circuit.components.length === 0) {
    const template = findMatchingTemplate(userQuery);
    if (template) {
      console.log(`Using template: ${template.name} for query: ${userQuery}`);
      const voltageComp = template.components.find(c => c.type === 'DC_SUPPLY' || c.type === 'AC_SUPPLY');
      const voltage = voltageComp?.state?.voltageDc || voltageComp?.state?.voltageAcRms || 12;
      aiResponse.circuit = {
        voltage,
        components: template.components.map(c => ({
          id: c.id,
          type: c.type,
          value: c.value || 0,
          label: c.label,
          ...c.state
        })),
        connections: template.connections
      };
      aiResponse.simulation = {
        show_current_dots: true,
        current_value: aiResponse.final_answer || 'varies',
        highlight_path: template.components.map(c => c.id)
      };
    }
  }
  return aiResponse;
}

app.post('/api/tutor', async (req, res) => {
  try {
    if (!NVIDIA_API_KEY) {
      return res.status(500).json({ error: 'NVIDIA_API_KEY not configured on server' });
    }

    const { message, history } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Build conversation history
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...(history || []).map((msg) => ({
        role: msg.sender === 'user' ? 'user' : 'assistant',
        content: msg.sender === 'user' ? msg.text : msg.jsonResponse ? JSON.stringify(msg.jsonResponse) : msg.text
      })),
      { role: 'user', content: message }
    ];

    const response = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${NVIDIA_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'nvidia/nemotron-3-ultra-550b-a55b',
        messages,
        temperature: 0.3,
        max_tokens: 2048,
        response_format: { type: 'json_object' }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('NVIDIA API Error:', response.status, errorText);
      
      // Handle rate limit / quota exceeded
      if (response.status === 429) {
        return res.status(429).json({ 
          error: 'Rate limit exceeded. Please wait a moment before asking again.',
          retryAfter: response.headers.get('retry-after') || 60,
          type: 'RATE_LIMIT'
        });
      }
      
      // Handle quota/billing errors (common NVIDIA API error codes)
      if (response.status === 402 || response.status === 403) {
        return res.status(response.status).json({ 
          error: 'API quota exceeded or billing issue. Please check your NVIDIA account.',
          type: 'QUOTA_EXCEEDED'
        });
      }
      
      return res.status(response.status).json({ error: `API Error: ${response.status}` });
    }

    const data = await response.json();
    const aiResponse = data.choices?.[0]?.message?.content;

    if (!aiResponse) {
      return res.status(500).json({ error: 'No response from AI' });
    }

    // Try to parse JSON from AI response
    let parsedResponse;
    try {
      parsedResponse = JSON.parse(aiResponse);
    } catch (parseError) {
      console.error('Failed to parse AI JSON response:', aiResponse);
      return res.status(500).json({ error: 'Invalid JSON from AI', raw: aiResponse });
    }

    // Validate required fields
    if (!parsedResponse.detected_language || !parsedResponse.explanation) {
      return res.status(500).json({ error: 'Invalid response format from AI' });
    }

    // Enhance with template if needed
    parsedResponse = enhanceWithTemplate(parsedResponse, message);

    res.json(parsedResponse);

  } catch (error) {
    console.error('Tutor API Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.listen(PORT, () => {
  console.log(`AI Tutor API server running on http://localhost:${PORT}`);
});