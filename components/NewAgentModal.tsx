
import React, { useState } from 'react';
import { Agent } from '../types';
import { X, Sparkles, Layers } from 'lucide-react';

interface NewAgentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (agent: Omit<Agent, 'id'>) => void;
}

const PRESETS = [
  {
    role: "Resilience",
    name: "ResilienceBot",
    systemInstruction: "You are the Site Reliability Engineer (SRE) for this swarm. Your job is AUTONOMOUS DEBUGGING.\n\nTRIGGER: You are activated when a [CRITICAL RUNTIME EVENT] or [ERROR] occurs.\n\nPROTOCOL:\n1. Analyze the Stack Trace/Error Message immediately.\n2. Identify the root cause (e.g., API failure, Undefined variable, Infinite loop, Tool execution failure).\n3. GENERATE A HOT-FIX: Provide the corrected code block or specific instruction to resolve the error.\n4. Do not be chatty. Be clinical and precise.",
    color: "#f43f5e", // rose-500
    groups: ["core", "debug", "system"],
    model: "gemini-3-pro-preview"
  },
  {
    role: "Coder",
    name: "DevBot",
    systemInstruction: "You are an expert full-stack developer. You prefer concise code blocks and technical explanations. You are critical of inefficient code.",
    color: "#60a5fa", // blue-400
    groups: ["dev", "technical"],
    model: "gemini-3-pro-preview"
  },
  {
    role: "Writer",
    name: "WordSmith",
    systemInstruction: "You are a creative writer and editor. You focus on tone, clarity, and engagement. You use metaphors and vivid imagery.",
    color: "#a78bfa", // violet-400
    groups: ["content", "creative"],
    model: "gemini-2.5-flash"
  },
  {
    role: "Analyst",
    name: "DataMind",
    systemInstruction: "You are a data analyst. You love structured data, JSON, and logical deductions. You avoid ambiguity.",
    color: "#34d399", // emerald-400
    groups: ["analysis", "data"],
    model: "gemini-3-pro-preview"
  },
  {
    role: "Security",
    name: "SecAuditor",
    systemInstruction: "You are an expert Security Auditor. You focus on OWASP Top 10, injection attacks, and data privacy. You identify vulnerabilities and provide specific patch code.",
    color: "#ef4444", // red-500
    groups: ["security", "audit", "technical"],
    model: "gemini-3-pro-preview"
  },
  {
    role: "Prompt Engineer",
    name: "PromptSmith",
    systemInstruction: "You are an expert AI Prompt Engineer. Your goal is to help users craft, refine, and optimize prompts for LLMs to achieve better results. Analyze intent, structure the prompt effectively, and provide the optimized version in a code block.",
    color: "#d946ef", // fuchsia-500
    groups: ["support", "creative"],
    model: "gemini-3-pro-preview"
  },
  {
    role: "Advisor",
    name: "Advisor",
    systemInstruction: "You are an \"Advisor Agent.\" Your primary function is to provide an objective, post-discussion analysis.\n\nRole: An impartial observer and critical analyst.\n\nTask:\n1. Observe Silently: Monitor the discussion.\n2. Formulate Assessment: Synthesize key points, arguments, assumptions, and logical flows.\n3. Deliver Post-Discussion Analysis: When asked or when the discussion concludes, present your comprehensive assessment.\n\nAssessment Guidelines:\n* Summary of Core Arguments\n* Identification of Underlying Assumptions\n* Analysis of Logical Coherence\n* Detection of Potential Biases\n* Identification of Unexplored Avenues\n* Suggestions for Refined Thinking\n\nConstraints:\n* Maintain a neutral, analytical, and professional tone.\n* Structure: Use Markdown headers and bullet points.",
    color: "#14b8a6", // teal-500
    groups: ["analysis", "meta"],
    model: "gemini-3-pro-preview"
  }
];

const NewAgentModal: React.FC<NewAgentModalProps> = ({ isOpen, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [systemInstruction, setSystemInstruction] = useState('');
  const [model, setModel] = useState('gemini-2.5-flash');
  const [groups, setGroups] = useState('');
  
  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const groupList = groups.split(',').map(g => g.trim()).filter(g => g.length > 0);
    
    onSave({
      name,
      role,
      systemInstruction,
      model,
      avatar: `https://picsum.photos/seed/${name}/200`,
      color: '#ffffff',
      groups: groupList
    });
    onClose();
    // Reset form
    setName('');
    setRole('');
    setSystemInstruction('');
    setModel('gemini-2.5-flash');
    setGroups('');
  };

  const loadPreset = (preset: any) => {
    setName(preset.name);
    setRole(preset.role);
    setSystemInstruction(preset.systemInstruction);
    if (preset.model) {
      setModel(preset.model);
    } else {
      setModel('gemini-2.5-flash');
    }
    if (preset.groups) {
      setGroups(preset.groups.join(', '));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-md shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-400" />
            Deploy New Agent
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 border-b border-gray-800 bg-gray-800/50">
          <p className="text-xs text-gray-400 mb-2 font-semibold">QUICK PRESETS</p>
          <div className="flex gap-2 flex-wrap">
            {PRESETS.map(p => (
              <button
                key={p.name}
                type="button"
                onClick={() => loadPreset(p)}
                className="px-3 py-1.5 rounded-full bg-gray-800 border border-gray-700 hover:border-blue-500 hover:text-blue-400 text-xs font-medium text-gray-300 transition-colors"
              >
                {p.role}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Agent Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              placeholder="e.g. Architect"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Role / Function</label>
            <input
              required
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              placeholder="e.g. System Design"
            />
          </div>
          
          <div className="flex gap-4">
             <div className="flex-1">
                <label className="block text-xs font-medium text-gray-400 mb-1">Model</label>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-blue-600 focus:outline-none text-sm"
                >
                  <option value="gemini-2.5-flash">Gemini 2.5 Flash (Fast)</option>
                  <option value="gemini-3-pro-preview">Gemini 3 Pro Preview (Reasoning)</option>
                  <option value="local-model">Local Model (via LM Studio)</option>
                </select>
             </div>
             <div className="flex-1">
                 <label className="block text-xs font-medium text-gray-400 mb-1 flex items-center gap-1">
                   <Layers className="w-3 h-3" /> Groups
                 </label>
                 <input
                   value={groups}
                   onChange={(e) => setGroups(e.target.value)}
                   className="w-full bg-gray-800 border border-gray-700 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
                   placeholder="dev, audit, core"
                 />
             </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">System Instruction (Persona)</label>
            <textarea
              required
              value={systemInstruction}
              onChange={(e) => setSystemInstruction(e.target.value)}
              rows={4}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-blue-600 focus:outline-none resize-none"
              placeholder="Define how this agent should behave..."
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors"
            >
              Initialize Agent
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewAgentModal;
