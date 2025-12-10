# Local Swarm Assistant (Hybrid AI Node)

**Local Swarm Assistant** is a production-grade React application that functions as an **Autonomous AI Swarm Node**. It is designed to orchestrate multiple AI agents—running both in the cloud (Google Gemini) and locally (LM Studio/Ollama)—to solve complex engineering tasks.

Unlike standard chat interfaces, this system features a **WebSocket Bridge**, **Token Compression**, and **Parallel Execution**, allowing it to act as an intelligent extension of your IDE (VS Code, Cursor, Claude Code).

---

## 🌟 Key Features

### 🚀 Performance Architecture
- **Skeleton-of-Thought (SoT)**: Breaks complex tasks into points and expands them **in parallel** using local LLMs. Reduces latency by ~60%.
- **Token Compression**: Integrated **LongLLMLingua** engine compresses prompts by 12-18x, allowing massive context windows (docs, entire files) without hitting API limits.
- **Medusa Decoding**: Optimized for speculative decoding on local models for 2-3x faster token generation.

### 🧠 Hybrid Intelligence
- **Cloud Agents**: Leverage **Gemini 3 Pro** for deep reasoning, security auditing, and architectural planning.
- **Local Agents**: Route privacy-sensitive or creative tasks to local models (Llama 3, Mistral, Gemma) via **LM Studio**.
- **Mixed Swarm**: Cloud and Local agents debate and collaborate in the same timeline.

### ⚡ "Swinging Door" Orchestration
- **Dynamic Turn-Taking**: No rigid round-robin. The system analyzes conversation context to decide which agent should speak next.
- **Urgency Interrupts**: Security agents can "barge in" if vulnerable code is detected.

### 🔌 IDE Bridge & Source of Truth (SoT)
- **WebSocket Pipe (`:1234`)**: High-throughput bridge (up to 50MB) allows external tools (Claude Code, CI/CD pipelines) to inject entire codebases as context.
- **SoT Injection**: The swarm answers based on the *exact* state of your files, not hallucinations.

### 💾 Long-Term Memory & File System
- **Semantic Recall**: Uses `IndexedDB` and local TF-IDF/Jaccard scoring to recall conversations from days or weeks ago.
- **Full-Duplex I/O**: Agents can **Read**, **Write**, and **List** files on your local machine (scoped to project root) to refactor code autonomously.

### 🎮 Telemetry & Prestige System
- **Self-Learning**: Agents earn XP for participation and user feedback (Thumbs Up).
- **Rank Evolution**: Agents evolve from *Novice* to *Singularity*. Higher ranks unlock authoritative personas and deeper context usage.

---

## 🛠️ Installation & Setup

### Prerequisites
- Node.js v18+
- Google Gemini API Key
- Python 3.9+ (For compression engine)
- (Optional) LM Studio for local inference

### 1. Clone & Install
```bash
git clone <repo-url>
cd local-swarm-assistant
npm install
```

### 2. Environment Configuration
Create a `.env` file in the root directory:
```env
# Required for Cloud Agents
API_KEY=your_google_gemini_api_key_here
```

### 3. Setup Python Engine (Compression)
The proxy uses a local Python script for LongLLMLingua compression.
```bash
# In project root
python -m venv venv
# Activate venv (Windows: venv\Scripts\activate, Mac/Linux: source venv/bin/activate)
pip install llmlingua
```

### 4. Start the System
You need to run **two** processes: the React frontend and the Node.js Proxy.

**Terminal 1 (Frontend):**
```bash
npm run dev
```

**Terminal 2 (Proxy & Bridge):**
```bash
npm run proxy
```

Access the UI at: `http://localhost:3000`

---

## 🕹️ Interface Guide

### Command HUD (Agent Radar)
Located at the bottom of the screen, this "Dynamic Island" allows you to:
- **Select Agents**: Hover over the user icon to see specific agents. Click to target them directly.
- **Select Models**: Hover over the CPU/Cloud icon to switch between Gemini (Cloud) and LM Studio (Local) models instantly.

### Sidebar Utilities
- **Skeleton-of-Thought**: Toggle parallel generation on/off.
- **Prompt Compression**: Toggle context compression on/off.
- **Task Manager**: Manage your local todo list.
- **Workflow Simulator**: Test the "Self-Healing" debugging loop.

---

## 🔗 Hybrid Mode (Local LLM Setup)

To use privacy-focused local agents:

1. Download & Install [LM Studio](https://lmstudio.ai/).
2. Load a model (e.g., `Hermes-2-Pro-Llama-3`).
3. Open the **Local Server** tab (Double arrow icon).
4. Set the **Port** to `1235` (The Proxy forwards 1234 -> 1235).
5. Enable "Cross-Origin-Resource-Sharing (CORS)".
6. Click **Start Server**.
7. In the Swarm Web UI HUD, select a Local Model.

---

## 🧩 Architecture Diagram

```mermaid
graph TD
    User[User / IDE] -->|HTTP/WS| Proxy[Node.js Proxy :1234]
    Proxy -->|WS Bridge| App[React App :3000]
    Proxy -->|FS Ops| Disk[Local File System]
    Proxy -->|Spawn| Python[LLMLingua Engine]
    Proxy -->|REST| LocalLLM[LM Studio :1235]
    
    subgraph Swarm Node
        App -->|Context| Memory[IndexedDB]
        App -->|API| CloudLLM[Google Gemini API]
        App -->|Orchestration| Logic[SoT & Swinging Door]
    end
    
    Logic --Parallel Req--> Proxy
    Logic --Selects--> AgentA[Security (Cloud)]
    Logic --Selects--> AgentB[Privacy (Local)]
    
    AgentA --Reads--> Memory
    AgentB --Writes--> Disk
```
