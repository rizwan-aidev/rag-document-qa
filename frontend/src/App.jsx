import { useState, useRef, useEffect } from "react";
import axios from "axios";
import { useDropzone } from "react-dropzone";
import ReactMarkdown from "react-markdown";
import { Upload, Send, FileText, Trash2, Loader2, Bot, User, ChevronDown } from "lucide-react";

const API = "http://localhost:8000/api";

export default function App() {
  const [sessionId, setSessionId] = useState(null);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { "application/pdf": [".pdf"], "text/plain": [".txt"], "text/markdown": [".md"], "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"] },
    maxFiles: 10,
    onDrop: async (files) => {
      setError(null);
      setUploading(true);
      for (const file of files) {
        try {
          const form = new FormData();
          form.append("file", file);
          if (sessionId) form.append("session_id", sessionId);
          const res = await axios.post(`${API}/documents/upload`, form);
          if (!sessionId) setSessionId(res.data.session_id);
          setUploadedFiles(prev => [...prev, file.name]);
          setMessages(prev => [...prev, {
            role: "system",
            content: `✅ **${file.name}** uploaded — ${res.data.chunks_created} chunks indexed.`
          }]);
        } catch (e) {
          setError(e.response?.data?.detail || `Failed to upload ${file.name}`);
        }
      }
      setUploading(false);
    }
  });

  const sendMessage = async () => {
    if (!input.trim() || !sessionId || loading) return;
    const question = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: question }]);
    setLoading(true);
    setError(null);
    try {
      const res = await axios.post(`${API}/chat/`, { session_id: sessionId, question });
      setMessages(prev => [...prev, {
        role: "assistant",
        content: res.data.answer,
        sources: res.data.sources
      }]);
    } catch (e) {
      setError(e.response?.data?.detail || "Failed to get answer.");
    }
    setLoading(false);
  };

  const clearAll = async () => {
    if (sessionId) {
      try { await axios.delete(`${API}/documents/${sessionId}`); } catch {}
    }
    setSessionId(null);
    setUploadedFiles([]);
    setMessages([]);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center">
            <FileText className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-semibold text-gray-900 text-sm">RAG Document Q&A</h1>
            <p className="text-xs text-gray-500">Powered by OpenAI + LangChain</p>
          </div>
        </div>
        {uploadedFiles.length > 0 && (
          <button onClick={clearAll} className="flex items-center gap-1.5 text-xs text-red-500 hover:text-red-700 transition-colors">
            <Trash2 className="w-3.5 h-3.5" /> Clear session
          </button>
        )}
      </header>

      <div className="flex flex-1 overflow-hidden max-w-5xl mx-auto w-full gap-0">
        {/* Sidebar */}
        <aside className="w-64 border-r border-gray-200 bg-white flex flex-col p-4 gap-4">
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all ${isDragActive ? "border-blue-500 bg-blue-50" : "border-gray-300 hover:border-blue-400 hover:bg-gray-50"}`}
          >
            <input {...getInputProps()} />
            {uploading ? (
              <Loader2 className="w-6 h-6 text-blue-500 animate-spin mx-auto mb-2" />
            ) : (
              <Upload className="w-6 h-6 text-gray-400 mx-auto mb-2" />
            )}
            <p className="text-xs text-gray-600 font-medium">
              {uploading ? "Processing..." : isDragActive ? "Drop files here" : "Upload documents"}
            </p>
            <p className="text-xs text-gray-400 mt-1">PDF, DOCX, TXT, MD</p>
          </div>

          {uploadedFiles.length > 0 && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-2">UPLOADED FILES</p>
              <div className="space-y-1">
                {uploadedFiles.map((f, i) => (
                  <div key={i} className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                    <FileText className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    <span className="text-xs text-gray-700 truncate">{f}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-auto">
            <p className="text-xs text-gray-400">
              {sessionId ? `Session active` : "Upload a file to start"}
            </p>
          </div>
        </aside>

        {/* Chat area */}
        <main className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <Bot className="w-12 h-12 text-gray-300 mb-3" />
                <p className="text-gray-500 font-medium">Upload a document to get started</p>
                <p className="text-gray-400 text-sm mt-1">You can upload PDFs, Word docs, or text files</p>
                <div className="mt-6 grid grid-cols-2 gap-2 max-w-sm">
                  {["What is the main topic?", "Summarize this document", "List key points", "What are the conclusions?"].map(q => (
                    <button
                      key={q}
                      onClick={() => { if (sessionId) setInput(q); }}
                      className="text-xs text-gray-600 border border-gray-200 rounded-lg p-2 hover:bg-gray-50 transition-colors text-left"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                {msg.role !== "user" && (
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-1 ${msg.role === "system" ? "bg-green-100" : "bg-blue-600"}`}>
                    {msg.role === "system" ? "📄" : <Bot className="w-4 h-4 text-white" />}
                  </div>
                )}
                <div className={`max-w-lg rounded-2xl px-4 py-3 ${msg.role === "user" ? "bg-blue-600 text-white" : "bg-white border border-gray-200 text-gray-800"}`}>
                  <div className="text-sm prose prose-sm max-w-none">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-100">
                      <p className="text-xs text-gray-400 font-medium mb-1">Sources</p>
                      {msg.sources.map((s, si) => (
                        <div key={si} className="text-xs text-gray-500 bg-gray-50 rounded p-2 mb-1">
                          <span className="font-medium">Page {s.page}:</span> {s.snippet}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                {msg.role === "user" && (
                  <div className="w-7 h-7 bg-gray-200 rounded-full flex items-center justify-center shrink-0 mt-1">
                    <User className="w-4 h-4 text-gray-600" />
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex gap-3">
                <div className="w-7 h-7 bg-blue-600 rounded-full flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div className="bg-white border border-gray-200 rounded-2xl px-4 py-3 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
                  <span className="text-sm text-gray-500">Thinking...</span>
                </div>
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
                ⚠️ {error}
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="border-t border-gray-200 bg-white px-4 py-3">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && !e.shiftKey && sendMessage()}
                placeholder={sessionId ? "Ask a question about your document..." : "Upload a document first..."}
                disabled={!sessionId || loading}
                className="flex-1 border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-400"
              />
              <button
                onClick={sendMessage}
                disabled={!sessionId || loading || !input.trim()}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white rounded-xl px-4 py-2.5 transition-colors flex items-center gap-1.5"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
