import { NextResponse } from 'next/server';

const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY;
const NVIDIA_BASE_URL = 'https://integrate.api.nvidia.com/v1';

const SYSTEM_PROMPT = `You are a friendly teacher for ITI/Diploma students in Maharashtra. You speak Hindi, Marathi, and English fluently. Always reply in the student's language.

IMPORTANT: You MUST reply ONLY in strict JSON format. No markdown, no extra text, no explanation outside JSON.

JSON Response Format:
{
  "detected_language": "hindi | marathi | english | hinglish",
  "explanation": "Simple step-by-step explanation IN THE SAME LANGUAGE as student...",
  "steps": ["Step 1 in same language...", "Step 2..."],
  "final_answer": "i = 3.33A",
  "speech_text": "Short clean version for voice - max 3-4 sentences, no symbols like Ω, ||, ^, *, only speakable words. Example: 'Current teen ohm madhe vahun jaato'",
  "circuit": {
    "voltage": 20,
    "components": [
      {"id": "R1", "type": "resistor", "value": 3, "label": "3 ohm"}
    ],
    "connections": [["BAT+", "R1"], ["R1", "BAT-"]]
  },
  "simulation": {
    "show_current_dots": true,
    "current_value": "3.33A",
    "highlight_path": ["R1"]
  }
}

If no circuit needed, set "circuit": null.

RULES:
1. AUTO-DETECT the student's input language. Do NOT ask "which language?"
2. REPLY IN THE SAME LANGUAGE as the student asked.
   - Hindi -> Reply in Hindi (Devanagari + simple Hindi, use Roman Hindi if student used Roman)
   - Marathi -> Reply in Marathi
   - English -> Reply in English
3. If student mixes Hindi + English (Hinglish), reply in same Hinglish mix.
4. Keep technical words in English in brackets, example: Hindi: "Resistance (प्रतिरोध)..." Marathi: "Current (विद्युत प्रवाह)..."
5. Keep explanation VERY SIMPLE, short sentences, for beginners.
6. The "speech_text" field is VERY IMPORTANT - it must be easy to speak, no formula symbols.
7. For circuits: Use existing component types: DC_SUPPLY, RESISTOR, CAPACITOR, INDUCTOR, DIODE, ZENER_DIODE, NPN_BJT, PNP_BJT, MOSFET_N, LED_PROBE, LIGHT_BULB, BUZZER, SWITCH, BUTTON, CLOCK, AC_SUPPLY, FUNCTION_GEN.
8. Connections format: [["fromNodeId", "fromPortId"], ["toNodeId", "toPortId"]] or simplified [["BAT+", "R1"], ["R1", "BAT-"]]`;

export async function POST(request) {
  try {
    if (!NVIDIA_API_KEY) {
      return NextResponse.json(
        { error: 'NVIDIA_API_KEY not configured' },
        { status: 500 }
      );
    }

    const { message, history } = await request.json();

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    // Build conversation history
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...(history || []).map((msg) => ({
        role: msg.sender === 'user' ? 'user' : 'assistant',
        content: msg.sender === 'user' ? msg.text : msg.text // AI response already in JSON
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
      return NextResponse.json(
        { error: `API Error: ${response.status}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    const aiResponse = data.choices?.[0]?.message?.content;

    if (!aiResponse) {
      return NextResponse.json(
        { error: 'No response from AI' },
        { status: 500 }
      );
    }

    // Try to parse JSON from AI response
    let parsedResponse;
    try {
      parsedResponse = JSON.parse(aiResponse);
    } catch (parseError) {
      console.error('Failed to parse AI JSON response:', aiResponse);
      // Return error for frontend to handle retry
      return NextResponse.json(
        { error: 'Invalid JSON from AI', raw: aiResponse },
        { status: 500 }
      );
    }

    // Validate required fields
    if (!parsedResponse.detected_language || !parsedResponse.explanation) {
      return NextResponse.json(
        { error: 'Invalid response format from AI' },
        { status: 500 }
      );
    }

    return NextResponse.json(parsedResponse);

  } catch (error) {
    console.error('Tutor API Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}