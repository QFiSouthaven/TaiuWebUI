import React, { useMemo } from 'react';
import { Agent } from '../types';
import { Plus, Trash2, Cpu, Server, CheckCircle, XCircle, Puzzle, Database, Trophy, Zap, ZapOff, Minimize2, Layers, RotateCcw } from 'lucide-react';

interface SidebarProps {
  agents: Agent[];
  activeAgentId: string | null;
  activeGroupId: string | null;
  onSelectAgent: (id: string | null) => void;
  onSelectGroup: (group: string | null) => void;
  onAddAgent: () => void;
  onRemoveAgent: (id: string) => void;
  onResetAgents: () => void;
  useLocalLLM: boolean;
  onToggleLocalLLM: () => void;
  isLmStudioConnected: boolean;
  localBaseUrl: string;
  setLocalBaseUrl: (url: string) => void;
  connectionError?: string | null;
  autoConnect: boolean;
  onToggleAutoConnect: () => void;
  onOpenTaskManager: () => void;
  hasSotData?: boolean;
  // NEW PROPS
  useSoT: boolean;
  onToggleSoT: () => void;
  useCompression: boolean;
  onToggleCompression: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  agents, 
  activeAgentId,
  activeGroupId,
  onSelectAgent,
  onSelectGroup,
  onAddAgent, 
  onRemoveAgent,
  onResetAgents,
  useLocalLLM,
  onToggleLocalLLM,
  isLmStudioConnected,
  localBaseUrl,
  setLocalBaseUrl,
  autoConnect,
  onToggleAutoConnect,
  onOpenTaskManager,
  hasSotData = false,
  useSoT,
  onToggleSoT,
  useCompression,
  onToggleCompression
}) => {
  const uniqueGroups = useMemo(() => {
    const groups = new Set<string>();
    agents.forEach(a => a.groups?.forEach(g => groups.add(g)));
    return Array.from(groups).sort();
  }, [agents]);

  const displayedAgents = activeGroupId 
    ? agents.filter(a => a.groups?.includes(activeGroupId))
    : agents;

  return (
    <div className="w-64 bg-gray-900 border-r border-gray-800 flex flex-col h-full">
      <div className="p-4 border-b border-gray-800 flex items-center justify-between">
        <h2 className="text-lg font-bold text-blue-400 flex items-center gap-2">
          <Cpu className="w-5 h-5" />
          Swarm Node
        </h2>
        <button 
            onClick={onAddAgent}
            className="p-1.5 rounded-lg bg-gray-800 hover:bg-blue-900 text-gray-400 hover:text-blue-400 transition-colors"
            title="Deploy New Agent"
        >
            <Plus className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
        {/* Broadcast Button */}
        <button
          onClick={() => { onSelectAgent(null); onSelectGroup(null); }}
          className={`w-full text-left p-3 rounded-lg flex items-center gap-3 transition-colors ${
            activeAgentId === null && activeGroupId === null
              ? 'bg-blue-900/30 text-blue-400 border border-blue-800/50' 
              : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
          }`}
        >
          <div className="w-8 h-8 rounded bg-gray-700 flex items-center justify-center text-xs font-bold text-gray-300">ALL</div>
          <div>
            <div className="font-medium text-sm">Global Broadcast</div>
            <div className="text-xs opacity-70">Talk to entire swarm</div>
          </div>
        </button>

        {/* Groups & Agents List */}
        {displayedAgents.map((agent) => (
          <div key={agent.id} className="relative group">
            <button
              onClick={() => onSelectAgent(agent.id)}
              className={`w-full text-left p-3 rounded-lg flex items-center gap-3 transition-colors ${
                activeAgentId === agent.id ? 'bg-gray-800 text-white border border-gray-700' : 'text-gray-400 hover:bg-gray-800'
              }`}
            >
              <img src={agent.avatar} alt={agent.name} className="w-8 h-8 rounded bg-gray-800 object-cover" />
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm truncate">{agent.name}</div>
                <div className="text-xs opacity-70" style={{ color: agent.color }}>{agent.role}</div>
              </div>
            </button>
            <button
                onClick={(e) => { e.stopPropagation(); onRemoveAgent(agent.id); }}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-500 hover:text-red-400 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                title="Decommission Agent"
            >
                <Trash2 className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>

      {/* Utilities Section */}
      <div className="p-3 border-t border-gray-800 bg-gray-900/50">
         <div className="px-2 mb-2 flex items-center gap-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
            <Puzzle className="w-3 h-3" /> System Controls
         </div>
         
         <div className="space-y-2">
            {/* Task Manager */}
            <button onClick={onOpenTaskManager} className="w-full flex items-center gap-3 p-2 rounded bg-gray-800/30 border border-gray-800 text-gray-400 hover:text-white text-xs">
              Task Manager
            </button>

            {/* Reset Config */}
            <button onClick={onResetAgents} className="w-full flex items-center gap-3 p-2 rounded bg-red-900/10 border border-red-900/20 text-red-400 hover:text-red-300 hover:bg-red-900/20 text-xs transition-colors">
              <RotateCcw className="w-3 h-3" />
              Reset Config
            </button>

            {/* Performance Toggles */}
            <div className="bg-gray-950/50 p-2 rounded border border-gray-800 space-y-2">
                
                {/* SoT Toggle */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[10px] text-gray-400" title="Skeleton-of-Thought: Parallel generation (Works with LM Studio)">
                        <Layers className="w-3 h-3 text-purple-400" />
                        <span>Skeleton-of-Thought</span>
                    </div>
                    <button 
                        onClick={onToggleSoT}
                        className={`w-8 h-4 rounded-full flex items-center px-0.5 transition-colors ${useSoT ? 'bg-purple-600' : 'bg-gray-700'}`}
                    >
                        <div className={`w-3 h-3 rounded-full bg-white transition-transform ${useSoT ? 'translate-x-4' : 'translate-x-0'}`}></div>
                    </button>
                </div>

                {/* Compression Toggle */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[10px] text-gray-400" title="LongLLMLingua Compression">
                        <Minimize2 className="w-3 h-3 text-orange-400" />
                        <span>Prompt Compression</span>
                    </div>
                    <button 
                        onClick={onToggleCompression}
                        className={`w-8 h-4 rounded-full flex items-center px-0.5 transition-colors ${useCompression ? 'bg-orange-600' : 'bg-gray-700'}`}
                    >
                        <div className={`w-3 h-3 rounded-full bg-white transition-transform ${useCompression ? 'translate-x-4' : 'translate-x-0'}`}></div>
                    </button>
                </div>
            </div>

            {/* LM Studio Controls */}
            <div className="bg-gray-800/30 rounded-lg p-2 border border-gray-800">
                <button
                  onClick={onToggleLocalLLM}
                  className={`w-full flex items-center justify-between p-2 rounded text-sm font-medium transition-all ${
                    useLocalLLM ? isLmStudioConnected ? 'bg-emerald-900/20 text-emerald-400' : 'bg-red-900/10 text-red-400' : 'text-gray-400'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Server className="w-4 h-4" />
                    <span className="text-xs">LM Studio</span>
                  </div>
                  {useLocalLLM && (isLmStudioConnected ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />)}
                </button>
                {useLocalLLM && (
                    <input
                        type="text"
                        value={localBaseUrl}
                        onChange={(e) => setLocalBaseUrl(e.target.value)}
                        className="w-full mt-2 bg-gray-950 text-[10px] text-gray-400 border border-gray-700 rounded px-1 py-0.5"
                    />
                )}
            </div>
         </div>
      </div>
    </div>
  );
};

export default Sidebar;