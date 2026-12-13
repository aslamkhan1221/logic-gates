import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Send,
  X,
  Loader2,
  Sparkles,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Zap,
  Settings,
  AlertCircle,
  Trash2,
  Save,
  Share2,
  Brain,
  Square,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { WireRenderer, getPortAbsoluteCoords } from '../WireRenderer';
import { GateNode } from '../GateNode';
import { propagateCircuit } from '../../engine/CircuitEvaluator';
import { createDefaultPortsForNode, COMPONENT_METADATA } from '../../engine/GateLogic';
import type { CircuitNode, Wire, NodeType, CircuitData } from '../../types/logic';
import { EXAMPLE_QUESTIONS } from '../../config/aiTutorSystemPrompt';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  jsonResponse?: AITutorResponse;
  isVoice?: boolean;
}

interface StepDetail {
  text: string;
  highlight_path: string[];
  current_value: string;
}

interface AITutorResponse {
  detected_language: 'hindi' | 'marathi' | 'english' | 'hinglish';
  explanation: string;
  steps: StepDetail[] | string[];
  final_answer: string;
  speech_text: string;
  circuit: CircuitData | null;
  simulation: {
    show_current_dots: boolean;
    current_value: string;
    highlight_path: string[];
  };
}

interface CurrentDot {
  id: string;
  progress: number;
  wireId: string;
  speed: number;
}

const LANGUAGE_CONFIG = {
  english: { label: 'English', short: 'EN', speechLang: 'en-IN', flag: '🇺🇸' },
  hindi: { label: 'हिंदी', short: 'हि', speechLang: 'hi-IN', flag: '🇮🇳' },
  marathi: { label: 'मराठी', short: 'मर', speechLang: 'mr-IN', flag: '🇮🇳' },
  hinglish: { label: 'Hinglish', short: 'Hn', speechLang: 'hi-IN', flag: '🇮🇳' },
};

declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

