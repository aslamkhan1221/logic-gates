import { SYSTEM_PROMPT, CIRCUIT_TEMPLATES } from '../src/config/apiConfig.js';

const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY;
const NVIDIA_BASE_URL = 'https://integrate.api.nvidia.com/v1';

function findMatchingTemplate(query) {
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

function enhanceWithTemplate(aiResponse, userQuery) {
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

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    if (!NVIDIA_API_KEY) {
      return res.status(500).json({ error: 'NVIDIA_API_KEY not configured on server' });
    }

    const { message, history } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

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
      
      if (response.status === 429) {
        return res.status(429).json({ 
          error: 'Rate limit exceeded. Please wait a moment before asking again.',
          retryAfter: response.headers.get('retry-after') || 60,
          type: 'RATE_LIMIT'
        });
      }
      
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

    let parsedResponse;
    try {
      parsedResponse = JSON.parse(aiResponse);
    } catch (parseError) {
      console.error('Failed to parse AI JSON response:', aiResponse);
      return res.status(500).json({ error: 'Invalid JSON from AI', raw: aiResponse });
    }

    if (!parsedResponse.detected_language || !parsedResponse.explanation) {
      return res.status(500).json({ error: 'Invalid response format from AI' });
    }

    parsedResponse = enhanceWithTemplate(parsedResponse, message);

    res.json(parsedResponse);

  } catch (error) {
    console.error('Tutor API Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}