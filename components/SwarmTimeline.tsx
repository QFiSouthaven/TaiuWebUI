
import React, { useMemo, useState } from 'react';
import { Message, Agent } from '../types';
import { Activity, Zap, AlignCenter, AlertCircle } from 'lucide-react';

interface SwarmTimelineProps {
  messages: Message[];
  agents: Agent[];
  onMessageClick: (messageId: string) => void;
}

const SwarmTimeline: React.FC<SwarmTimelineProps> = ({ messages, agents, onMessageClick }) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // 1. Calculate Metrics based on heuristics
  const dataPoints = useMemo(() => {
    return messages.map((msg, index) => {
      const agent = agents.find(a => a.id === msg.agentId);
      const prevMsg = messages[index - 1];
      
      // Heuristic 1: Impact (Cyan) - Based on content length, source usage, and tool usage
      let impactScore = Math.min((msg.content.length / 500) * 100, 100);
      if (msg.sources?.length) impactScore = Math.min(impactScore + 20, 100);
      if (msg.isThinking) impactScore = Math.min(impactScore + 10, 100);

      // Heuristic 2: Sequential Flow (Purple) - Time delta and turn-taking logic
      let flowScore = 80;
      if (prevMsg) {
        const timeDiff = msg.timestamp - prevMsg.timestamp;
        // Penalize if too fast (spamming) or too slow (lag)
        if (timeDiff < 1000) flowScore -= 20; 
        if (timeDiff > 60000) flowScore -= 10;
        // Bonus for alternating speakers
        if (prevMsg.agentId !== msg.agentId) flowScore += 10;
      }

      // Heuristic 3: Consistency (Orange) - Role adherence proxy (length vs system instruction)
      let consistencyScore = 90;
      if (agent) {
         // Simple heuristic: Does the response length vaguely match the instruction complexity?
         const complexityRatio = msg.content.length / (agent.systemInstruction.length || 1);
         if (complexityRatio < 0.1) consistencyScore -= 30; // Too short for role?
      } else {
          // User messages are always consistent with themselves
          consistencyScore = 100;
      }

      return {
        id: msg.id,
        agentName: agent ? agent.name : 'User',
        agentColor: agent ? agent.color : '#3b82f6',
        impact: Math.max(10, Math.min(100, impactScore)),
        flow: Math.max(10, Math.min(100, flowScore)),
        consistency: Math.max(10, Math.min(100, consistencyScore)),
        contentSnippet: msg.content.substring(0, 50) + '...'
      };
    });
  }, [messages, agents]);

  if (dataPoints.length === 0) return null;

  // Dimensions
  const height = 120;
  const widthPerPoint = 60;
  const totalWidth = Math.max(dataPoints.length * widthPerPoint, 100);
  const padding = 20;

  // Helper to create path string
  const createPath = (key: 'impact' | 'flow' | 'consistency') => {
    return dataPoints.map((pt, i) => {
      const x = padding + i * widthPerPoint;
      const y = height - (pt[key] / 100) * (height - 40) - 20;
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');
  };

  return (
    <div className="w-full bg-gray-900 border-t border-gray-800 p-3 select-none">
      <div className="flex justify-between items-center mb-2 px-2">
        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2">
          <Activity className="w-4 h-4" />
          Swarm Impact Timeline
        </h3>
        <div className="flex gap-4 text-[10px] font-mono">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.6)]"></div>
            <span className="text-cyan-400">Impact</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-purple-400 shadow-[0_0_8px_rgba(192,132,252,0.6)]"></div>
            <span className="text-purple-400">Flow</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-orange-400 shadow-[0_0_8px_rgba(251,146,60,0.6)]"></div>
            <span className="text-orange-400">Consistency</span>
          </div>
        </div>
      </div>

      <div className="relative w-full overflow-x-auto custom-scrollbar h-[140px] bg-gray-950/50 rounded-lg border border-gray-800/50">
        <svg 
          width={totalWidth + padding * 2} 
          height={height} 
          className="absolute top-0 left-0"
        >
          {/* Grid Lines */}
          <line x1="0" y1={height * 0.25} x2="100%" y2={height * 0.25} stroke="#1f2937" strokeWidth="1" strokeDasharray="4" />
          <line x1="0" y1={height * 0.5} x2="100%" y2={height * 0.5} stroke="#1f2937" strokeWidth="1" strokeDasharray="4" />
          <line x1="0" y1={height * 0.75} x2="100%" y2={height * 0.75} stroke="#1f2937" strokeWidth="1" strokeDasharray="4" />

          {/* Paths */}
          <path d={createPath('impact')} fill="none" stroke="#22d3ee" strokeWidth="2" className="drop-shadow-[0_0_2px_rgba(34,211,238,0.5)]" />
          <path d={createPath('flow')} fill="none" stroke="#c084fc" strokeWidth="2" className="drop-shadow-[0_0_2px_rgba(192,132,252,0.5)]" />
          <path d={createPath('consistency')} fill="none" stroke="#fb923c" strokeWidth="2" className="drop-shadow-[0_0_2px_rgba(251,146,60,0.5)]" />

          {/* Interactive Nodes */}
          {dataPoints.map((pt, i) => {
            const x = padding + i * widthPerPoint;
            // Calculate a representative Y for the dot (average or max)
            const yImpact = height - (pt.impact / 100) * (height - 40) - 20;
            
            // Check for alignment issue (if any score is very low)
            const isMisaligned = pt.consistency < 40 || pt.flow < 40;

            return (
              <g 
                key={pt.id} 
                onClick={() => onMessageClick(pt.id)}
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex(null)}
                className="cursor-pointer transition-opacity duration-200"
                style={{ opacity: hoveredIndex !== null && hoveredIndex !== i ? 0.3 : 1 }}
              >
                {/* Vertical Marker Line */}
                <line x1={x} y1="0" x2={x} y2={height} stroke={pt.agentColor} strokeWidth="1" strokeOpacity="0.2" />
                
                {/* Impact Node */}
                <circle cx={x} cy={yImpact} r={isMisaligned ? 6 : 4} fill="#111827" stroke={isMisaligned ? "#ef4444" : "#22d3ee"} strokeWidth="2" />
                
                {/* Alert Icon for Misalignment */}
                {isMisaligned && (
                   <text x={x - 6} y={height - 5} fill="#ef4444" fontSize="10">⚠️</text>
                )}

                {/* Tooltip Overlay */}
                {hoveredIndex === i && (
                  <foreignObject x={Math.min(x + 10, totalWidth - 180)} y={10} width="180" height="100">
                    <div className="bg-gray-900 border border-gray-700 rounded-lg p-2 text-[10px] shadow-xl z-50">
                      <div className="font-bold text-white mb-1 border-b border-gray-800 pb-1">{pt.agentName}</div>
                      <div className="flex justify-between text-cyan-400"><span>Impact:</span> <span>{pt.impact.toFixed(0)}</span></div>
                      <div className="flex justify-between text-purple-400"><span>Flow:</span> <span>{pt.flow.toFixed(0)}</span></div>
                      <div className="flex justify-between text-orange-400"><span>Consistency:</span> <span>{pt.consistency.toFixed(0)}</span></div>
                      {isMisaligned && (
                        <div className="mt-1 text-red-400 font-bold flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" /> Misalignment Detected
                        </div>
                      )}
                      <div className="text-gray-500 mt-1 italic truncate">{pt.contentSnippet}</div>
                    </div>
                  </foreignObject>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export default SwarmTimeline;
