import React, { useRef, useEffect, useState } from 'react';
import { Agent, Message } from '../types';
import { Send, Bot, User, Loader2, StopCircle, ExternalLink, ThumbsUp, AlertTriangle, Terminal, Info, Sparkles } from 'lucide-react';
import SwarmTimeline from './SwarmTimeline';
import AgentRadar, { ModelOption } from './AgentRadar';
import { telemetryService } from '../services/telemetryService';

interface ChatInterfaceProps {
  activeAgentId: string | null;
  agents: Agent[];
  messages: Message[];
  onSendMessage: (content: string) => void;
  isProcessing: boolean;
  isSwarmActive?: boolean;
  onStopSwarm?: () => void;
  isLocalLLM?: boolean;
  isLmStudioConnected?: boolean;
  statusText?: string;
  onLikeMessage?: (messageId: string, agentId: string) => void;
  onSelectAgent: (id: string | null) => void;
  // New Model Props
  availableModels: ModelOption[];
  activeModelId: string;
  onSelectModel: (modelId: string, type: 'cloud' | 'local') => void;
  levelUpAgentId?: string | null;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({
  activeAgentId,
  agents,
  messages,
  onSendMessage,
  isProcessing,
  isSwarmActive = false,
  onStopSwarm,
  isLocalLLM = false,
  isLmStudioConnected = false,
  statusText = '',
  onLikeMessage,
  onSelectAgent,
  availableModels,
  activeModelId,
  onSelectModel,
  levelUpAgentId
}) => {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const messageRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  const activeAgent = activeAgentId ? agents.find(a => a.id === activeAgentId) : null;
  const isLevelingUp = activeAgent && activeAgent.id === levelUpAgentId;

  useEffect(() => {
    if (!isProcessing) {
       bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isProcessing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isProcessing) return;
    onSendMessage(input);
    setInput('');
  };

  const scrollToMessage = (id: string) => {
    const element = messageRefs.current[id];
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element.classList.add('bg-gray-700/50');
      setTimeout(() => element.classList.remove('bg-gray-700/50'), 1500);
    }
  };

  const getAgentById = (id: string) => agents.find(a => a.id === id);

  return (
    <div className="flex flex-col h-full bg-gray-950 relative">
      {/* Header */}
      <div className="h-16 border-b border-gray-800 flex items-center justify-between px-6 bg-gray-900/50 backdrop-blur-sm z-20">
        {activeAgent ? (
          <div className="flex items-center gap-3 relative">
            <div className={`relative transition-all duration-500 ${isLevelingUp ? 'level-up-glow' : ''}`}>
               <img 
                src={activeAgent.avatar} 
                alt={activeAgent.name} 
                className={`w-10 h-10 rounded-lg bg-gray-800 object-cover transition-transform duration-500 ${isLevelingUp ? 'scale-110 ring-2 ring-yellow-400' : ''}`}
               />
               {isLevelingUp && (
                 <div className="absolute -top-3 -right-6 bg-gradient-to-r from-yellow-500 to-amber-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-bounce shadow-lg flex items-center gap-1 z-50 border border-yellow-300">
                    <Sparkles className="w-3 h-3 text-yellow-100" />
                    LEVEL UP!
                 </div>
               )}
            </div>
            
            <div>
              <h1 className="text-lg font-bold text-white leading-tight flex items-center gap-2">
                {activeAgent.name}
                {activeAgent.rankTitle && (
                  <div className="group relative inline-flex items-center">
                    <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border uppercase flex items-center gap-1 cursor-help transition-colors ${
                       isLevelingUp 
                         ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500 animate-pulse' 
                         : 'bg-yellow-900/30 text-yellow-500 border-yellow-800/50'
                    }`}>
                      {activeAgent.rankTitle}
                      <Info className="w-3 h-3 opacity-60 hover:opacity-100" />
                    </span>
                    
                    {/* Capability Tooltip */}
                    <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 w-56 p-3 bg-gray-900 border border-gray-700 rounded-lg shadow-xl z-50 invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-all duration-200 pointer-events-none">
                       <div className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-2 bg-gray-900 border-l border-b border-gray-700 rotate-45"></div>
                       <div className="text-xs font-bold text-yellow-500 mb-1 flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          Rank: {activeAgent.rankTitle}
                       </div>
                       <div className="text-[11px] text-gray-300 leading-relaxed">
                          {telemetryService.getRankDescription(activeAgent.rankTitle)}
                       </div>
                       <div className="mt-2 text-[10px] text-gray-500 border-t border-gray-800 pt-1 flex justify-between">
                          <span>Current Level: {activeAgent.level || 1}</span>
                          <span>XP: {activeAgent.xp || 0}</span>
                       </div>
                    </div>
                  </div>
                )}
              </h1>
              <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-gray-800 text-gray-400">
                {activeAgent.model}
              </span>
            </div>
          </div>
        ) : (
          <div>
            <h1 className="text-lg font-bold text-white leading-tight">Swarm Broadcast</h1>
            <p className="text-xs text-blue-400">
              {isSwarmActive ? "Autonomous Discussion Active" : "Messaging all active agents"}
            </p>
          </div>
        )}
        
        {isSwarmActive && onStopSwarm && (
           <button 
             onClick={onStopSwarm}
             className="flex items-center gap-2 px-3 py-1.5 bg-red-900/30 text-red-400 border border-red-800/50 rounded-lg hover:bg-red-900/50 transition-colors text-sm font-medium animate-pulse"
           >
             <StopCircle className="w-4 h-4" />
             Stop Swarm
           </button>
        )}
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 relative z-10">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-gray-500 opacity-50 select-none">
            <Bot className="w-16 h-16 mb-4" />
            <p className="text-lg">Swarm Ready. Awaiting Input.</p>
          </div>
        )}
        
        {messages.map((msg) => {
          const isUser = !msg.agentId && !msg.isSystem && !msg.isError;
          const agent = msg.agentId ? getAgentById(msg.agentId) : null;
          
          if (msg.isError) {
             return (
               <div key={msg.id} className="flex justify-center my-4" ref={(el) => { messageRefs.current[msg.id] = el; }}>
                 <div className="bg-red-950/50 border border-red-900/50 rounded-lg p-4 max-w-2xl w-full flex gap-3 text-red-200 shadow-lg">
                    <AlertTriangle className="w-6 h-6 text-red-500 flex-shrink-0" />
                    <div className="font-mono text-sm overflow-x-auto whitespace-pre-wrap">
                      <div className="font-bold text-red-400 mb-1">[RUNTIME ERROR DETECTED]</div>
                      {msg.content}
                    </div>
                 </div>
               </div>
             );
          }

          if (msg.isSystem) {
             return (
               <div key={msg.id} className="flex justify-center my-2" ref={(el) => { messageRefs.current[msg.id] = el; }}>
                 <div className="bg-gray-800/50 border border-gray-700/50 rounded px-3 py-1.5 text-xs text-gray-400 font-mono flex items-center gap-2">
                    <Terminal className="w-3 h-3" />
                    {msg.content}
                 </div>
               </div>
             );
          }

          return (
            <div 
              key={msg.id} 
              ref={(el) => { messageRefs.current[msg.id] = el; }}
              className={`flex gap-4 ${isUser ? 'justify-end' : 'justify-start'} transition-colors duration-500 rounded-xl p-2 group`}
            >
              {!isUser && (
                <div className="flex-shrink-0 mt-1">
                   {agent ? (
                     <div className="relative">
                       <img src={agent.avatar} className="w-8 h-8 rounded bg-gray-800" alt={agent.name} />
                       {agent.level && agent.level > 1 && (
                         <div className="absolute -bottom-1 -right-1 bg-gray-900 text-yellow-500 text-[9px] font-bold px-1 rounded border border-gray-700 shadow-sm">
                           Lvl{agent.level}
                         </div>
                       )}
                     </div>
                   ) : (
                     <div className="w-8 h-8 rounded bg-gray-800 flex items-center justify-center">
                       <Bot className="w-5 h-5 text-gray-400" />
                     </div>
                   )}
                </div>
              )}

              <div className={`max-w-[70%] flex flex-col gap-2 ${isUser ? 'items-end' : 'items-start'}`}>
                <div className={`relative rounded-2xl px-5 py-3 shadow-sm ${
                  isUser 
                    ? 'bg-blue-600 text-white rounded-br-none' 
                    : 'bg-gray-800 text-gray-200 rounded-bl-none border border-gray-700'
                }`}>
                  {!isUser && agent && (
                    <div className="text-xs font-bold mb-1 opacity-70 flex justify-between items-center" style={{ color: agent.color }}>
                      {agent.name}
                      <span className="text-[9px] opacity-60 uppercase">{agent.rankTitle}</span>
                    </div>
                  )}
                  <div className="whitespace-pre-wrap leading-relaxed">{msg.content}</div>
                  
                  {!isUser && agent && !msg.isLiked && onLikeMessage && (
                    <button 
                      onClick={() => onLikeMessage(msg.id, agent.id)}
                      className="absolute -right-8 bottom-0 p-1.5 text-gray-600 hover:text-green-400 hover:bg-gray-800 rounded-full opacity-0 group-hover:opacity-100 transition-all"
                      title="Mark as Helpful (+XP)"
                    >
                      <ThumbsUp className="w-4 h-4" />
                    </button>
                  )}
                  {msg.isLiked && (
                     <div className="absolute -right-6 bottom-1 text-green-500" title="Helpful!">
                       <ThumbsUp className="w-3 h-3 fill-current" />
                     </div>
                  )}
                </div>
                {msg.sources && msg.sources.length > 0 && (
                  <div className="bg-gray-900/50 border border-gray-800 rounded-lg p-2 max-w-full text-xs">
                    <div className="font-semibold text-gray-500 mb-1 px-1">Sources</div>
                    <div className="flex flex-wrap gap-2">
                      {msg.sources.map((source, idx) => (
                        <a 
                          key={idx}
                          href={source.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 px-2 py-1 bg-gray-800 hover:bg-gray-700 text-blue-400 rounded transition-colors truncate max-w-[200px]"
                        >
                          <ExternalLink className="w-3 h-3 flex-shrink-0" />
                          <span className="truncate">{source.title}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {isUser && (
                <div className="flex-shrink-0 mt-1">
                  <div className="w-8 h-8 rounded-full bg-blue-900 flex items-center justify-center">
                    <User className="w-5 h-5 text-blue-200" />
                  </div>
                </div>
              )}
            </div>
          );
        })}
        
        {isProcessing && (
          <div className="flex gap-4">
             <div className="w-8 h-8 rounded bg-gray-800 flex items-center justify-center animate-pulse">
               <Bot className="w-5 h-5 text-gray-400" />
             </div>
             <div className="bg-gray-800 rounded-2xl rounded-bl-none px-5 py-3 border border-gray-700 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                <span className="text-sm text-gray-400 italic">
                  {statusText || (isSwarmActive ? "Swarm deliberating..." : "Processing response...")}
                </span>
             </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <SwarmTimeline messages={messages} agents={agents} onMessageClick={scrollToMessage} />

      {/* Input Area with Discrete Radar HUD */}
      <div className="p-4 bg-gray-900 border-t border-gray-800 relative z-20">
        
        <AgentRadar 
          agents={agents} 
          activeAgentId={activeAgentId} 
          onSelectAgent={onSelectAgent}
          availableModels={availableModels}
          activeModelId={activeModelId}
          onSelectModel={onSelectModel}
        />

        <form onSubmit={handleSubmit} className="relative max-w-4xl mx-auto">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={activeAgent ? `Message ${activeAgent.name}...` : "Broadcast message to all agents..."}
            className="w-full bg-gray-800 text-white placeholder-gray-500 rounded-xl pl-5 pr-12 py-4 focus:outline-none focus:ring-2 focus:ring-blue-600/50 border border-gray-700 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={isProcessing}
          />
          <button
            type="submit"
            disabled={!input.trim() || isProcessing}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 text-white rounded-lg transition-colors"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
        <div className="text-center mt-2 text-xs flex items-center justify-center gap-2 text-gray-600">
           {/* Footer info moved to HUD hover logic mostly, keeping simple credit here */}
           <span>Swarm Node Active</span>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;