export const AICircuitTutor: React.FC = () => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [inputQuery, setInputQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      sender: 'ai',
      text: '🤖 **AI Circuit Tutor Ready!**\n\nAsk me anything about circuits in **English, Hindi, or Marathi** (type or speak!).\n\n**Examples:**\n• "Find current in 10 ohm resistor with 20V battery"\n• "Series circuit me current kaise nikale?"\n• "मराठीत सांगा: ५ ओह्मचा प्रतिरोध आणि १० व्होल्टचा बैटरी आहे"\n\nI will explain step-by-step, build the circuit live, and animate current flow! ⚡',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [circuitData, setCircuitData] = useState<CircuitData>({ version: 1, nodes: [], wires: [] });
  const [simulationState, setSimulationState] = useState<{
    show_current_dots: boolean;
    current_value: string;
    highlight_path: string[];
  }>({ show_current_dots: false, current_value: '', highlight_path: [] });
  const [currentDots, setCurrentDots] = useState<CurrentDot[]>([]);
  const [selectedLanguage, setSelectedLanguage] = useState<'auto' | 'english' | 'hindi' | 'marathi'>('auto');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [speechRecognition, setSpeechRecognition] = useState<any>(null);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [speechRate] = useState<number>(0.8);
  const [speechPitch] = useState<number>(1);
  const [teacherMode, setTeacherMode] = useState<'beginner' | 'advanced'>('beginner');
  const [showExampleQuestions, setShowExampleQuestions] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(-1);
  const [stepDetails, setStepDetails] = useState<StepDetail[]>([]);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const simulationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastUserVoiceRef = useRef<boolean>(false);

  const nodesRef = useRef(circuitData.nodes);
  const wiresRef = useRef(circuitData.wires);
  nodesRef.current = circuitData.nodes;
  wiresRef.current = circuitData.wires;

  useEffect(() => {
    if (isOpen) chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;
        setSpeechRecognition(recognition);

        recognition.onstart = () => setIsListening(true);
        recognition.onend = () => setIsListening(false);
        recognition.onerror = (event: any) => {
          console.error('Speech recognition error:', event.error);
          setIsListening(false);
          if (event.error !== 'no-speech' && event.error !== 'aborted') {
            setErrorMessage(event.error === 'not-allowed' 
              ? 'Microphone permission denied. Please allow microphone access.' 
              : 'Voice input failed. Please try typing.');
          }
        };
        recognition.onresult = (event: any) => {
          const transcript = Array.from(event.results)
            .map((result: any) => result[0].transcript)
            .join('');
          setInputQuery(transcript);
        };
      } else {
        setErrorMessage('Your browser does not support voice input. Please type your question.');
      }
    }
    return () => {
      if (speechRecognition) {
        speechRecognition.abort();
      }
    };
  }, []);

  useEffect(() => {
    if (simulationState.show_current_dots && circuitData.wires.length > 0) {
      startCurrentAnimation();
    } else {
      stopCurrentAnimation();
    }
    return () => stopCurrentAnimation();
  }, [simulationState.show_current_dots, circuitData.wires.length]);

  const startCurrentAnimation = () => {
    stopCurrentAnimation();
    const wires = circuitData.wires.filter(w => 
      simulationState.highlight_path.length === 0 || 
      simulationState.highlight_path.some(id => w.fromNodeId === id || w.toNodeId === id)
    );
    if (wires.length === 0) return;

    const dots: CurrentDot[] = wires.map((wire, i) => ({
      id: `dot_${wire.id}_${Date.now()}`,
      progress: (i * 0.3) % 1,
      wireId: wire.id,
      speed: 0.002 + Math.random() * 0.001,
    }));
    setCurrentDots(dots);

    simulationIntervalRef.current = window.setInterval(() => {
      setCurrentDots(prev => prev.map(dot => ({
        ...dot,
        progress: (dot.progress + dot.speed) % 1,
      })));
    }, 16);
  };

  const stopCurrentAnimation = () => {
    if (simulationIntervalRef.current) {
      clearInterval(simulationIntervalRef.current);
      simulationIntervalRef.current = null;
    }
    setCurrentDots([]);
  };

  const speakText = useCallback((text: string, lang: string) => {
    if (!voiceEnabled || !text.trim()) return;
    
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = speechRate;
      utterance.pitch = speechPitch;
      utterance.volume = 1;
      
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      
      window.speechSynthesis.speak(utterance);
    }
  }, [voiceEnabled, speechRate, speechPitch]);

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const goToStep = (index: number) => {
    if (index < 0 || index >= stepDetails.length) return;
    setCurrentStepIndex(index);
    const step = stepDetails[index];
    if (step) {
      setSimulationState(prev => ({
        ...prev,
        highlight_path: step.highlight_path,
        current_value: step.current_value || prev.current_value
      }));
    }
  };

  const speakStep = (index: number) => {
    if (index < 0 || index >= stepDetails.length) return;
    const step = stepDetails[index];
    if (step) {
      const lang = messages[messages.length - 1]?.jsonResponse?.detected_language || 'english';
      speakText(step.text, getSpeechLang(lang));
    }
  };

  const detectLanguage = (text: string): 'english' | 'hindi' | 'marathi' | 'hinglish' => {
    const devanagari = /[\u0900-\u097F]/.test(text);
    
    const hindiWords = /\b(hai|kya|kaise|kitna|mein|aur|se|ko|ka|ki|ke|kar|karna|hoga|milega|batao|samjhao|circuit|current|voltage|resistance|ohm|volt|ampere|battery|resistor|series|parallel)\b/i;
    const marathiWords = /\b(ahe|kay|kasa|kiti|madhe|ani|la|kade|cha|chi|che|kara|karnar|milnar|sanga|samjha|circuit|current|voltage|resistance|ohm|volt|ampere|battery|resistor|series|parallel)\b/i;
    const englishWords = /\b(what|how|find|calculate|explain|circuit|current|voltage|resistance|ohm|volt|ampere|battery|resistor|series|parallel|the|is|in|with|and|or|to|of|a|an)\b/i;

    const hasHindi = hindiWords.test(text.toLowerCase());
    const hasMarathi = marathiWords.test(text.toLowerCase());
    const hasEnglish = englishWords.test(text.toLowerCase());

    if (devanagari && hasMarathi) return 'marathi';
    if (devanagari && hasHindi) return 'hindi';
    if (devanagari) return 'hindi';
    if (hasHindi && hasEnglish) return 'hinglish';
    if (hasHindi) return 'hindi';
    if (hasMarathi) return 'marathi';
    return 'english';
  };

  const getLanguageFromResponse = (detected: string): 'english' | 'hindi' | 'marathi' | 'hinglish' => {
    return detected as any;
  };

  const getSpeechLang = (lang: string): string => {
    return LANGUAGE_CONFIG[lang as keyof typeof LANGUAGE_CONFIG]?.speechLang || 'en-IN';
  };

  const callTutorAPI = async (message: string, history: ChatMessage[]): Promise<{data: AITutorResponse | null, error: {type: string, message: string, retryAfter?: number} | null}> => {
    try {
      // Use Express server in development, relative path in production (Vercel)
      const apiBase = import.meta.env.DEV ? 'http://localhost:3001' : '';
      const response = await fetch(`${apiBase}/api/tutor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          history: history.slice(-6).map(m => ({
            sender: m.sender,
            text: m.sender === 'user' ? m.text : m.jsonResponse ? JSON.stringify(m.jsonResponse) : m.text
          }))
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        return { 
          data: null, 
          error: { 
            type: error.type || 'API_ERROR', 
            message: error.error || `API Error: ${response.status}`,
            retryAfter: error.retryAfter
          } 
        };
      }

      const data = await response.json();
      return { data, error: null };
    } catch (error) {
      console.error('Tutor API error:', error);
      return { 
        data: null, 
        error: { type: 'NETWORK_ERROR', message: 'Network error. Please check your connection.' } 
      };
    }
  };

  const parseCircuitFromAI = (circuit: any): CircuitData | null => {
    if (!circuit || !circuit.components) return null;

    const nodes: CircuitNode[] = [];
    const wires: Wire[] = [];
    let nodeIndex = 0;

    const addNode = (comp: any) => {
      const meta = COMPONENT_METADATA.find(m => m.type === comp.type.toUpperCase());
      if (!meta) {
        console.warn(`Unknown component type: ${comp.type}`);
        return null;
      }
      
      const id = comp.id || `${comp.type}_${Date.now()}_${nodeIndex++}`;
      const ports = createDefaultPortsForNode(comp.type as NodeType);
      
      // Build state from AI response properties
      const state: any = { value: 0 };
      if (comp.voltageDc !== undefined) state.voltageDc = comp.voltageDc;
      if (comp.voltageAcRms !== undefined) state.voltageAcRms = comp.voltageAcRms;
      if (comp.frequency !== undefined) state.frequency = comp.frequency;
      if (comp.resistance !== undefined) state.resistance = comp.resistance;
      if (comp.capacitance !== undefined) state.capacitance = comp.capacitance;
      if (comp.inductance !== undefined) state.inductance = comp.inductance;
      if (comp.vZener !== undefined) state.vZener = comp.vZener;
      if (comp.waveType !== undefined) state.waveType = comp.waveType;
      if (comp.amplitude !== undefined) state.amplitude = comp.amplitude;
      if (comp.offsetV !== undefined) state.offsetV = comp.offsetV;
      if (comp.value !== undefined && comp.type !== 'RESISTOR' && comp.type !== 'CAPACITOR' && comp.type !== 'INDUCTOR') {
        state.value = comp.value;
      }
      
      const node: CircuitNode = {
        id,
        type: comp.type as NodeType,
        label: comp.label || meta.label,
        x: 100 + (nodes.length % 4) * 200,
        y: 100 + Math.floor(nodes.length / 4) * 150,
        width: meta.defaultWidth,
        height: meta.defaultHeight,
        inputs: ports.inputs,
        outputs: ports.outputs,
        state,
      };
      nodes.push(node);
      return node;
    };

    const nodeMap = new Map<string, CircuitNode>();
    circuit.components.forEach((comp: any) => {
      const node = addNode(comp);
      if (node) nodeMap.set(comp.id, node);
    });

    if (circuit.connections) {
      circuit.connections.forEach((conn: any, i: number) => {
        let fromNodeId: string, fromPortId: string, toNodeId: string, toPortId: string;
        
        // New format: {fromNodeId, fromPortId, toNodeId, toPortId}
        if (conn.fromNodeId && conn.fromPortId && conn.toNodeId && conn.toPortId) {
          fromNodeId = conn.fromNodeId;
          fromPortId = conn.fromPortId;
          toNodeId = conn.toNodeId;
          toPortId = conn.toPortId;
        }
        // Old format: [[fromNodeId, fromPortId], [toNodeId, toPortId]]
        else if (Array.isArray(conn[0]) && Array.isArray(conn[1])) {
          [fromNodeId, fromPortId] = conn[0];
          [toNodeId, toPortId] = conn[1];
        }
        // Old format: [fromNodeId, toNodeId]
        else if (typeof conn[0] === 'string' && typeof conn[1] === 'string') {
          fromNodeId = conn[0];
          toNodeId = conn[1];
          const fromNode = nodeMap.get(fromNodeId);
          const toNode = nodeMap.get(toNodeId);
          fromPortId = fromNode?.outputs[0]?.id || 'out_0';
          toPortId = toNode?.inputs[0]?.id || 'in_0';
        } else {
          console.warn('Invalid connection format:', conn);
          return;
        }

        const fromNode = nodeMap.get(fromNodeId);
        const toNode = nodeMap.get(toNodeId);
        
        // Validate ports exist
        const fromPortExists = fromNode?.outputs.some(p => p.id === fromPortId);
        const toPortExists = toNode?.inputs.some(p => p.id === toPortId);
        
        if (fromNode && toNode && fromPortExists && toPortExists) {
          wires.push({
            id: `w_${Date.now()}_${i}`,
            fromNodeId,
            fromPortId,
            toNodeId,
            toPortId,
            signal: 0,
          });
        } else {
          console.warn('Invalid connection - node or port not found:', { fromNodeId, fromPortId, toNodeId, toPortId, fromPortExists, toPortExists });
        }
      });
    }

    const res = propagateCircuit(nodes, wires);
    return { version: 1, nodes: res.nodes, wires: res.wires };
  };

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || inputQuery;
    if (!text.trim() || isLoading) return;

    // Reset step navigation for new question
    setStepDetails([]);
    setCurrentStepIndex(-1);

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isVoice: lastUserVoiceRef.current,
    };

    setMessages(prev => [...prev, userMsg]);
    if (!textToSend) setInputQuery('');
    setIsLoading(true);
    setErrorMessage('');
    lastUserVoiceRef.current = false;

    const trySend = async (attempt: number) => {
      try {
        const result = await callTutorAPI(text.trim(), messages);
        
        if (result.error) {
          throw { ...result.error, isApiError: true };
        }
        
        const aiResponse = result.data;
        
        if (!aiResponse) throw new Error('No response from AI');

        const detectedLang = getLanguageFromResponse(aiResponse.detected_language);
        const speechLang = getSpeechLang(detectedLang);

        let newCircuitData = circuitData;
        let newSimulationState = { show_current_dots: false, current_value: '', highlight_path: [] as string[] };

        if (aiResponse.circuit) {
          console.log('AI Circuit Response:', JSON.stringify(aiResponse.circuit, null, 2));
          const parsedCircuit = parseCircuitFromAI(aiResponse.circuit);
          if (parsedCircuit) {
            console.log('Parsed Circuit:', parsedCircuit.nodes.map(n => ({id: n.id, type: n.type, state: n.state})), parsedCircuit.wires);
            newCircuitData = parsedCircuit;
            newSimulationState = aiResponse.simulation || { show_current_dots: true, current_value: aiResponse.final_answer, highlight_path: [] };
          } else {
            console.warn('Failed to parse circuit from AI response');
          }
        }

        setCircuitData(newCircuitData);
        setSimulationState(newSimulationState);

        // Parse step details for step-by-step navigation
        const parsedSteps: StepDetail[] = Array.isArray(aiResponse.steps) 
          ? aiResponse.steps.map((s: any) => ({
              text: typeof s === 'string' ? s : s.text || '',
              highlight_path: typeof s === 'string' ? [] : (s.highlight_path || []),
              current_value: typeof s === 'string' ? '' : (s.current_value || '')
            }))
          : [];
        
        setStepDetails(parsedSteps);
        setCurrentStepIndex(parsedSteps.length > 0 ? 0 : -1);
        
        // Apply first step simulation if available
        if (parsedSteps.length > 0) {
          setSimulationState(prev => ({
            ...prev,
            highlight_path: parsedSteps[0].highlight_path,
            current_value: parsedSteps[0].current_value || prev.current_value
          }));
        }

        const aiMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: aiResponse.explanation,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          jsonResponse: aiResponse,
        };

        setMessages(prev => [...prev, aiMsg]);
        setIsLoading(false);

        if (userMsg.isVoice || voiceEnabled) {
          setTimeout(() => speakText(aiResponse.speech_text, speechLang), 300);
        }

      } catch (error: any) {
        // Handle API-specific errors
        if (error.isApiError) {
          setIsLoading(false);
          
          if (error.type === 'RATE_LIMIT') {
            const lang = detectLanguage(text);
            const waitTime = error.retryAfter || 60;
            const errorMsg = lang === 'hindi' 
              ? `⏳ दर सीमा पार हो गई। कृपया ${waitTime} सेकंड प्रतीक्षा करें।`
              : lang === 'marathi'
              ? `⏳ दर मर्यादा पार झाली. कृपया ${waitTime} सेकंद थांबा.`
              : `⏳ Rate limit exceeded. Please wait ${waitTime} seconds before asking again.`;
            setErrorMessage(errorMsg);
            
            const aiMsg: ChatMessage = {
              id: (Date.now() + 1).toString(),
              sender: 'ai',
              text: errorMsg,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            };
            setMessages(prev => [...prev, aiMsg]);
            
            // Auto-retry after wait time
            setTimeout(() => {
              setErrorMessage('');
              trySend(attempt);
            }, Math.min(waitTime * 1000, 60000));
            return;
          }
          
          if (error.type === 'QUOTA_EXCEEDED') {
            const lang = detectLanguage(text);
            const errorMsg = lang === 'hindi' 
              ? '❌ API कोटा समाप्त हो गया। कृपया अपने NVIDIA खाते की जांच करें।'
              : lang === 'marathi'
              ? '❌ API कोटा संपले आहे. कृपया तुमचा NVIDIA खाता तपासा.'
              : '❌ API quota exceeded. Please check your NVIDIA account billing.';
            setErrorMessage(errorMsg);
            
            const aiMsg: ChatMessage = {
              id: (Date.now() + 1).toString(),
              sender: 'ai',
              text: errorMsg + '\n\n💡 You can still use the circuit simulator manually from the component palette.',
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            };
            setMessages(prev => [...prev, aiMsg]);
            return;
          }
        }
        
        // Generic error handling
        if (attempt < 1 && error.message?.includes('Invalid JSON')) {
          await trySend(attempt + 1);
        } else {
          setIsLoading(false);
          const lang = detectLanguage(text);
          const errorMsg = lang === 'hindi' 
            ? '❌ AI से बात करने में समस्या आई। कृपया फिर से कोशिश करें।'
            : lang === 'marathi'
            ? '❌ AIशी बोलताना त्रुटी आली। कृपया पुन्हा प्रयत्न करा।'
            : '❌ Failed to connect to AI Tutor. Please try again.';
          setErrorMessage(errorMsg);
          
          const aiMsg: ChatMessage = {
            id: (Date.now() + 1).toString(),
            sender: 'ai',
            text: errorMsg,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          };
          setMessages(prev => [...prev, aiMsg]);
        }
      }
    };

    await trySend(0);
  };

  const handleVoiceInput = () => {
    if (!speechRecognition) {
      setErrorMessage('Your browser does not support voice input. Please type your question.');
      return;
    }

    const langMap = {
      english: 'en-IN',
      hindi: 'hi-IN',
      marathi: 'mr-IN',
      auto: 'en-IN',
    };
    
    const lang = selectedLanguage === 'auto' ? 'en-IN' : langMap[selectedLanguage];
    speechRecognition.lang = lang;
    
    try {
      speechRecognition.start();
      lastUserVoiceRef.current = true;
    } catch (e) {
      console.error('Speech recognition start error:', e);
    }
  };

  const handleExampleClick = (question: string) => {
    handleSend(question);
  };

  const handleClearChat = () => {
    setMessages([messages[0]]);
    setCircuitData({ version: 1, nodes: [], wires: [] });
    setSimulationState({ show_current_dots: false, current_value: '', highlight_path: [] });
    setStepDetails([]);
    setCurrentStepIndex(-1);
    stopSpeaking();
  };

  const handleSaveCircuit = () => {
    if (circuitData.nodes.length === 0) return;
    const dataStr = JSON.stringify(circuitData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `circuit_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShareCircuit = () => {
    if (circuitData.nodes.length === 0) return;
    const dataStr = JSON.stringify(circuitData);
    const encoded = btoa(dataStr);
    const url = `${window.location.origin}/simulator?circuit=${encoded}`;
    navigator.clipboard.writeText(url);
    addToast('success', 'Circuit link copied to clipboard!');
  };

  const addToast = (type: 'success' | 'error' | 'info', text: string) => {
    const id = Date.now().toString() + Math.random();
    const toast = document.createElement('div');
    toast.id = id;
    toast.style.cssText = `
      position: fixed; bottom: 100px; right: 24px; z-index: 99999;
      padding: 12px 20px; border-radius: 12px; font-size: 0.85rem; font-weight: 600;
      background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
      color: white; box-shadow: 0 4px 20px rgba(0,0,0,0.3); animation: slideIn 0.3s ease;
    `;
    toast.textContent = text;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => document.getElementById(id)?.remove(), 300);
    }, 3000);
  };

  const renderCurrentDots = () => {
    if (!simulationState.show_current_dots || currentDots.length === 0) return null;
    
    return (
      <svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 10 }}>
        {currentDots.map(dot => {
          const wire = wiresRef.current.find(w => w.id === dot.wireId);
          if (!wire) return null;
          
          const fromNode = nodesRef.current.find(n => n.id === wire.fromNodeId);
          const toNode = nodesRef.current.find(n => n.id === wire.toNodeId);
          if (!fromNode || !toNode) return null;

          const fromPort = fromNode.outputs.find(p => p.id === wire.fromPortId);
          const toPort = toNode.inputs.find(p => p.id === wire.toPortId);
          if (!fromPort || !toPort) return null;

          const startX = fromNode.x + (fromNode.width * fromPort.relativeX) / 100;
          const startY = fromNode.y + (fromNode.height * fromPort.relativeY) / 100;
          const endX = toNode.x + (toNode.width * toPort.relativeX) / 100;
          const endY = toNode.y + (toNode.height * toPort.relativeY) / 100;

          const midX = startX + (endX - startX) * 0.5;
          const midY = startY + (endY - startY) * 0.5 + 20 * Math.sin(dot.progress * Math.PI);

          const currX = startX + (midX - startX) * (dot.progress < 0.5 ? dot.progress * 2 : 1) + (midX - endX) * (dot.progress > 0.5 ? (dot.progress - 0.5) * 2 : 0);
          const currY = startY + (midY - startY) * (dot.progress < 0.5 ? dot.progress * 2 : 1) + (midY - endY) * (dot.progress > 0.5 ? (dot.progress - 0.5) * 2 : 0);

          const highlight = simulationState.highlight_path.some(id => wire.fromNodeId === id || wire.toNodeId === id);
          
          return (
            <g key={dot.id}>
              <circle
                cx={currX}
                cy={currY}
                r={highlight ? 6 : 4}
                fill={highlight ? '#fbbf24' : '#38bdf8'}
                opacity={0.9}
                filter="url(#glow)"
              />
              {highlight && simulationState.current_value && (
                <text
                  x={currX}
                  y={currY - 12}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="bold"
                  fill="#fbbf24"
                  stroke="#0f172a"
                  strokeWidth="3"
                  paintOrder="stroke"
                >
                  {simulationState.current_value}
                </text>
              )}
            </g>
          );
        })}
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="2" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
      </svg>
    );
  };

  const controlBtnStyle: React.CSSProperties = {
    width: 32, height: 32, borderRadius: 8,
    background: 'rgba(15,23,42,0.9)', color: '#38bdf8', fontWeight: 700,
    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
    boxShadow: '0 2px 8px rgba(0,0,0,0.3)', backdropFilter: 'blur(8px)',
    border: '1px solid rgba(56,189,248,0.2)',
  };

  const simBtnStyle: React.CSSProperties = {
    padding: '6px 12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.15)',
    background: 'rgba(255,255,255,0.08)', color: '#e2e8f0', fontSize: '0.7rem', fontWeight: 700,
    cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px',
    transition: 'all 0.2s',
  };

  const CanvasView = () => {
    const [zoom, setZoom] = useState(1);
    const [pan, setPan] = useState({ x: 300, y: 100 });
    const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>([]);
    const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
    const [draftWire, setDraftWire] = useState<{
      fromNodeId: string;
      fromPortId: string;
      currentX: number;
      currentY: number;
    } | null>(null);
    const [hoveredPort, setHoveredPort] = useState<{ nodeId: string; portId: string; isOutput: boolean } | null>(null);

    const handleAddWire = (fromNodeId: string, fromPortId: string, toNodeId: string, toPortId: string) => {
      const exists = circuitData.wires.some(
        w => w.fromNodeId === fromNodeId && w.fromPortId === fromPortId && w.toNodeId === toNodeId && w.toPortId === toPortId
      );
      if (exists) return;
      const newWire: Wire = {
        id: `w_${Date.now()}`,
        fromNodeId, fromPortId, toNodeId, toPortId, signal: 0,
      };
      const res = propagateCircuit(circuitData.nodes, [...circuitData.wires, newWire]);
      setCircuitData({ ...circuitData, nodes: res.nodes, wires: res.wires });
    };

    const handleDeleteWire = (wireId: string) => {
      const nextWires = circuitData.wires.filter(w => w.id !== wireId);
      const res = propagateCircuit(circuitData.nodes, nextWires);
      setCircuitData({ ...circuitData, nodes: res.nodes, wires: res.wires });
    };

    const handleSelectNode = (nodeId: string | null, multiSelect: boolean) => {
      if (nodeId === null) { setSelectedNodeIds([]); return; }
      if (multiSelect) {
        setSelectedNodeIds(prev => prev.includes(nodeId) ? prev.filter(id => id !== nodeId) : [...prev, nodeId]);
      } else {
        setSelectedNodeIds([nodeId]);
      }
      setSelectedWireId(null);
    };

    const handleNodeMouseDown = (nodeId: string, e: React.MouseEvent | React.TouchEvent) => {
      e.stopPropagation();
      const isMultiKey = 'shiftKey' in e ? e.shiftKey || e.ctrlKey || e.metaKey : false;
      if (!selectedNodeIds.includes(nodeId)) {
        handleSelectNode(nodeId, isMultiKey);
      }
    };

    const handleStartWire = (nodeId: string, portId: string) => {
      const node = circuitData.nodes.find(n => n.id === nodeId);
      if (node) {
        const coords = getPortAbsoluteCoords(node, portId, true);
        if (coords) {
          setDraftWire({ fromNodeId: nodeId, fromPortId: portId, currentX: coords.x, currentY: coords.y });
        }
      }
    };

    const handleCompleteWire = (toNodeId: string, toPortId: string) => {
      if (draftWire) {
        if (draftWire.fromNodeId !== toNodeId) {
          handleAddWire(draftWire.fromNodeId, draftWire.fromPortId, toNodeId, toPortId);
        }
        setDraftWire(null);
        setHoveredPort(null);
      }
    };

    const handleUpdateNodeState = (nodeId: string, stateUpdate: any) => {
      const nextNodes = circuitData.nodes.map(n => 
        n.id === nodeId ? { ...n, state: { ...n.state, ...stateUpdate } } : n
      );
      const res = propagateCircuit(nextNodes, circuitData.wires);
      setCircuitData({ ...circuitData, nodes: res.nodes, wires: res.wires });
    };

    return (
      <div className="ai-tutor-canvas-container" ref={canvasContainerRef} style={{ flex: 1, width: '100%', height: '100%', position: 'relative', overflow: 'hidden', background: '#0f172a' }}>
        <svg
          style={{
            width: '100%', height: '100%',
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
            overflow: 'visible',
          }}
        >
          <WireRenderer
            wires={circuitData.wires}
            nodes={circuitData.nodes}
            selectedWireId={selectedWireId}
            onSelectWire={setSelectedWireId}
            onDeleteWire={handleDeleteWire}
            draftWire={draftWire}
          />
          <g className="nodes-layer">
            {circuitData.nodes.map(node => (
              <GateNode
                key={node.id}
                node={node}
                isSelected={selectedNodeIds.includes(node.id)}
                onSelectNode={handleSelectNode}
                onNodeMouseDown={handleNodeMouseDown}
                onStartWire={handleStartWire}
                onCompleteWire={handleCompleteWire}
                onUpdateNodeState={handleUpdateNodeState}
                hoveredPort={hoveredPort}
                onPortHover={setHoveredPort}
              />
            ))}
          </g>
        </svg>
        {renderCurrentDots()}
        <div style={{
          position: 'absolute', bottom: 12, right: 12, zIndex: 20,
          display: 'flex', gap: 6, flexDirection: 'column'
        }}>
          <button onClick={() => setZoom(z => Math.min(2.5, z + 0.15))} title="Zoom In" style={controlBtnStyle}>+</button>
          <button onClick={() => setZoom(z => Math.max(0.3, z - 0.15))} title="Zoom Out" style={controlBtnStyle}>−</button>
          <button onClick={() => { setZoom(1); setPan({ x: 300, y: 100 }); }} title="Fit View" style={controlBtnStyle}>⌂</button>
        </div>
      </div>
    );
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="ai-tutor-toggle-btn"
        style={{
          position: 'fixed', bottom: '24px', right: '24px', zIndex: 9999,
          padding: '14px 22px', borderRadius: '30px',
          border: '2px solid #38bdf8',
          background: 'linear-gradient(135deg, #0284c7 0%, #0ea5e9 50%, #06b6d4 100%)',
          color: '#fff', fontWeight: 900, fontSize: '0.95rem', cursor: 'pointer',
          boxShadow: '0 12px 40px rgba(14,165,233,0.5), 0 0 0 2px rgba(56,189,248,0.3)',
          display: 'flex', alignItems: 'center', gap: '10px',
          animation: 'pulse 2s infinite',
        }}
      >
        <Brain size={24} style={{ filter: 'dropShadow(0 2px 4px rgba(0,0,0,0.3))' }} />
        <span>🤖 AI Circuit Tutor</span>
        <Zap size={18} style={{ animation: 'spin 1s linear infinite' }} />
      </button>

      <style>{`
        @keyframes pulse {
          0%, 100% { box-shadow: 0 12px 40px rgba(14,165,233,0.5), 0 0 0 2px rgba(56,189,248,0.3); }
          50% { box-shadow: 0 12px 40px rgba(14,165,233,0.7), 0 0 0 4px rgba(56,189,248,0.5); }
        }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes slideIn { from { transform: translateX(100px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        @keyframes slideOut { from { transform: translateX(0); opacity: 1; } to { transform: translateX(100px); opacity: 0; } }
        @keyframes wave { 0%, 100% { transform: scaleY(0.4); } 50% { transform: scaleY(1); } }
        @keyframes listeningPulse { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }
      `}</style>

      {isOpen && (
        <div
          className="ai-tutor-backdrop"
          style={{
            position: 'fixed', inset: 0, zIndex: 99999,
            background: 'rgba(5,8,20,0.85)',
            backdropFilter: 'blur(12px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '16px', animation: 'fadeIn 0.2s ease',
          }}
          onClick={() => setIsOpen(false)}
        >
          <div
            className="ai-tutor-window"
            onClick={e => e.stopPropagation()}
            style={{
              width: '100%', maxWidth: '1400px', height: '92vh', maxHeight: '92vh',
              background: 'linear-gradient(145deg, #0a0f1a 0%, #111827 100%)',
              border: '2px solid rgba(56,189,248,0.4)',
              borderRadius: '20px',
              boxShadow: '0 30px 80px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.05), 0 0 60px rgba(14,165,233,0.15)',
              display: 'flex', flexDirection: 'column', overflow: 'hidden',
              fontFamily: 'Inter, system-ui, sans-serif',
            }}
          >
            {/* Header */}
            <div style={{
              padding: '16px 20px',
              background: 'linear-gradient(135deg, rgba(14,165,233,0.3) 0%, rgba(99,102,241,0.2) 100%)',
              borderBottom: '1px solid rgba(56,189,248,0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px',
              flexWrap: 'wrap',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '40px', height: '40px', borderRadius: '12px',
                  background: 'linear-gradient(135deg, #0ea5e9, #38bdf8)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: '0 4px 16px rgba(14,165,233,0.5)',
                }}>
                  <Brain size={22} color="#fff" />
                </div>
                <div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#fff', letterSpacing: '-0.02em' }}>AI Circuit Tutor</div>
                  <div style={{ fontSize: '0.7rem', color: '#38bdf8', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                    <Sparkles size={12} /> Nemotron 3 Ultra • Multilingual Voice+Text • Live Circuit Builder
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: '4px', background: 'rgba(255,255,255,0.05)', padding: '4px', borderRadius: '8px', border: '1px solid rgba(56,189,248,0.2)' }}>
                  {(['english', 'hindi', 'marathi'] as const).map(lang => (
                    <button
                      key={lang}
                      onClick={() => setSelectedLanguage(lang)}
                      title={LANGUAGE_CONFIG[lang].label}
                      style={{
                        padding: '6px 12px', borderRadius: '6px', border: 'none',
                        background: selectedLanguage === lang ? 'linear-gradient(135deg, #0ea5e9, #38bdf8)' : 'transparent',
                        color: selectedLanguage === lang ? '#fff' : '#94a3b8',
                        fontSize: '0.7rem', fontWeight: 800, cursor: 'pointer',
                        display: 'flex', alignItems: 'center', gap: '4px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {LANGUAGE_CONFIG[lang].flag} {LANGUAGE_CONFIG[lang].short}
                    </button>
                  ))}
                  <button
                    onClick={() => setSelectedLanguage('auto')}
                    title="Auto Detect"
                    style={{
                      padding: '6px 12px', borderRadius: '6px', border: 'none',
                      background: selectedLanguage === 'auto' ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'transparent',
                      color: selectedLanguage === 'auto' ? '#fff' : '#94a3b8',
                      fontSize: '0.7rem', fontWeight: 800, cursor: 'pointer',
                      display: 'flex', alignItems: 'center', gap: '4px',
                    }}
                    >🔍 Auto</button>
                </div>

                <button
                  onClick={() => setTeacherMode(teacherMode === 'beginner' ? 'advanced' : 'beginner')}
                  title={`Teacher Mode: ${teacherMode === 'beginner' ? 'Advanced' : 'Beginner'}`}
                  style={{
                    padding: '6px 12px', borderRadius: '8px', border: '1px solid rgba(245,158,11,0.3)',
                    background: teacherMode === 'beginner' ? 'rgba(245,158,11,0.15)' : 'linear-gradient(135deg, #f59e0b, #d97706)',
                    color: teacherMode === 'beginner' ? '#fbbf24' : '#fff',
                    fontSize: '0.7rem', fontWeight: 800, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '6px',
                  }}
                >
                  <Settings size={14} /> {teacherMode === 'beginner' ? '🟢 Beginner' : '🔴 Advanced'}
                </button>

                <button
                  onClick={handleClearChat}
                  title="Clear Chat & Circuit"
                  style={{
                    padding: '6px 10px', borderRadius: '8px', border: '1px solid rgba(244,63,94,0.3)',
                    background: 'rgba(244,63,94,0.1)', color: '#f87171',
                    fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '4px',
                  }}
                >
                  <Trash2 size={13} /> Clear
                </button>

                <button
                  onClick={() => setIsOpen(false)}
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px', borderRadius: '8px' }}
                >
                  <X size={22} />
                </button>
              </div>
            </div>

            {/* Main Content: Chat Left, Simulator Right */}
            <div style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>
              {/* LEFT: Chat Panel */}
              <div style={{
                width: '480px', maxWidth: '50vw', minWidth: '380px',
                background: 'rgba(0,0,0,0.3)',
                borderRight: '1px solid rgba(56,189,248,0.2)',
                display: 'flex', flexDirection: 'column', overflow: 'hidden',
              }}>
                {/* Language Indicator & Voice Status */}
                <div style={{
                  padding: '10px 16px',
                  background: 'rgba(255,255,255,0.02)',
                  borderBottom: '1px solid rgba(255,255,255,0.05)',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{
                      padding: '4px 10px', borderRadius: '20px', fontSize: '0.65rem', fontWeight: 800,
                      background: 'linear-gradient(135deg, #0ea5e9, #38bdf8)', color: '#fff',
                    }}>
                      {selectedLanguage === 'auto' ? '🔍 Auto-Detect' : `${LANGUAGE_CONFIG[selectedLanguage as keyof typeof LANGUAGE_CONFIG].flag} ${LANGUAGE_CONFIG[selectedLanguage as keyof typeof LANGUAGE_CONFIG].label}`}
                    </span>
                    {isListening && (
                      <span style={{
                        display: 'flex', alignItems: 'center', gap: '4px',
                        color: '#38bdf8', fontSize: '0.7rem', fontWeight: 700,
                        animation: 'listeningPulse 1s infinite',
                      }}>
                        <span style={{
                          display: 'flex', gap: '2px',
                        }}>
                          {[1,2,3,4,5].map(i => (
                            <span key={i} style={{
                              width: '3px', height: '12px', background: '#38bdf8', borderRadius: '2px',
                              animation: `wave 0.6s ease-in-out ${i * 0.1}s infinite`,
                            }} />
                          ))}
                        </span>
                        Listening... {selectedLanguage === 'hindi' ? 'बोलिए...' : selectedLanguage === 'marathi' ? 'बोला...' : 'Speak...'}
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      onClick={() => setVoiceEnabled(!voiceEnabled)}
                      title={voiceEnabled ? 'Mute Voice Replies' : 'Enable Voice Replies'}
                      style={{
                        padding: '6px 10px', borderRadius: '6px', border: 'none',
                        background: voiceEnabled ? 'rgba(16,185,129,0.2)' : 'rgba(244,63,94,0.2)',
                        color: voiceEnabled ? '#10b981' : '#f87171',
                        fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer',
                        display: 'flex', alignItems: 'center', gap: '4px',
                      }}
                    >
                      {voiceEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                      {voiceEnabled ? '🔊 On' : '🔇 Off'}
                    </button>
                    {isSpeaking && (
                      <button
                        onClick={stopSpeaking}
                        title="Stop Speaking"
                        style={{
                          padding: '6px 10px', borderRadius: '6px', border: 'none',
                          background: 'rgba(245,158,11,0.2)', color: '#fbbf24',
                          fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer',
                          display: 'flex', alignItems: 'center', gap: '4px',
                        }}
                      >
                        <Square size={14} /> Stop
                      </button>
                    )}
                  </div>
                </div>

                {/* Example Questions */}
                {showExampleQuestions && messages.length <= 2 && (
                  <div style={{
                    padding: '12px 16px',
                    background: 'rgba(255,255,255,0.02)',
                    borderBottom: '1px solid rgba(255,255,255,0.05)',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                        💡 Try asking:
                      </span>
                      <button
                        onClick={() => setShowExampleQuestions(false)}
                        style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '0.7rem' }}
                      >Hide</button>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {EXAMPLE_QUESTIONS[(selectedLanguage === 'auto' ? 'english' : selectedLanguage) as keyof typeof EXAMPLE_QUESTIONS].slice(0, 6).map((q, i) => (
                        <button
                          key={i}
                          onClick={() => handleExampleClick(q)}
                          style={{
                            padding: '6px 10px', borderRadius: '8px',
                            border: '1px solid rgba(56,189,248,0.3)',
                            background: 'rgba(56,189,248,0.08)',
                            color: '#38bdf8', fontSize: '0.65rem', fontWeight: 700,
                            cursor: 'pointer', whiteSpace: 'nowrap',
                          }}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Error Message */}
                {errorMessage && (
                  <div style={{
                    padding: '10px 16px',
                    background: 'rgba(244,63,94,0.15)',
                    borderBottom: '1px solid rgba(244,63,94,0.3)',
                    color: '#fca5a5', fontSize: '0.75rem',
                    display: 'flex', alignItems: 'center', gap: '8px',
                  }}>
                    <AlertCircle size={14} />
                    {errorMessage}
                    <button onClick={() => setErrorMessage('')} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: '#fca5a5', cursor: 'pointer' }}>
                      <X size={14} />
                    </button>
                  </div>
                )}

                {/* Messages */}
                <div style={{ flex: 1, padding: '16px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {messages.map(msg => (
                    <div
                      key={msg.id}
                      style={{
                        alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                        maxWidth: '90%',
                        padding: '12px 16px',
                        borderRadius: msg.sender === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                        background: msg.sender === 'user' 
                          ? 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)' 
                          : 'rgba(255,255,255,0.04)',
                        border: msg.sender === 'user' ? 'none' : '1px solid rgba(56,189,248,0.15)',
                        color: '#fff', fontSize: '0.82rem', lineHeight: 1.7,
                        whiteSpace: 'pre-wrap', fontFamily: 'Inter, system-ui, sans-serif',
                        boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
                        position: 'relative',
                      }}
                    >
                      {msg.sender === 'ai' && msg.jsonResponse && (
                        <details style={{ marginBottom: '8px' }}>
                          <summary style={{ cursor: 'pointer', fontSize: '0.7rem', color: '#38bdf8', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                            <Sparkles size={12} /> Show Steps & Details
                          </summary>
                          <div style={{ fontSize: '0.75rem', color: '#cbd5e1', lineHeight: 1.8, padding: '8px', background: 'rgba(255,255,255,0.03)', borderRadius: '8px', border: '1px solid rgba(56,189,248,0.1)' }}>
                            <div style={{ marginBottom: '8px', fontWeight: 700, color: '#fbbf24' }}>📝 Steps:</div>
                            <ol style={{ paddingLeft: '20px', marginBottom: '8px' }}>
                              {msg.jsonResponse.steps.map((step: any, i) => (
                                <li key={i} style={{ marginBottom: '4px' }}>
                                  {typeof step === 'string' ? step : step.text || ''}
                                </li>
                              ))}
                            </ol>
                            <div style={{ fontWeight: 700, color: '#fbbf24', marginBottom: '4px' }}>✅ Final Answer:</div>
                            <div style={{ fontFamily: 'monospace', background: 'rgba(0,0,0,0.3)', padding: '4px 8px', borderRadius: '4px', display: 'inline-block' }}>
                              {msg.jsonResponse.final_answer}
                            </div>
                            {msg.jsonResponse.circuit && (
                              <div style={{ marginTop: '8px', fontWeight: 700, color: '#fbbf24' }}>
                                ⚡ Circuit Built: {(msg.jsonResponse.circuit as any).components ? (msg.jsonResponse.circuit as any).components.length : (msg.jsonResponse.circuit as CircuitData).nodes.length} components
                              </div>
                            )}
                          </div>
                        </details>
                      )}
                      {msg.text}
                      <div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.4)', marginTop: '6px', textAlign: 'right', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px' }}>
                        <span>{msg.timestamp}</span>
                        {msg.sender === 'ai' && voiceEnabled && (
                          <button
                            onClick={() => speakText(msg.jsonResponse?.speech_text || msg.text, getSpeechLang(msg.jsonResponse?.detected_language || 'english'))}
                            disabled={isSpeaking}
                            title={isSpeaking ? 'Speaking...' : 'Listen to response'}
                            style={{
                              padding: '4px 8px', borderRadius: '6px', border: 'none',
                              background: isSpeaking ? 'linear-gradient(135deg, #f59e0b, #d97706)' : 'rgba(56,189,248,0.2)',
                              color: isSpeaking ? '#fff' : '#38bdf8',
                              fontSize: '0.6rem', fontWeight: 700, cursor: isSpeaking ? 'not-allowed' : 'pointer',
                              display: 'flex', alignItems: 'center', gap: '4px',
                            }}
                          >
                            {isSpeaking ? (
                              <>
                                <span style={{ animation: 'spin 1s linear infinite' }}><Square size={10} /></span>
                                <span>Playing...</span>
                              </>
                            ) : (
                              <>
                                <Volume2 size={10} />
                                <span>Listen</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}

                  {isLoading && (
                    <div style={{
                      alignSelf: 'flex-start', padding: '12px 16px',
                      borderRadius: '18px 18px 18px 4px',
                      background: 'rgba(56,189,248,0.15)',
                      border: '1px solid rgba(56,189,248,0.3)',
                      color: '#38bdf8', fontSize: '0.85rem', fontWeight: 700,
                      display: 'flex', alignItems: 'center', gap: '10px',
                    }}>
                      <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
                      <span>AI is thinking... {selectedLanguage === 'hindi' ? 'AI सोच रहा है...' : selectedLanguage === 'marathi' ? 'AI विचार करत आहे...' : ''}</span>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Input Area */}
                <div style={{
                  padding: '16px',
                  background: 'rgba(10,15,26,0.95)',
                  borderTop: '1px solid rgba(255,255,255,0.1)',
                  display: 'flex', flexDirection: 'column', gap: '10px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <button
                      onClick={handleVoiceInput}
                      disabled={isListening || isLoading || !speechRecognition}
                      style={{
                        width: '48px', height: '48px', borderRadius: '14px', border: 'none',
                        background: isListening 
                          ? 'linear-gradient(135deg, #ef4444, #dc2626)' 
                          : 'linear-gradient(135deg, #0ea5e9, #0284c7)',
                        color: '#fff', cursor: isListening || !speechRecognition ? 'not-allowed' : 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        boxShadow: isListening ? '0 0 20px rgba(239,68,68,0.6)' : '0 4px 16px rgba(14,165,233,0.4)',
                        animation: isListening ? 'pulse 1s infinite' : 'none',
                        flexShrink: 0,
                      }}
                      title={isListening ? 'Listening...' : speechRecognition ? 'Tap to speak' : 'Voice not supported'}
                    >
                      {isListening ? <MicOff size={22} /> : <Mic size={22} />}
                    </button>
                    <input
                      type="text"
                      placeholder={isListening ? 'Listening...' : 'Ask in English, Hindi, or Marathi... (e.g. "Series circuit me current kaise nikale?")'}
                      value={inputQuery}
                      onChange={e => setInputQuery(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
                      style={{
                        flex: 1, padding: '14px 16px', borderRadius: '14px',
                        border: isListening ? '2px solid #ef4444' : '1px solid rgba(255,255,255,0.15)',
                        background: 'rgba(255,255,255,0.04)', color: '#fff',
                        fontSize: '0.88rem', outline: 'none',
                        fontFamily: 'Inter, system-ui, sans-serif',
                      }}
                    />
                    <button
                      onClick={() => handleSend()}
                      disabled={isLoading || !inputQuery.trim()}
                      style={{
                        width: '48px', height: '48px', borderRadius: '14px', border: 'none',
                        background: inputQuery.trim() && !isLoading 
                          ? 'linear-gradient(135deg, #10b981, #059669)' 
                          : 'rgba(255,255,255,0.1)',
                        color: inputQuery.trim() && !isLoading ? '#fff' : '#64748b',
                        cursor: inputQuery.trim() && !isLoading ? 'pointer' : 'not-allowed',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        boxShadow: inputQuery.trim() && !isLoading ? '0 4px 16px rgba(16,185,129,0.4)' : 'none',
                        flexShrink: 0,
                      }}
                    >
                      <Send size={20} />
                    </button>
                  </div>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap',
                    fontSize: '0.65rem', color: '#64748b',
                  }}>
                    <kbd style={{ background: 'rgba(255,255,255,0.08)', padding: '2px 6px', borderRadius: '4px', fontFamily: 'monospace' }}>Enter</kbd> to send • 
                    <kbd style={{ background: 'rgba(255,255,255,0.08)', padding: '2px 6px', borderRadius: '4px', fontFamily: 'monospace' }}>Shift+Enter</kbd> for new line •
                    <span>🎤 Tap mic to speak • 🔊 Click "Listen" on AI replies</span>
                  </div>
                </div>
              </div>

              {/* RIGHT: Live Circuit Simulator */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative', minWidth: 0 }}>
                <div style={{
                  padding: '12px 16px',
                  background: 'linear-gradient(135deg, rgba(14,165,233,0.15) 0%, rgba(99,102,241,0.1) 100%)',
                  borderBottom: '1px solid rgba(56,189,248,0.2)',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Zap size={20} color="#38bdf8" />
                    <div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 900, color: '#fff' }}>Live Circuit Simulator</div>
                      <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                        {circuitData.nodes.length} components • {circuitData.wires.length} connections
                        {simulationState.show_current_dots && ` • ⚡ Current: ${simulationState.current_value}`}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {circuitData.nodes.length > 0 && (
                      <>
                        <button onClick={handleSaveCircuit} title="Save Circuit" style={simBtnStyle}>
                          <Save size={14} /> Save
                        </button>
                        <button onClick={handleShareCircuit} title="Share Circuit Link" style={simBtnStyle}>
                          <Share2 size={14} /> Share
                        </button>
                      </>
                    )}
                    <button onClick={() => setSimulationState(s => ({ ...s, show_current_dots: !s.show_current_dots }))} 
                            title={simulationState.show_current_dots ? 'Hide Current Animation' : 'Show Current Animation'}
                            style={{ ...simBtnStyle, background: simulationState.show_current_dots ? 'linear-gradient(135deg, #fbbf24, #f59e0b)' : 'rgba(255,255,255,0.1)' }}>
                      <Zap size={14} /> {simulationState.show_current_dots ? '⚡ On' : '⚡ Off'}
                    </button>
                  </div>
                </div>

                <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
                  <CanvasView />
                  
                  {circuitData.nodes.length === 0 && (
                    <div style={{
                      position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
                      alignItems: 'center', justifyContent: 'center', gap: '16px',
                      color: '#64748b', textAlign: 'center', padding: '40px',
                    }}>
                      <div style={{
                        width: '80px', height: '80px', borderRadius: '20px',
                        background: 'linear-gradient(135deg, rgba(14,165,233,0.2), rgba(99,102,241,0.2))',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        border: '2px dashed rgba(56,189,248,0.3)',
                      }}>
                        <Zap size={36} color="#38bdf8" style={{ opacity: 0.6 }} />
                      </div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#94a3b8' }}>No Circuit Loaded</div>
                      <div style={{ fontSize: '0.85rem', maxWidth: '300px', lineHeight: 1.6 }}>
                        Ask the AI Tutor a question like <span style={{ color: '#38bdf8', fontWeight: 700 }}>"Find current in 10 ohm with 20V"</span> and it will build the circuit here automatically!
                      </div>
                    </div>
                  )}
                </div>

                {/* Step-by-Step Solver Panel */}
                {messages[messages.length - 1]?.sender === 'ai' && stepDetails.length > 0 && (
                  <div style={{
                    background: 'rgba(0,0,0,0.4)',
                    borderTop: '1px solid rgba(56,189,248,0.2)',
                    padding: '12px 16px',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                        📐 Step-by-Step Solver
                      </span>
                      <span style={{ fontSize: '0.7rem', color: '#38bdf8', fontFamily: 'monospace' }}>
                        {messages[messages.length - 1].jsonResponse?.final_answer || ''}
                      </span>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button 
                          onClick={() => goToStep(currentStepIndex - 1)}
                          disabled={currentStepIndex <= 0}
                          title="Previous Step"
                          style={stepNavBtnStyle}
                        >
                          <ChevronLeft size={14} />
                        </button>
                        <span style={{ fontSize: '0.75rem', color: '#fbbf24', fontWeight: 700, minWidth: '60px', textAlign: 'center' }}>
                          Step {currentStepIndex + 1} / {stepDetails.length}
                        </span>
                        <button 
                          onClick={() => goToStep(currentStepIndex + 1)}
                          disabled={currentStepIndex >= stepDetails.length - 1}
                          title="Next Step"
                          style={stepNavBtnStyle}
                        >
                          <ChevronRight size={14} />
                        </button>
                        <button 
                          onClick={() => speakStep(currentStepIndex)}
                          title="Listen to this step"
                          style={stepNavBtnStyle}
                        >
                          <Volume2 size={14} />
                        </button>
                      </div>
                    </div>
                    <div style={{ 
                      padding: '12px', 
                      background: 'rgba(255,255,255,0.03)', 
                      borderRadius: '8px', 
                      borderLeft: '3px solid #38bdf8',
                      minHeight: '60px'
                    }}>
                      <div style={{ fontSize: '0.82rem', color: '#e2e8f0', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                        {stepDetails[currentStepIndex]?.text || 'Select a step'}
                      </div>
                      {stepDetails[currentStepIndex]?.highlight_path && stepDetails[currentStepIndex].highlight_path.length > 0 && (
                        <div style={{ marginTop: '8px', fontSize: '0.65rem', color: '#38bdf8', fontFamily: 'monospace' }}>
                          ⚡ Current flowing through: {stepDetails[currentStepIndex].highlight_path.join(' → ')}
                          {stepDetails[currentStepIndex].current_value && ` | I = ${stepDetails[currentStepIndex].current_value}`}
                        </div>
                      )}
                    </div>
                    {/* All steps list */}
                    <details style={{ marginTop: '12px' }}>
                      <summary style={{ cursor: 'pointer', fontSize: '0.7rem', color: '#94a3b8', fontWeight: 700 }}>
                        Show all steps
                      </summary>
                      <ol style={{ paddingLeft: '20px', fontSize: '0.72rem', color: '#cbd5e1', lineHeight: 1.8, marginTop: '8px' }}>
                        {stepDetails.map((step, i) => (
                          <li key={i} style={{ 
                            marginBottom: '4px', 
                            padding: '6px 8px', 
                            background: i === currentStepIndex ? 'rgba(56,189,248,0.15)' : 'rgba(255,255,255,0.03)', 
                            borderRadius: '6px', 
                            borderLeft: `3px solid ${i === currentStepIndex ? '#38bdf8' : 'transparent'}`,
                            cursor: 'pointer'
                          }} onClick={() => goToStep(i)}>
                            <span style={{ fontWeight: 700, color: i === currentStepIndex ? '#38bdf8' : '#fbbf24' }}>
                              Step {i + 1}:
                            </span> {' '}
                            {step.text}
                          </li>
                        ))}
                      </ol>
                    </details>
                  </div>
                )}

                {/* Fallback for old format */}
                {messages[messages.length - 1]?.sender === 'ai' && stepDetails.length === 0 && messages[messages.length - 1].jsonResponse?.steps && (
                  <div style={{
                    maxHeight: '200px', overflowY: 'auto',
                    background: 'rgba(0,0,0,0.4)',
                    borderTop: '1px solid rgba(56,189,248,0.2)',
                    padding: '12px 16px',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                        📐 Calculation Steps
                      </span>
                      <span style={{ fontSize: '0.7rem', color: '#38bdf8', fontFamily: 'monospace' }}>
                        {messages[messages.length - 1].jsonResponse!.final_answer}
                      </span>
                    </div>
                    <ol style={{ paddingLeft: '20px', fontSize: '0.78rem', color: '#cbd5e1', lineHeight: 1.8 }}>
                      {messages[messages.length - 1].jsonResponse!.steps.map((step: any, i: number) => (
                        <li key={i} style={{ marginBottom: '4px', padding: '4px 8px', background: 'rgba(255,255,255,0.03)', borderRadius: '6px', borderLeft: '3px solid #38bdf8' }}>
                          <span style={{ fontWeight: 700, color: '#fbbf24' }}>Step {i + 1}:</span> {' '}
                          {typeof step === 'string' ? step : step.text || ''}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

const stepNavBtnStyle: React.CSSProperties = {
  padding: '6px 10px', borderRadius: '6px', border: '1px solid rgba(56,189,248,0.3)',
  background: 'rgba(56,189,248,0.1)', color: '#38bdf8', fontSize: '0.7rem', fontWeight: 700,
  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
  opacity: 1, transition: 'opacity 0.2s',
};

export default AICircuitTutor;