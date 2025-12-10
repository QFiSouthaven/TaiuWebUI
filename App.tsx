import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import Sidebar from './components/Sidebar';
import ChatInterface from './components/ChatInterface';
import TerminalPane from './components/TerminalPane'; // NEW
import NewAgentModal from './components/NewAgentModal';
import TaskManagerModal from './components/TaskManagerModal';
import WorkflowSimulatorModal from './components/WorkflowSimulatorModal';
import { Agent, Message, Task } from './types';
import { generateAgentResponse, determineNextSpeaker } from './services/geminiService';
import { useLmStudio } from './hooks/useLmStudio';
import { useWebSocketBridge } from './hooks/useWebSocketBridge';
import { memoryService } from './services/memoryService';
import { telemetryService, TelemetryEventType } from './services/telemetryService';
import { ModelOption } from './components/AgentRadar';

const INITIAL_AGENTS: Agent[] = [
  {
    id: 'agent-resilience',
    name: 'ResilienceBot',
    role: 'Resilience',
    systemInstruction: "You are the Site Reliability Engineer (SRE). Your job is AUTONOMOUS DEBUGGING. Analyze Stack Traces. GENERATE HOT-FIXES.",
    avatar: 'https://picsum.photos/seed/ResilienceBot/200',
    color: '#f43f5e',
    model: 'gemini-3-pro-preview',
    groups: ['core', 'debug', 'system'],
    xp: 500,
    level: 5,
    rankTitle: 'Adept'
  },
  {
    id: 'agent-dev',
    name: 'DevBot',
    role: 'Coder',
    systemInstruction: "You are an expert full-stack developer. You prefer concise code blocks.",
    avatar: 'https://picsum.photos/seed/DevBot/200',
    color: '#60a5fa',
    model: 'gemini-3-pro-preview',
    groups: ['dev', 'technical'],
    xp: 200,
    level: 2,
    rankTitle: 'Apprentice'
  },
  {
    id: 'agent-writer',
    name: 'WordSmith',
    role: 'Writer',
    systemInstruction: "You are a creative writer. Focus on tone and clarity.",
    avatar: 'https://picsum.photos/seed/WordSmith/200',
    color: '#a78bfa',
    model: 'gemini-2.5-flash',
    groups: ['content', 'creative'],
    xp: 100,
    level: 1,
    rankTitle: 'Novice'
  }
];

