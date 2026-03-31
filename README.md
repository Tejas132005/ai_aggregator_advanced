# AI Multi-Model Chat Aggregator 🤖

A production-ready web application that aggregates responses from multiple Large Language Models (LLMs) in parallel, presented in a ChatGPT-style conversational interface with persistent history.

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | FastAPI (Async), LangChain, LangGraph, Ollama, Groq API |
| **Database** | SQLAlchemy + SQLite3 (via aiosqlite) |
| **Frontend** | Vanilla HTML/CSS/JavaScript, Bootstrap 5 |
| **Security** | python-dotenv (API keys never reach the frontend) |

## 🤖 Integrated Models

| # | Model | Source | Config |
|---|-------|--------|--------|
| 1 | LLaMA 3.2 | Ollama (local) | `OLLAMA_BASE_URL` |
| 2 | Gemma 3 | Ollama (local) | `OLLAMA_BASE_URL` |
| 3 | Llama-3.3-70b | Groq Cloud API | `GROQ_API_KEY` |

## 📁 Project Structure

```text
multi_modal_project/
├── backend/
│   ├── main.py                  # FastAPI server, API routes, DB lifecycle
│   ├── models/
│   │   └── database.py          # SQLAlchemy models (Conversation, Message)
│   ├── schemas/
│   │   └── chat.py              # Pydantic request/response schemas
│   ├── services/
│   │   ├── llama_service.py     # LLaMA 3.2 via Ollama
│   │   ├── gemma_service.py     # Gemma 3 via Ollama
│   │   └── groq_service.py      # Groq cloud API
│   ├── graph/
│   │   └── langgraph_flow.py    # LangGraph orchestrator (parallel execution)
│   ├── utils/
│   │   └── logger.py            # Persistent logging utility
│   ├── logs/
│   │   └── chat_aggregator.log  # Append-only log file
│   ├── requirements.txt
│   ├── .env                     # API keys (DO NOT COMMIT)
│   └── .env.example
├── frontend/
│   ├── index.html               # Main chat UI
│   ├── style.css                # Premium dark theme
│   └── script.js                # Async SPA logic, history, tab switching
└── README.md
```

## 🗄️ Database Schema

### `conversations` table
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER (PK) | Auto-increment |
| title | VARCHAR | Derived from first prompt (first 30 chars) |
| created_at | DATETIME | Timestamp |

### `messages` table
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER (PK) | Auto-increment |
| conversation_id | INTEGER (FK) | Links to conversations.id |
| prompt | TEXT | User's input |
| model_name | VARCHAR | Model key (llama, gemma, groq) |
| response | TEXT | Model's response |
| error | TEXT (nullable) | Error message if model failed |
| timestamp | DATETIME | Timestamp |

## ✨ Features

- **Parallel Processing**: Concurrent model calls using `asyncio.gather` and LangGraph state management.
- **Persistent Chat History**: All conversations and responses saved to SQLite via SQLAlchemy.
- **Conversational UI**: ChatGPT-style message feed with user prompts and AI responses.
- **Model Tab Switching**: Toggle between model responses within a single turn without extra API calls.
- **Right-Side Sidebar**: Lists all previous conversations; click to reload full thread history.
- **New Chat**: Instantly clear the UI state and start a fresh conversation thread.
- **Local Delete**: Three-dot menu on history items to hide conversations client-side (via localStorage) without deleting from the database.
- **Fault Tolerance**: Failure in one model does not disrupt other model responses.
- **Premium Design**: Dark theme with smooth transitions, custom scrollbars, and responsive layout.
- **Persistent Logging**: Append-only log file capturing HTTP requests, model inputs/outputs, and errors.
- **Zero Page Reloads**: Fully asynchronous SPA — the page never refreshes during interaction.

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/chat` | Submit prompt to selected models; returns responses and conversation ID |
| GET | `/conversations` | List all conversations (for sidebar) |
| GET | `/conversations/{id}` | Load full history of a specific conversation |
| DELETE | `/conversations/{id}` | Delete a conversation and its messages from DB |

## 🚀 Setup Instructions

### 1. Install Ollama Models (for local models)
Ensure [Ollama](https://ollama.com/) is installed and running.
```bash
ollama pull llama3.2
ollama pull gemma3
```

### 2. Configure Environment Variables
```bash
cd backend
cp .env.example .env
```
Edit `.env` and add your keys:
```env
GROQ_API_KEY=your_groq_api_key_here
OLLAMA_BASE_URL=http://localhost:11434
```

### 3. Install Dependencies
```bash
cd backend
pip install -r requirements.txt
```

### 4. Start the Backend Server
```bash
cd backend
python main.py
# Server runs at http://localhost:8000
# Database auto-initializes on first launch
```

### 5. Open the Frontend
Open `frontend/index.html` in any modern browser, or use a local file server:
```bash
cd frontend
python -m http.server 8080
```
Then visit `http://localhost:8080` in your browser.

> **Note**: If using VS Code Live Server, it may auto-reload the page when backend files change (like the SQLite DB or log files). For the best experience, serve the frontend separately or exclude `backend/` from Live Server's watch list.

## ⚠️ Known Considerations

- **Server Restart Required**: Changes to backend code require restarting `python main.py`.
- **Port Conflicts**: Ensure only one instance of the backend is running on port 8000. Kill zombie processes with `Stop-Process -Name "python" -Force` (PowerShell).
- **CUDA Warnings**: Triton/CUDA warnings on startup are harmless and can be ignored if not using GPU acceleration.

---
Built with FastAPI, LangChain, LangGraph, and Vanilla JavaScript.
