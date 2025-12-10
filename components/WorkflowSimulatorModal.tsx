
import React, { useState, useEffect, useRef } from 'react';
import { Agent } from '../types';
import { Terminal, Play, CheckCircle, XCircle, RotateCcw, FileCode, Loader2, Bug } from 'lucide-react';

interface WorkflowSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartSimulation: (sotData: string) => void;
}

const MOCK_SOT_DATA = `// Source of Truth: AuthContext.tsx
import React, { createContext, useContext, useState, useEffect } from 'react';

// TODO: Implement secure session management
// TODO: Add role-based access control (RBAC)
// TODO: Fix potential memory leak in verifyToken()

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState(null);
  
  // Vulnerable placeholder
  const verifyToken = (token: string) => {
    eval('const data = ' + token); // SECURITY RISK: Eval
    return true;
  };

  return <AuthContext.Provider value={{ user }}>{children}</AuthContext.Provider>;
};
`;

const WorkflowSimulatorModal: React.FC<WorkflowSimulatorModalProps> = ({
  isOpen,
  onClose,
  onStartSimulation
}) => {
  const [step, setStep] = useState<number>(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll logs
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  if (!isOpen) return null;

  const addLog = (msg: string) => {
    setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const runSimulation = async () => {
    setIsRunning(true);
    setLogs([]);
    setStep(1);

    // Step 1: Claude Code IDE / SoT Engine
    addLog("Claude Code IDE: Initializing...");
    await new Promise(r => setTimeout(r, 800));
    addLog("SoT Engine: Analyzing project structure...");
    await new Promise(r => setTimeout(r, 800));
    addLog("SoT Engine: Generated 'perfect skeleton outline' (~120 tokens)");
    addLog("Injecting Source of Truth (SoT) payload into Swarm Node...");
    
    setStep(2);
    // Trigger the actual Swarm in App.tsx via callback
    onStartSimulation(MOCK_SOT_DATA);
    
    addLog("Swarm Node: Received SoT payload.");
    addLog("Task Execution: Swarm filling boilerplate & services...");
    await new Promise(r => setTimeout(r, 2500));
    
    setStep(3);
    addLog("Test Runner: Executing unit tests...");
    await new Promise(r => setTimeout(r, 1500));
    
    // Simulate Failure first (Loop logic from diagram)
    addLog("❌ Tests Failed: 'Security Vulnerability detected in verifyToken()'");
    addLog("Error Log -> Debug -> Swarm Retry triggered.");
    
    setStep(4);
    await new Promise(r => setTimeout(r, 2000));
    addLog("ResilienceBot: Analyzing stack trace...");
    addLog("ResilienceBot: Hot-fix applied (Removed eval(), added JSON.parse())");
    
    setStep(5);
    addLog("Test Runner: Re-running tests...");
    await new Promise(r => setTimeout(r, 1500));
    addLog("✅ Tests Passed.");
    
    setStep(6);
    addLog("Claude Code: Performing final polish & README generation...");
    await new Promise(r => setTimeout(r, 1000));
    addLog("✅ Workflow Complete. Perfect code streamed to terminal.");
    
    setIsRunning(false);
  };

  const steps = [
    { id: 1, label: "Claude IDE / SoT", icon: <Terminal className="w-4 h-4" /> },
    { id: 2, label: "Swarm Execution", icon: <Play className="w-4 h-4" /> },
    { id: 3, label: "Test Runner", icon: <Bug className="w-4 h-4" /> },
    { id: 4, label: "Debug Loop", icon: <RotateCcw className="w-4 h-4" /> },
    { id: 5, label: "Validation", icon: <CheckCircle className="w-4 h-4" /> },
    { id: 6, label: "Final Polish", icon: <FileCode className="w-4 h-4" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-2xl shadow-2xl flex flex-col h-[600px]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-800 bg-gray-950 rounded-t-xl">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-900/30 rounded-lg border border-purple-800/50">
              <RotateCcw className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Workflow Simulator</h3>
              <p className="text-xs text-gray-400">Claude IDE → SoT → Swarm → Test Loop</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <XCircle className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          
          {/* Steps Sidebar */}
          <div className="w-full md:w-1/3 border-r border-gray-800 bg-gray-900 p-4 space-y-4">
             {steps.map((s) => (
               <div 
                 key={s.id} 
                 className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${
                   step === s.id 
                    ? 'bg-blue-900/20 border-blue-800 text-blue-200 shadow-[0_0_10px_rgba(37,99,235,0.2)]' 
                    : step > s.id 
                      ? 'bg-gray-800/30 border-gray-800 text-green-400'
                      : 'bg-transparent border-transparent text-gray-600'
                 }`}
               >
                 <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs border ${
                   step === s.id ? 'border-blue-500 bg-blue-900' : 
                   step > s.id ? 'border-green-500 bg-green-900' : 'border-gray-700 bg-gray-800'
                 }`}>
                   {step > s.id ? <CheckCircle className="w-3 h-3" /> : s.id}
                 </div>
                 <div className="flex flex-col">
                    <span className="text-sm font-medium">{s.label}</span>
                    {step === s.id && <span className="text-[10px] animate-pulse text-blue-400">Processing...</span>}
                 </div>
               </div>
             ))}

             {!isRunning && step === 0 && (
               <button 
                 onClick={runSimulation}
                 className="w-full py-3 mt-4 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-blue-900/20"
               >
                 <Play className="w-4 h-4" /> Start Simulation
               </button>
             )}

            {!isRunning && step === 6 && (
               <button 
                 onClick={() => { setStep(0); setLogs([]); }}
                 className="w-full py-3 mt-4 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium flex items-center justify-center gap-2 transition-all"
               >
                 <RotateCcw className="w-4 h-4" /> Reset
               </button>
             )}
          </div>

          {/* Terminal / Log Output */}
          <div className="flex-1 bg-black p-4 font-mono text-xs text-gray-300 overflow-hidden flex flex-col">
            <div className="flex items-center gap-2 text-gray-500 mb-2 pb-2 border-b border-gray-800">
               <Terminal className="w-3 h-3" />
               <span>Simulation Log</span>
            </div>
            <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-1 custom-scrollbar">
              {logs.length === 0 && (
                 <div className="h-full flex flex-col items-center justify-center text-gray-700 space-y-2">
                    <Play className="w-8 h-8 opacity-20" />
                    <p>Ready to start workflow...</p>
                 </div>
              )}
              {logs.map((log, i) => (
                <div key={i} className="break-all animate-in fade-in slide-in-from-top-1">
                  <span className="text-blue-500 opacity-50 mr-2">{log.split(']')[0]}]</span>
                  <span className={
                    log.includes("❌") ? "text-red-400 font-bold" :
                    log.includes("✅") ? "text-green-400 font-bold" :
                    log.includes("Claude") ? "text-purple-400" :
                    "text-gray-300"
                  }>
                    {log.split(']')[1]}
                  </span>
                </div>
              ))}
              {isRunning && (
                <div className="flex items-center gap-2 text-blue-500 mt-2">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Executing...</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkflowSimulatorModal;
