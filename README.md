# PaperMind Chat with PDF

PaperMind is a simple React and Node.js app that lets you upload a PDF and ask questions about it. The backend extracts text from the PDF and uses the Groq API to generate answers grounded in the document.

## Features

- Upload PDF files up to 10MB
- Ask questions about the uploaded document
- Keep short chat history for follow-up questions
- React frontend with an Express backend
- Groq Llama model integration

## Tech Stack

- Frontend: React
- Backend: Node.js, Express, Multer, pdf-parse
- AI: Groq API

## Setup

Clone the project:

```bash
git clone https://github.com/Harikaaa-20/PaperMind-chat-with-PDF.git
cd PaperMind-chat-with-PDF
```

Install and start the backend:

```bash
cd backend
npm install
cp .env.example .env
npm start
```

Add your Groq API key in `backend/.env`:

```bash
GROQ_API_KEY=your_groq_api_key_here
PORT=5000
```

Install and start the frontend in a second terminal:

```bash
cd frontend
npm install
npm start
```

The frontend runs at `http://localhost:3000` and the backend runs at `http://localhost:5000`.