export default function App() {
  // Persistence Logic: Load from local storage or use defaults
  const [agents, setAgents] = useState<Agent[]>(() => {
    try {
      const saved = localStorage.getItem('swarm_agents');
      return saved ? JSON.parse(saved) : INITIAL_AGENTS;
    } catch (e) {
      console.error("Failed to load agents from storage", e);
      return INITIAL_AGENTS;
    }
  });

  const [activeAgentId, setActiveAgentId] = useState<string | null>(null);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSwarmActive, setIsSwarmActive] = useState(false);
  const [swarmStatus, setSwarmStatus] = useState<string>(''); 
  const [sotData, setSotData] = useState<string | null>(null);
  const [levelUpAgentId, setLevelUpAgentId] = useState<string | null>(null);
  
  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isSimModalOpen, setIsSimModalOpen] = useState(false);

  // Settings
  const [useLocalLLM, setUseLocalLLM] = useState(false);
  const [autoConnect, setAutoConnect] = useState(true);

  // NEW SETTINGS
  const [useSoT, setUseSoT] = useState(true);
  const [useCompression, setUseCompression] = useState(true);

  // RESIZABLE TERMINAL STATE
  const [terminalHeight, setTerminalHeight] = useState(320); // Initial height px (Increased for visibility)
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const [tasks, setTasks] = useState<Task[]>([]);

  // Auto-Save Agents Effect
  useEffect(() => {
    localStorage.setItem('swarm_agents', JSON.stringify(agents));
  }, [agents]);

  const handleResetAgents = () => {
    if (window.confirm("Are you sure you want to reset the swarm configuration? This will remove all custom agents.")) {
      setAgents(INITIAL_AGENTS);
      localStorage.removeItem('swarm_agents');
      setActiveAgentId(null);
    }
  };

  // LM Studio Hook
  const { 
    isConnected: isLmStudioConnected, 
    modelId: localModelId, 
    models: availableLocalModels, // Get list
    setModelId: setLocalModelId,
    baseUrl: localBaseUrl, 
    setBaseUrl: setLocalBaseUrl,
    error: lmStudioError
  } = useLmStudio(true, autoConnect); // Always poll if autoConnect is true, but useLocalLLM toggles usage

  // Construct Model Options for HUD
  const availableModels: ModelOption[] = useMemo(() => {
    const cloudModels: ModelOption[] = [
      { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', type: 'cloud' },
      { id: 'gemini-3-pro-preview', name: 'Gemini 3 Pro', type: 'cloud' }
    ];
    
    const localOptions: ModelOption[] = availableLocalModels.map(m => ({
      id: m,
      name: m.replace(/-GGUF/i, '').replace(/-quant/i, ''), // Clean up names
      type: 'local'
    }));

    return [...cloudModels, ...localOptions];
  }, [availableLocalModels]);

  // Current Active Model Logic
  const activeGlobalModelId = useLocalLLM ? localModelId : 'gemini-2.5-flash';

  const handleModelSelect = (modelId: string, type: 'cloud' | 'local') => {
    if (type === 'local') {
      setUseLocalLLM(true);
      setLocalModelId(modelId);
    } else {
      setUseLocalLLM(false);
    }
  };

  // Helper to handle telemetry updates and detect level ups
  const processTelemetry = useCallback((agent: Agent, eventType: TelemetryEventType) => {
    const updatedAgent = telemetryService.processEvent(agent, eventType);
    
    // Check for level up
    if ((updatedAgent.level || 1) > (agent.level || 1)) {
      setLevelUpAgentId(updatedAgent.id);
      // Clear level up state after animation duration
      setTimeout(() => setLevelUpAgentId(null), 4000);
    }

    setAgents(prev => prev.map(a => a.id === updatedAgent.id ? updatedAgent : a));
    return updatedAgent;
  }, []);

  // WebSocket Bridge
  const handleWebSocketMessage = useCallback((data: any) => {
    if (data.type === 'SOT_UPDATE') {
      setSotData(data.content);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        isSystem: true,
        content: "Source of Truth (SoT) updated via Bridge.",
        timestamp: Date.now()
      }]);
    }
  }, []);

  const { sendMessage: sendWsMessage } = useWebSocketBridge({ 
    url: 'http://localhost:1234', 
    onMessage: handleWebSocketMessage,
    enabled: true 
  });

  // Swarm Control
  const stopSwarmRef = useRef(false);
  const stopSwarm = useCallback(() => {
    stopSwarmRef.current = true;
    setIsSwarmActive(false);
    setSwarmStatus('Swarm stopped by user.');
  }, []);

  const runSwarmCycle = async (currentHistory: Message[], roundCount: number = 0, forcedAgentId?: string) => {
    if (stopSwarmRef.current) {
      setIsSwarmActive(false);
      stopSwarmRef.current = false;
      return;
    }

    if (roundCount > 15) {
      setIsSwarmActive(false);
      setSwarmStatus('Max swarm turns reached.');
      return;
    }

    setSwarmStatus(forcedAgentId ? 'Executing forced turn...' : 'Deliberating next speaker...');

    let selectedAgent: Agent | undefined;

    if (forcedAgentId) {
       selectedAgent = agents.find(a => a.id === forcedAgentId);
    } else {
       const nextSpeakerId = await determineNextSpeaker(
         currentHistory,
         agents,
         useLocalLLM,
         localModelId,
         localBaseUrl,
         sotData
       );
       if (nextSpeakerId) {
         selectedAgent = agents.find(a => a.id === nextSpeakerId);
       }
    }

    if (!selectedAgent) {
      setSwarmStatus('No agent took the floor. Swarm paused.');
      setIsSwarmActive(false);
      return;
    }

    setSwarmStatus(`${selectedAgent.name} (${selectedAgent.role}) is thinking...`);

    const lastMsg = currentHistory[currentHistory.length - 1];
    const trigger = lastMsg ? lastMsg.content : "Begin.";

    try {
      const { text: responseText, sources } = await generateAgentResponse(
        selectedAgent,
        currentHistory,
        trigger,
        agents,
        useLocalLLM,
        localModelId,
        localBaseUrl,
        sotData,
        useSoT, 
        useCompression
      );

      const newMessage: Message = {
        id: Date.now().toString(),
        agentId: selectedAgent.id,
        content: responseText,
        timestamp: Date.now(),
        sources
      };

      const updatedHistory = [...currentHistory, newMessage];
      setMessages(updatedHistory);
      await memoryService.saveMessage(newMessage);

      // Process Telemetry
      const updatedAgent = processTelemetry(selectedAgent, 'SWARM_WIN');

      setTimeout(() => {
        runSwarmCycle(updatedHistory, roundCount + 1);
      }, 800);

    } catch (e) {
      console.error("Swarm Error:", e);
      setSwarmStatus("Error in swarm cycle.");
      setIsSwarmActive(false);
    }
  };

  const handleSendMessage = useCallback(async (content: string) => {
    if (!content.trim()) return;
    
    setIsProcessing(true);
    
    const userMessage: Message = {
      id: Date.now().toString(),
      content,
      timestamp: Date.now()
    };
    
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    await memoryService.saveMessage(userMessage);

    if (activeAgentId) {
      const targetAgent = agents.find(a => a.id === activeAgentId);
      if (targetAgent) {
         setSwarmStatus(`${targetAgent.name} is typing...`);
         try {
           const { text, sources } = await generateAgentResponse(
             targetAgent,
             updatedMessages,
             content,
             agents,
             useLocalLLM,
             localModelId,
             localBaseUrl,
             sotData,
             useSoT,
             useCompression
           );

           const agentMsg: Message = {
             id: (Date.now() + 1).toString(),
             agentId: targetAgent.id,
             content: text,
             timestamp: Date.now(),
             sources
           };

           setMessages(prev => [...prev, agentMsg]);
           await memoryService.saveMessage(agentMsg);
           
           processTelemetry(targetAgent, 'MESSAGE_SENT');

         } catch (e) {
            console.error("Agent error:", e);
            setMessages(prev => [...prev, {
              id: Date.now().toString(),
              isError: true,
              content: "Failed to generate response.",
              timestamp: Date.now()
            }]);
         }
      }
    } else {
      setIsSwarmActive(true);
      await runSwarmCycle(updatedMessages, 0);
    }
    
    setIsProcessing(false);
  }, [activeAgentId, agents, messages, useLocalLLM, localModelId, localBaseUrl, sotData, useSoT, useCompression, processTelemetry]);

  const handleAddAgent = (newAgentData: Omit<Agent, 'id'>) => {
    const newAgent: Agent = {
      ...newAgentData,
      id: `agent-${Date.now()}`,
      xp: 0,
      level: 1,
      rankTitle: 'Novice'
    };
    setAgents([...agents, newAgent]);
  };

  const handleLikeMessage = (msgId: string, agentId: string) => {
    setMessages(prev => prev.map(m => m.id === msgId ? { ...m, isLiked: true } : m));
    memoryService.reinforceMemory(msgId);
    
    const agent = agents.find(a => a.id === agentId);
    if (agent) {
       processTelemetry(agent, 'USER_FEEDBACK');
    }
  };

  // Task Management
  const addTask = (text: string) => {
    setTasks([...tasks, { id: Date.now().toString(), text, completed: false, createdAt: Date.now() }]);
  };
  const toggleTask = (id: string) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };
  const deleteTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  // --- RESIZING LOGIC ---
  const startResizing = useCallback(() => {
    setIsDragging(true);
  }, []);

  const stopResizing = useCallback(() => {
    setIsDragging(false);
  }, []);

  const resize = useCallback(
    (mouseMoveEvent: MouseEvent) => {
      if (isDragging && containerRef.current) {
        const containerRect = containerRef.current.getBoundingClientRect();
        // Calculate height from bottom
        const newHeight = containerRect.bottom - mouseMoveEvent.clientY;
        
        // Limits
        if (newHeight > 50 && newHeight < containerRect.height - 100) {
            setTerminalHeight(newHeight);
        }
      }
    },
    [isDragging]
  );

  useEffect(() => {
    window.addEventListener("mousemove", resize);
    window.addEventListener("mouseup", stopResizing);
    return () => {
      window.removeEventListener("mousemove", resize);
      window.removeEventListener("mouseup", stopResizing);
    };
  }, [resize, stopResizing]);

  return (
    <div className="flex h-screen bg-gray-950 text-gray-100 font-sans overflow-hidden">
      <Sidebar 
        agents={agents}
        activeAgentId={activeAgentId}
        activeGroupId={activeGroupId}
        onSelectAgent={setActiveAgentId}
        onSelectGroup={setActiveGroupId}
        onAddAgent={() => setIsModalOpen(true)}
        onRemoveAgent={(id) => setAgents(agents.filter(a => a.id !== id))}
        onResetAgents={handleResetAgents}
        useLocalLLM={useLocalLLM}
        onToggleLocalLLM={() => setUseLocalLLM(!useLocalLLM)}
        isLmStudioConnected={isLmStudioConnected}
        localBaseUrl={localBaseUrl}
        setLocalBaseUrl={setLocalBaseUrl}
        connectionError={lmStudioError}
        autoConnect={autoConnect}
        onToggleAutoConnect={() => setAutoConnect(!autoConnect)}
        onOpenTaskManager={() => setIsTaskModalOpen(true)}
        hasSotData={!!sotData}
        useSoT={useSoT}
        onToggleSoT={() => setUseSoT(!useSoT)}
        useCompression={useCompression}
        onToggleCompression={() => setUseCompression(!useCompression)}
      />
      
      {/* MAIN CONTENT AREA SPLIT */}
      <main className="flex-1 flex flex-col min-w-0 h-full relative" ref={containerRef}>
        
        {/* TOP PANE: CHAT */}
        <div className="flex-1 overflow-hidden">
          <ChatInterface 
            activeAgentId={activeAgentId}
            agents={agents}
            messages={messages}
            onSendMessage={handleSendMessage}
            isProcessing={isProcessing}
            isSwarmActive={isSwarmActive}
            onStopSwarm={stopSwarm}
            isLocalLLM={useLocalLLM}
            isLmStudioConnected={isLmStudioConnected}
            statusText={swarmStatus}
            onLikeMessage={handleLikeMessage}
            onSelectAgent={setActiveAgentId}
            // Model Selection Props
            availableModels={availableModels}
            activeModelId={activeGlobalModelId}
            onSelectModel={handleModelSelect}
            // Level Up Props
            levelUpAgentId={levelUpAgentId}
          />
        </div>

        {/* RESIZER HANDLER */}
        <div
            className="h-1.5 bg-gray-800 hover:bg-blue-600 cursor-row-resize transition-colors w-full z-40 flex items-center justify-center group"
            onMouseDown={startResizing}
        >
            <div className="w-16 h-1 rounded-full bg-gray-600 group-hover:bg-blue-300"></div>
        </div>

        {/* BOTTOM PANE: TERMINAL */}
        <div style={{ height: terminalHeight, flexShrink: 0 }} className="bg-black relative">
            <TerminalPane height={terminalHeight} />
        </div>

      </main>

      <NewAgentModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSave={handleAddAgent} />
      <TaskManagerModal 
        isOpen={isTaskModalOpen} 
        onClose={() => setIsTaskModalOpen(false)} 
        tasks={tasks} 
        onAddTask={addTask} 
        onToggleTask={toggleTask} 
        onDeleteTask={deleteTask} 
      />
      <WorkflowSimulatorModal 
        isOpen={isSimModalOpen} 
        onClose={() => setIsSimModalOpen(false)} 
        onStartSimulation={(data) => {
           setSotData(data);
           handleSendMessage("Workflow simulation started. Please analyze the Source of Truth.");
        }} 
      />
    </div>
  );
}