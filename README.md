# PDFMind server

The API behind [PDFMind](https://pdf-mind-web.vercel.app), an app where you upload a PDF and ask it questions. The RAG pipeline is written by hand, without a framework, so every step is easy to follow.

**Web code:** [pdfMind-web](https://github.com/Ankit-Dhingra/pdfMind-web)

## How it works

```mermaid
flowchart LR
  A[PDF] --> B[Split into chunks] --> C[Embeddings] --> D[(Pinecone)]
  Q[Question] --> E[Embedding] --> D
  D --> F[5 closest chunks] --> G[Prompt with chat history] --> H[Groq] --> I[Answer streamed live]
```

1. **Upload:** the text is split into chunks of about 1,000 characters that overlap by 200, so a sentence on the edge isn't lost. Each chunk keeps its page and line numbers.
2. **Embeddings:** `all-MiniLM-L6-v2` from Hugging Face runs inside the server with Transformers.js, so there is no cost per embedding.
3. **Search:** Pinecone returns the 5 closest chunks, only from the PDF of that chat.
4. **Answer:** the chunks, the last 6 messages and the question go to a model on Groq. It may use only that text, and says so when the answer isn't there.
5. **Streaming:** the answer is sent with Server-Sent Events and saved when it's complete.

## Built with

Node.js, Express, MongoDB, Pinecone, Transformers.js, Groq and JWT.

## API

| Method | Path | What it does |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/guest` | Start a guest session |
| GET | `/api/auth/me` | The signed-in user |
| POST | `/api/chats/upload` | Upload a PDF (form field `pdf`, up to 10 MB) |
| GET | `/api/chats` | All chats of the user |
| GET | `/api/chats/:chatId` | One chat with its messages |
| DELETE | `/api/chats/:chatId` | Delete a chat and its vectors |
| POST | `/api/chats/:chatId/messages/ask` | Ask a question, the answer is streamed |

All chat routes need a `Bearer` token, and users can open only their own chats.

## Run it on your computer

You need a MongoDB database, a Pinecone index with 384 dimensions and a Groq API key.

```bash
cp .env.example .env   # then fill it in
npm install
npm run dev
```

Built by [Ankit Dhingra](https://ankitdhingra.in).
