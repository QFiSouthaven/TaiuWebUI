import React, { useState } from 'react';
import { Agent } from '../types';
import { Users, Zap, Radio, Cpu, Cloud, Server } from 'lucide-react';

export interface ModelOption {
  id: string;
  name: string;
  type: 'cloud' | 'local';
}

interface AgentRadarProps {
  agents: Agent[];
  activeAgentId: string | null;
  onSelectAgent: (id: string | null) => void;
  // Model Props
  availableModels: ModelOption[];
  activeModelId: string;
  onSelectModel: (modelId: string, type: 'cloud' | 'local') => void;
}

const AgentRadar: React.FC<AgentRadarProps> = ({ 
  agents, 
  activeAgentId, 
  onSelectAgent,
  availableModels,
  activeModelId,
  onSelectModel
}) => {
  const [hoveredSection, setHoveredSection] = useState<'agents' | 'models' | null>(null);

  const activeAgent = activeAgentId ? agents.find(a => a.id === activeAgentId) : null;
  const activeModel = availableModels.find(m => m.id === activeModelId) || availableModels[0];

  return (
    <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2">
      
      {/* Main HUD Capsule */}
      <div className={`
        flex items-center gap-2 p-1.5 rounded-full 
        bg-gray-900/90 backdrop-blur-md border border-gray-700/50 shadow-2xl
        transition-all duration-300
        ${hoveredSection ? 'px-3 scale-105 border-blue-500/30' : 'px-2 scale-100'}
      `}>
        
        {/* --- ZONE 1: AGENTS --- */}
        <div 
           className="flex items-center gap-2"
           onMouseEnter={() => setHoveredSection('agents')}
           onMouseLeave={() => setHoveredSection(null)}
        >
          {/* Active Agent Indicator */}
          <button 
            onClick={() => onSelectAgent(null)}
            className={`
              flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all
              ${!activeAgentId 
                ? 'bg-blue-600 text-white shadow-[0_0_10px_rgba(37,99,235,0.4)]' 
                : 'bg-transparent text-gray-400 hover:text-white'}
            `}
          >
            {activeAgentId ? <Radio className="w-3 h-3" /> : <Users className="w-3 h-3" />}
            <span className={`${hoveredSection === 'agents' || !activeAgentId ? 'block' : 'hidden'} whitespace-nowrap`}>
              {activeAgentId ? 'Swarm' : 'Broadcast'}
            </span>
          </button>

          {/* Expanded Agent List */}
          <div className={`
            flex items-center gap-1 transition-all duration-300 overflow-hidden
            ${hoveredSection === 'agents' ? 'w-auto opacity-100 max-w-[400px] border-l border-gray-700 pl-2 ml-1' : 'w-0 opacity-0 max-w-0'}
          `}>
            {agents.map((agent) => {
               const isActive = activeAgentId === agent.id;
               return (
                <button
                  key={agent.id}
                  onClick={() => onSelectAgent(agent.id)}
                  className={`
                    relative group flex items-center justify-center w-8 h-8 rounded-full border transition-all flex-shrink-0
                    ${isActive 
                      ? 'border-transparent ring-2 ring-offset-2 ring-offset-gray-900' 
                      : 'border-gray-700 hover:border-gray-500'}
                  `}
                  style={{ 
                    borderColor: isActive ? agent.color : undefined,
                    boxShadow: isActive ? `0 0 10px ${agent.color}40` : 'none'
                  }}
                  title={`${agent.name} (${agent.role})`}
                >
                  <img 
                    src={agent.avatar} 
                    alt={agent.name} 
                    className="w-full h-full rounded-full object-cover" 
                  />
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-gray-900 rounded-full flex items-center justify-center">
                     <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: agent.color }} />
                  </span>
                </button>
               );
            })}
          </div>
        </div>

        {/* Separator */}
        <div className="h-4 w-px bg-gray-700/50" />

        {/* --- ZONE 2: MODELS (INTELLIGENCE) --- */}
        <div 
           className="flex items-center gap-2"
           onMouseEnter={() => setHoveredSection('models')}
           onMouseLeave={() => setHoveredSection(null)}
        >
           <button className={`
              flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all
              bg-gray-800 text-gray-300 hover:text-white hover:bg-gray-700 border border-gray-700
           `}>
             {activeModel?.type === 'cloud' ? <Cloud className="w-3 h-3 text-sky-400" /> : <Server className="w-3 h-3 text-emerald-400" />}
             <span className="max-w-[100px] truncate">{activeModel?.name || 'Loading...'}</span>
           </button>

           {/* Expanded Model List */}
           <div className={`
            flex items-center gap-1 transition-all duration-300 overflow-hidden
            ${hoveredSection === 'models' ? 'w-auto opacity-100 max-w-[300px] border-l border-gray-700 pl-2 ml-1' : 'w-0 opacity-0 max-w-0'}
          `}>
             {availableModels.map((model) => {
               const isActive = activeModelId === model.id;
               return (
                 <button
                   key={model.id}
                   onClick={() => onSelectModel(model.id, model.type)}
                   className={`
                     relative flex flex-col items-center justify-center w-8 h-8 rounded-lg border transition-all flex-shrink-0
                     ${isActive 
                       ? 'bg-gray-800 border-blue-500 text-blue-400' 
                       : 'bg-gray-900 border-gray-700 text-gray-500 hover:border-gray-500 hover:text-gray-300'}
                   `}
                   title={model.name}
                 >
                   {model.type === 'cloud' ? <Cloud className="w-4 h-4" /> : <Server className="w-4 h-4" />}
                   <span className="text-[7px] font-mono uppercase mt-0.5">{model.type === 'cloud' ? 'AI' : 'LOC'}</span>
                 </button>
               );
             })}
          </div>
        </div>

      </div>

      {/* Dynamic Label Under HUD */}
      {!hoveredSection && activeAgent && (
         <div className="animate-in fade-in slide-in-from-top-1 text-[10px] font-mono text-gray-500 flex items-center gap-1.5 bg-gray-900/80 px-2 py-0.5 rounded-full border border-gray-800">
            <span style={{ color: activeAgent.color }}>●</span>
            <span>{activeAgent.name}</span>
            <span className="text-gray-600">via</span>
            <span>{activeModel?.name}</span>
         </div>
      )}
    </div>
  );
};

export default AgentRadar;