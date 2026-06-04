# 📄 RAG Document Q&A System

> Upload any PDF, Word doc, or text file and chat with it using natural language. Built with FastAPI, LangChain, ChromaDB, and React.

![Demo](docs/demo.gif)

## ✨ Features

- 📤 **Multi-file upload** — drag & drop PDFs, DOCX, TXT, Markdown
- 💬 **Conversational Q&A** — follow-up questions with full memory
- 🔍 **Source citations** — every answer shows which page it came from
- ⚡ **Fast retrieval** — ChromaDB vector store with OpenAI embeddings
- 🧠 **Conversation memory** — remembers last 10 exchanges per session
- 🗂️ **Multi-document sessions** — chat across multiple uploaded files at once
- 🐳 **Docker ready** — one command to run everything

## 🏗️ Architecture

```
┌─────────────────┐     ┌──────────────────────────────────────┐
│  React Frontend │────▶│          FastAPI Backend              │
│  (Vite + TW)    │     │                                      │
└─────────────────┘     │  ┌─────────────┐  ┌──────────────┐  │
                         │  │  LangChain  │  │  ChromaDB    │  │
                         │  │  RAG Chain  │  │  Vector DB   │  │
                         │  └──────┬──────┘  └──────┬───────┘  │
                         │         │                 │          │
                         │  ┌──────▼─────────────────▼──────┐  │
                         │  │         OpenAI API             │  │
                         │  │  gpt-4o-mini + embeddings      │  │
                         │  └───────────────────────────────┘  │
                         └──────────────────────────────────────┘
```

## 🚀 Quick Start

### Option 1: Docker (Recommended)

```bash
git clone https://github.com/YOUR_USERNAME/rag-document-qa
cd rag-document-qa

# Set your OpenAI key
cp backend/.env.example backend/.env
echo "OPENAI_API_KEY=sk-your-key-here" > backend/.env

# Run everything
docker-compose up --build
```

Open http://localhost:3000

### Option 2: Manual Setup

**Backend**
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY
uvicorn app.main:app --reload
```

**Frontend**
```bash
cd frontend
npm install
npm run dev
```

## 📡 API Reference

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | Health check |
| `/api/documents/upload` | POST | Upload a document |
| `/api/documents/{session_id}` | GET | Get session info |
| `/api/documents/{session_id}` | DELETE | Clear session |
| `/api/chat/` | POST | Ask a question |
| `/api/chat/history/{session_id}` | GET | Get chat history |

**Upload a document:**
```bash
curl -X POST http://localhost:8000/api/documents/upload \
  -F "file=@your-document.pdf"
```

**Ask a question:**
```bash
curl -X POST http://localhost:8000/api/chat/ \
  -H "Content-Type: application/json" \
  -d '{"session_id": "YOUR_SESSION_ID", "question": "What is the main topic?"}'
```

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| LLM | OpenAI GPT-4o-mini |
| Embeddings | OpenAI text-embedding-3-small |
| RAG Framework | LangChain |
| Vector DB | ChromaDB |
| Backend | FastAPI + Python 3.12 |
| Frontend | React 18 + Vite + Tailwind CSS |
| Containerization | Docker + Docker Compose |

## 📁 Project Structure

```
rag-document-qa/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app entry point
│   │   ├── api/
│   │   │   ├── documents.py     # Upload endpoints
│   │   │   ├── chat.py          # Q&A endpoints
│   │   │   └── health.py        # Health check
│   │   └── services/
│   │       └── rag_service.py   # LangChain RAG logic
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── App.jsx              # Main React component
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
└── docker-compose.yml
```

## 🔧 Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `OPENAI_API_KEY` | Your OpenAI API key | Required |

## 💡 Use Cases

- **Legal firms** — search contracts and case documents
- **Researchers** — query academic papers
- **Finance teams** — analyze annual reports
- **HR** — search employee handbooks and policies
- **Students** — study from textbooks and lecture notes

## 📜 License

MIT License — free to use, modify, and distribute.

---

Built by [Rizwan E.](https://www.upwork.com/freelancers/~01ffd5c6cd18671b7b) · AI Engineer for hire
