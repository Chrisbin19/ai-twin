# AI Twin

AI Twin is a chatbot that answers questions using only the documents uploaded by the experts. It uses retrieval-augmented generation (RAG): it finds the most relevant passages in those documents and has an LLM write an answer from them.

If the documents don't contain the answer, the twin is instructed to say so instead of guessing. It is also instructed not to diagnose or give personal medical advice, and to direct emergencies to emergency services.

> **Status:** in development. Document upload, search, answering, the chat page and saved chats work. See [Project status](#project-status).

## How it works

```mermaid
flowchart LR
    subgraph Upload
        A[PDF, DOCX or TXT] --> B[Extract text] --> C[Split into chunks] --> D[Create embeddings]
    end
    D --> E[(ChromaDB)]
    A -. name, owner, visibility .-> P[(PostgreSQL)]
    subgraph Chat
        Q[Question] --> S[Find closest chunks] --> L[LLM writes the answer] --> R[Answer and sources]
    end
    E --> S
```

- **Visibility:** each document is `PUBLIC` or `PRIVATE`. Visitors get answers from `PUBLIC` documents only. Experts get answers from both. The filter is applied in the database query, not left to the LLM.
- **Shared knowledge:** all experts add to one knowledge base. A search covers every expert's documents, so nobody has to choose an expert. The uploader is still recorded.
- **Relevance cutoff:** if no chunk is close enough to the question, a fixed reply is returned without calling the LLM.

## Roles

| Role | Can do | How to get it |
| --- | --- | --- |
| Visitor | Chat, and send unanswered questions to an expert | Sign up |
| Expert | Also upload documents, search `PRIVATE` ones and reply to visitors | An admin switches them on `/admin/users` |
| Admin | Manage users, on that one page | `scripts/make_admin.py` only |

- **An expert who becomes a visitor** keeps their documents in the knowledge base. Their open chats move to other experts.
- **Removing a user** deletes their account, chats, documents and closed expert chats. Their open expert chats move to other experts.
- Both are refused if there are open chats and no other expert to take them.
- Admin accounts can't be changed or removed on the page.

## Tech stack

| Area | Tools |
| --- | --- |
| API | FastAPI, Uvicorn |
| Text extraction | PyMuPDF (PDF), python-docx (DOCX) |
| Embeddings | `all-MiniLM-L6-v2` on ONNX, runs locally |
| Vector database | ChromaDB |
| Relational database | PostgreSQL 17, SQLAlchemy |
| LLM | Agno, through a LiteLLM gateway |
| Authentication | JWT in an HTTP-only cookie, Argon2 password hashing |
| Frontend | React, TypeScript, Vite, Tailwind CSS |

## Getting started

### You need

- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- [uv](https://docs.astral.sh/uv/) for Python
- Node.js 20.19+ or 22.12+
- The URL and API key of a LiteLLM gateway

### 1. Add your settings

Copy both example files, then fill in your own values:

```
cp .env.example .env
cp backend/.env.example backend/.env
```

| File | Variable | Purpose |
| --- | --- | --- |
| `.env` | `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Creates the database |
| `backend/.env` | `DATABASE_URL` | Use the same username, password and database name, with Docker Compose at `127.0.0.1:5433` |
| `backend/.env` | `JWT_SECRET` | Signs login tokens. Use a long random value |
| `backend/.env` | `LITELLM_BASE_URL`, `LITELLM_API_KEY` | Your LLM gateway |
| `backend/.env` | `LLM_MODEL` | The model name, as your gateway lists it |

Never commit the `.env` files.

### 2. Start the database

From the repo root:

```
docker compose up -d
```

The first time only, create the tables. Replace `your_user` and `ai_twin` with your values:

```
docker compose cp schema.sql db:/tmp/schema.sql
docker compose exec db psql -v ON_ERROR_STOP=1 --single-transaction -U your_user -d ai_twin -f /tmp/schema.sql
```

If you created the database before chats were saved, run `backend/migrations/001_chat_history.sql` once in the same way instead. It stops without changing anything if the old chat tables contain data.

If you created the database before FAQs could be reviewed, run `backend/migrations/002_faq_review.sql` once in the same way.

### 3. Start the backend

```
cd backend
uv sync
uv run uvicorn app.main:app --reload
```

Open <http://127.0.0.1:8000/docs> to try the API. <http://127.0.0.1:8000/db-check> should return `"database connected"`.

### 4. Start the frontend (optional)

In a second terminal, from the repo root:

```
cd frontend
npm install
npm run dev
```

## Try the chatbot

Run the commands below from `backend/`.

1. **Create an account** with `POST /auth/signup`. New accounts are always visitors.
2. **Make it an expert.** Create an admin, log in to the frontend with it, and switch the account to Expert:

   ```
   uv run python -m scripts.make_admin admin@example.com
   ```

   Without the frontend, run `uv run python -m scripts.make_expert you@example.com` instead.

3. **Upload documents.** Log in with `POST /auth/login`, then use `POST /documents/upload`. Set `visibility` to `PUBLIC`, because the default is `PRIVATE`. Sample files are in `ai-twin-dataset/public`.
4. **Chat.** Log in to the frontend and open `/chat`, or chat in the terminal as a visitor:

   ```
   uv run python -m scripts.check_chat
   ```

   Add `--expert` to search `PRIVATE` documents too.

## API

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/auth/signup` | Anyone | Create a visitor account |
| `POST` | `/auth/login` | Anyone | Log in and set the session cookie |
| `GET` | `/auth/me` | Logged in | Get the current user |
| `POST` | `/auth/logout` | Anyone | Clear the session cookie |
| `POST` | `/documents/upload` | Experts | Upload a PDF, DOCX or TXT file, up to 10 MB |
| `POST` | `/twin/chat` | Logged in | Ask a question. Experts also get answers from `PRIVATE` documents |
| `GET` | `/twin/conversations` | Logged in | List your latest 30 chats |
| `GET` | `/twin/conversations/{id}/messages` | Logged in | Get the messages of one of your chats |
| `DELETE` | `/twin/conversations/{id}` | Logged in | Delete one of your chats |
| `GET` | `/faqs` | Experts | List your pending and approved FAQs |
| `PUT` | `/faqs/{id}` | Experts | Edit an FAQ |
| `POST` | `/faqs/{id}/approve` | Experts | Approve a draft, so the twin can use it |
| `POST` | `/faqs/{id}/reject` | Experts | Reject a draft |
| `DELETE` | `/faqs/{id}` | Experts | Delete an FAQ |
| `GET` | `/users` | Admins | List every user |
| `PATCH` | `/users/{id}` | Admins | Make a user a visitor or an expert |
| `DELETE` | `/users/{id}` | Admins | Remove a user |
| `GET` | `/db-check` | Anyone | Check the database connection |

## Project structure

```
ai-twin/
├── backend/
│   ├── app/
│   │   ├── main.py                FastAPI app
│   │   ├── api/                   Routes
│   │   │   ├── auth.py            Accounts, login and sessions
│   │   │   ├── chat.py            Chat route
│   │   │   ├── conversations.py   Saved chat routes
│   │   │   ├── documents.py       Upload route
│   │   │   └── users.py           Admin routes for managing users
│   │   ├── core/                  Shared setup
│   │   │   ├── conversations.py   Saves and reads chats
│   │   │   ├── database.py        Database connection
│   │   │   ├── security.py        Passwords and tokens
│   │   │   └── users.py           Lists, changes and removes users
│   │   └── rag/                   From document to answer
│   │       ├── document_extractor.py  Text from PDF, DOCX and TXT
│   │       ├── chunker.py         Splits text into overlapping chunks
│   │       ├── embeddings.py      Turns text into vectors
│   │       ├── vector_store.py    Saves, searches and deletes chunks
│   │       └── twin_agent.py      The twin's rules and answers
│   ├── migrations/            SQL to update an existing database
│   └── scripts/
│       ├── make_admin.py          Creates an admin
│       ├── make_expert.py         Turns a visitor into an expert
│       ├── check_*.py             Scripts for checking each stage
│       └── experiments/           Early standalone demos
├── frontend/                  React app
├── ai-twin-dataset/           Fictional clinic documents for testing
├── schema.sql                 Database tables
└── docker-compose.yml         PostgreSQL
```

### Settings you may want to tune

| Setting | File | Current value |
| --- | --- | --- |
| `CHUNK_SIZE` | `app/rag/chunker.py` | 500 characters |
| `CHUNK_OVERLAP` | `app/rag/chunker.py` | 150 characters |
| `MAX_DISTANCE` | `app/rag/twin_agent.py` | 0.7 (lower is stricter) |
| `limit` in `search` | `app/rag/vector_store.py` | 5 chunks |

After changing the chunk settings, documents must be uploaded again.

## Checking your changes

From `backend/`:

| Command | Checks |
| --- | --- |
| `uv run python -m scripts.check_chunks <file>` | How a file is split |
| `uv run python -m scripts.check_embeddings` | That similar sentences score higher |
| `uv run python -m scripts.check_search` | Search results and access rules, using temporary data |
| `uv run python -m scripts.check_chat [--expert]` | Full answers from your uploaded documents |
| `uv run python -m scripts.check_faq` | Which closed chats become FAQ drafts, using sample chats |

## Troubleshooting

- **Internal server error on every database route:** the database is probably stopped. Run `docker compose up -d`.
- **`relation "users" does not exist`:** the tables haven't been created. See step 2.
- **403 when uploading:** the account is still a visitor. An admin can switch it to Expert, or run `uv run python -m scripts.make_expert <email>`.
- **The twin never finds anything for a visitor:** check that the documents were uploaded as `PUBLIC`. `scripts/check_chat.py` lists the files it can search.
- **A different app opens on port 8000:** use `127.0.0.1` instead of `localhost`, or stop the other app.

## Project status

**Working:** accounts and login, document upload, chunking, embeddings, filtered search, answers with sources, chat API, chat page, follow-up questions and saved chats.

**Not built yet:**

- Showing sources on the chat page
- Listing and deleting documents through the API

**Known limits:**

- Scanned PDFs aren't supported, because there is no OCR.
- Original files aren't kept, only their text.
- Uploading the same file twice stores it twice.
- The listed sources are the passages given to the LLM, not proof that each one was used.

## Disclaimer

The clinic, doctor and documents in `ai-twin-dataset` are fictional. This is a software project, not a medical service, and its answers must not be used as medical advice.
