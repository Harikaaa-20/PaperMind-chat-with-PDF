import { useState, useRef, useEffect } from 'react';
import './App.css';

const API = '';

export default function App() {
  const [stage, setStage] = useState('upload'); // upload | chat
  const [session, setSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef();
  const bottomRef = useRef();
  const inputRef = useRef();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleFile = async (file) => {
    if (!file || file.type !== 'application/pdf') {
      setError('Please upload a PDF file.');
      return;
    }
    setError('');
    setUploading(true);
    const form = new FormData();
    form.append('pdf', file);
    try {
      const res = await fetch(`${API}/upload`, { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSession(data);
      setMessages([{
        role: 'assistant',
        content: `📄 **${data.filename}** loaded (${data.pages} page${data.pages !== 1 ? 's' : ''}).\n\nAsk me anything about this document!`
      }]);
      setStage('chat');
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const sendMessage = async () => {
    const q = input.trim();
    if (!q || loading) return;
    setInput('');
    setMessages(m => [...m, { role: 'user', content: q }]);
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: session.sessionId, question: q })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessages(m => [...m, { role: 'assistant', content: data.answer }]);
    } catch (err) {
      setError(err.message);
      setMessages(m => [...m, { role: 'assistant', content: `⚠️ ${err.message}`, isError: true }]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const reset = async () => {
    if (session) {
      fetch(`${API}/session/${session.sessionId}`, { method: 'DELETE' }).catch(() => {});
    }
    setSession(null);
    setMessages([]);
    setStage('upload');
    setError('');
    setInput('');
  };

  const formatMessage = (text) => {
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`(.*?)`/g, '<code>$1</code>')
      .replace(/\n/g, '<br/>');
  };

  return (
    <div className="app">
      <header className="header">
        <div className="logo">
          <span className="logo-icon">⬡</span>
          <span className="logo-text">PaperMind</span>
        </div>
        {stage === 'chat' && (
          <div className="header-right">
            <span className="doc-pill">
              <span className="doc-icon">📄</span>
              {session?.filename}
            </span>
            <button className="new-btn" onClick={reset}>+ New PDF</button>
          </div>
        )}
      </header>

      {stage === 'upload' && (
        <main className="upload-page">
          <div className="upload-hero">
            <div className="hero-badge">GROQ · LLAMA 3 · PDF</div>
            <h1 className="hero-title">
              Chat with<br />
              <span className="hero-accent">any PDF.</span>
            </h1>
            <p className="hero-sub">Upload a document. Ask questions. Get instant answers powered by LLM.</p>
          </div>

          <div
            className={`drop-zone ${dragOver ? 'drag-active' : ''} ${uploading ? 'uploading' : ''}`}
            onClick={() => !uploading && fileRef.current.click()}
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); }}
          >
            <input ref={fileRef} type="file" accept=".pdf" hidden onChange={e => handleFile(e.target.files[0])} />
            {uploading ? (
              <div className="upload-loading">
                <div className="spinner" />
                <span>Parsing PDF…</span>
              </div>
            ) : (
              <>
                <div className="drop-icon">⬆</div>
                <div className="drop-title">Drop your PDF here</div>
                <div className="drop-sub">or click to browse · max 10MB</div>
              </>
            )}
          </div>

          {error && <div className="error-msg">⚠ {error}</div>}

          <div className="feature-row">
            {['Multi-page support', 'Chat history', 'Powered by Llama 3'].map(f => (
              <div className="feature-chip" key={f}>{f}</div>
            ))}
          </div>
        </main>
      )}

      {stage === 'chat' && (
        <main className="chat-page">
          <div className="messages">
            {messages.map((m, i) => (
              <div key={i} className={`msg ${m.role} ${m.isError ? 'msg-error' : ''}`}>
                <div className="msg-avatar">{m.role === 'user' ? 'U' : '⬡'}</div>
                <div
                  className="msg-bubble"
                  dangerouslySetInnerHTML={{ __html: formatMessage(m.content) }}
                />
              </div>
            ))}
            {loading && (
              <div className="msg assistant">
                <div className="msg-avatar">⬡</div>
                <div className="msg-bubble typing">
                  <span /><span /><span />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {error && <div className="error-bar">⚠ {error}</div>}

          <div className="input-row">
            <input
              ref={inputRef}
              className="chat-input"
              placeholder="Ask anything about the document…"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
              disabled={loading}
            />
            <button
              className={`send-btn ${loading ? 'sending' : ''}`}
              onClick={sendMessage}
              disabled={loading || !input.trim()}
            >
              {loading ? '…' : '↑'}
            </button>
          </div>
        </main>
      )}
    </div>
  );
}
