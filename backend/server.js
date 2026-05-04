require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const Groq = require('groq-sdk');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// In-memory store: sessionId -> { text, messages }
const sessions = {};

// Multer — memory storage (no disk writes)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Only PDF files are allowed'));
  }
});

// POST /upload — parse PDF, store text, return session
app.post('/upload', upload.single('pdf'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No PDF uploaded' });

    const data = await pdfParse(req.file.buffer);
    const text = data.text.trim();

    if (!text) return res.status(400).json({ error: 'Could not extract text from PDF' });

    const sessionId = Date.now().toString(36) + Math.random().toString(36).slice(2);
    sessions[sessionId] = {
      filename: req.file.originalname,
      text: text.slice(0, 80000), // cap at ~80k chars to stay in context
      pages: data.numpages,
      messages: []
    };

    res.json({
      sessionId,
      filename: req.file.originalname,
      pages: data.numpages,
      preview: text.slice(0, 300)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /chat — ask a question about the PDF
app.post('/chat', async (req, res) => {
  try {
    const { sessionId, question } = req.body;
    if (!sessionId || !question) return res.status(400).json({ error: 'sessionId and question required' });

    const session = sessions[sessionId];
    if (!session) return res.status(404).json({ error: 'Session not found. Please re-upload your PDF.' });

    // Build messages array with system context + history + new question
    const systemPrompt = `You are a helpful assistant that answers questions about the following PDF document.

Document name: ${session.filename}
Pages: ${session.pages}

--- DOCUMENT CONTENT ---
${session.text}
--- END OF DOCUMENT ---

Answer questions based only on the document content. If the answer is not in the document, say so clearly. Be concise and helpful.`;

    session.messages.push({ role: 'user', content: question });

    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: systemPrompt },
        ...session.messages.slice(-10) // keep last 10 turns
      ],
      temperature: 0.3,
      max_tokens: 1024
    });

    const answer = completion.choices[0].message.content;
    session.messages.push({ role: 'assistant', content: answer });

    res.json({ answer, messageCount: session.messages.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /session — clear session
app.delete('/session/:id', (req, res) => {
  delete sessions[req.params.id];
  res.json({ ok: true });
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
