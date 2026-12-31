# AI Twin

AI Twin is a chatbot that answers questions using only the documents uploaded by the experts. It uses retrieval-augmented generation (RAG): it finds the most relevant passages in those documents and has an LLM write an answer from them.

If the documents don't contain the answer, the twin is instructed to say so instead of guessing. It is also instructed not to diagnose or give personal medical advice, and to direct emergencies to emergency services.

> **Status:** in development. The main features work, but Google login needs a database change first. See [Project status](#project-status).

## How it works

```mermaid
flowchart LR
    subgraph Upload
        A[PDF, DOCX or TXT] --> B[Extract text] --> C[Split into chunks] --> D[Create embeddings]
    end
    D --> E[(ChromaDB)]
    A -. name, owner, visibility .-> P[(PostgreSQL)]
    subgraph Chat
        Q[Question] --> T[Small LLM sorts and completes it] --> S[Find closest chunks] --> L[LLM writes the answer] --> R[Answer and sources]
        T -. greeting, emergency or off-topic .-> F[Fixed reply]
        L -. not covered .-> X[Expert chat]
    end
    X --> W[LLM drafts an FAQ] --> V[Expert approves it]
    V --> E
    E --> S
```

- **Visibility:** each document is `PUBLIC` or `PRIVATE`. Visitors get answers from `PUBLIC` documents only. Experts get answers from both. The filter is applied in the database query, not left to the LLM.
- **Shared knowledge:** all experts add to one knowledge base. A search covers every expert's documents, so nobody has to choose an expert. The uploader is still recorded.
- **Sorting:** a small LLM call first sorts each message and rewrites follow-ups such as "what about Sunday?" as full questions. Greetings, emergencies, off-topic and unclear messages get a fixed reply.
- **Hybrid search:** chunks are found by meaning (embeddings) and by shared words (BM25), and the two lists are merged. Repeated text is dropped.
- **Relevance cutoff:** clearly unrelated chunks are dropped. If none are left, a fixed reply is returned without calling the answering LLM. Otherwise the LLM decides whether they answer the question.
- **PDF tables:** each row becomes one line with its column names, such as `Test: HbA1c | Fasting needed?: No`, and is kept in one chunk unless it is too long. Tables without borders may be read as normal text.
- **Expert chats:** when the twin can't answer, a visitor can send the question to an expert. It goes to the expert with the fewest open chats.
- **FAQs:** when an expert chat is closed, the LLM drafts an FAQ if the answer is safe for everyone. The twin only uses it once the expert approves it.

## Roles

| Role | Can do | How to get it |
| --- | --- | --- |
| Visitor | Chat, and send unanswered questions to an expert | Sign up |
| Expert | Chat, including answers from `PRIVATE` documents. Upload and manage their own documents, reply to visitors and review FAQs | An admin switches them on `/admin/users` |
| Admin | Manage users, on that one page | `scripts/make_admin.py` only |

- **An expert who becomes a visitor** keeps their documents in the knowledge base. Their open chats move to other experts.
- **Removing a user** deletes their account, chats, documents, FAQs and closed expert chats. Their open expert chats move to other experts.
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
| LLM | Agno, through a LiteLLM gateway. One model answers and drafts FAQs, a smaller one sorts messages |
| Authentication | JWT access (15 minutes) and refresh (7 days) tokens in HTTP-only cookies, Argon2 password hashing, Google sign-in |
| Frontend | React, React Router, TypeScript, Vite, Tailwind CSS |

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
| `backend/.env` | `LLM_MODEL` | The model that answers, as your gateway lists it |
| `backend/.env` | `ROUTER_MODEL` | Optional. The smaller model that sorts messages. Default: `anthropic/claude-haiku-5-5`, so set it if your gateway doesn't have that model |
| `backend/.env` | `CHROMA_PATH` | Optional. Where ChromaDB keeps its data. Default: `backend/chroma_data` |
| `backend/.env` | `GOOGLE_CLIENT_ID` | Optional. Your Google OAuth client ID, for Google login |
| `frontend/.env` | `VITE_GOOGLE_CLIENT_ID` | Optional. The same client ID. The Google button is hidden without it |
| `frontend/.env` | `VITE_MOCK_CHAT` | Optional. `true` shows sample replies in development, without the LLM |

The optional variables aren't in the example files, and `frontend/.env` has no example file, so add them yourself. For Google login, also add `http://localhost:5173` as an authorized JavaScript origin in the Google Cloud console, and see [Known limits](#project-status).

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

If you created the database before chats were saved, run `backend/migrations/001_chat_history.sql` once in the same way instead. It stops without changing anything if the old chat tables contain data. It doesn't add the newer columns `sources` in `messages`, or `closed_by`, `closed_at` and `forwarded_from` in `conversations`. Add those as they are in `schema.sql`, or chats can't be saved.

If you created the database before FAQs could be reviewed, run `backend/migrations/002_faq_review.sql` once in the same way.

If your database still has the unused `audit_logs` table, run `backend/migrations/003_drop_audit_logs.sql` once in the same way.

### 3. Start the backend

```
cd backend
uv sync
uv run uvicorn app.main:app --reload
```

Open <http://127.0.0.1:8000/docs> to try the API. <http://127.0.0.1:8000/db-check> should return `"database connected"`.

### 4. Start the frontend 

In a second terminal, from the repo root:

```
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. The dev server passes API requests on to the backend on port 8000.

| Page | Who | Purpose |
| --- | --- | --- |
| `/login`, `/register` | Logged out | Log in or sign up |
| `/` | Logged in | Visitor home. Experts and admins are sent to their own page |
| `/chat` | Visitors, experts | Chat with the twin, and with experts |
| `/expert/dashboard` | Experts | Expert home |
| `/expert/upload` | Experts | Upload documents |
| `/expert/documents` | Experts | Change the visibility of documents, or delete them |
| `/expert/questions` | Experts | Reply to visitors |
| `/expert/faqs` | Experts | Review FAQs |
| `/admin/users` | Admins | Manage users |

## Try the chatbot

Run the commands below from `backend/`.

1. **Create an account** at `/register`, or with `POST /auth/signup`. New accounts are always visitors.
2. **Make it an expert.** Create an admin, log in to the frontend with it, and switch the account to Expert:

   ```
   uv run python -m scripts.make_admin admin@example.com
   ```

   Without the frontend, run `uv run python -m scripts.make_expert you@example.com` instead.

3. **Upload documents.** Log in as the expert and open `/expert/upload`, or use `POST /auth/login` and then `POST /documents/upload`. With the API, set `visibility` to `PUBLIC`, because the default is `PRIVATE`. Sample files are in `ai-twin-dataset/public`.
4. **Chat.** Log in to the frontend and open `/chat`, or chat in the terminal as a visitor:

   ```
   uv run python -m scripts.check_chat
   ```

   Add `--expert` to search `PRIVATE` documents too.

## API

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/auth/signup` | Anyone | Create a visitor account |
| `POST` | `/auth/login` | Anyone | Log in and set the session cookies |
| `POST` | `/auth/google` | Anyone | Log in or sign up with a Google account |
| `POST` | `/auth/refresh` | Refresh cookie | Renew the session |
| `GET` | `/auth/me` | Logged in | Get the current user |
| `POST` | `/auth/logout` | Anyone | End the session and clear its cookies |
| `POST` | `/documents/upload` | Experts | Upload a PDF, DOCX or TXT file, up to 10 MB |
| `GET` | `/documents` | Experts | List your documents |
| `PATCH` | `/documents/{id}` | Experts | Make one of your documents `PUBLIC` or `PRIVATE` |
| `DELETE` | `/documents/{id}` | Experts | Delete one of your documents |
| `POST` | `/twin/chat` | Logged in | Ask a question. The reply is streamed as one JSON object per line. Experts also get answers from `PRIVATE` documents |
| `GET` | `/twin/conversations` | Logged in | List your latest 30 chats |
| `GET` | `/twin/conversations/{id}/messages` | Logged in | Get the messages of one of your chats |
| `DELETE` | `/twin/conversations/{id}` | Logged in | Delete one of your chats |
| `POST` | `/twin/expert-chats` | Logged in, except experts | Send a question the twin couldn't answer to an expert |
| `GET` | `/twin/expert-chats` | Logged in | List your latest 50 expert chats |
| `GET` | `/twin/expert-chats/{id}` | People in the chat | Get an expert chat. `after` returns only newer messages |
| `POST` | `/twin/expert-chats/{id}/messages` | People in the chat | Send a message |
| `POST` | `/twin/expert-chats/{id}/close` | People in the chat | Close the chat for good |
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
│   │   │   ├── document_routes.py  Lists, changes and deletes documents
│   │   │   ├── expert_chat_routes.py  Chats between visitors and experts
│   │   │   ├── faq_routes.py      FAQ review routes
│   │   │   └── users.py           Admin routes for managing users
│   │   ├── core/                  Shared setup
│   │   │   ├── conversations.py   Saves and reads chats
│   │   │   ├── database.py        Database connection
│   │   │   ├── document_store.py  Lists, changes and deletes documents
│   │   │   ├── expert_chats.py    Picks an expert, saves and reads their chats
│   │   │   ├── faqs.py            Saves FAQ drafts and reviews
│   │   │   ├── security.py        Passwords and tokens
│   │   │   └── users.py           Lists, changes and removes users
│   │   └── rag/                   From document to answer
│   │       ├── document_extractor.py  Text from PDF, DOCX and TXT
│   │       ├── chunker.py         Splits text into overlapping chunks
│   │       ├── embeddings.py      Turns text into vectors
│   │       ├── vector_store.py    Saves, searches and deletes chunks
│   │       ├── keyword_index.py   Finds chunks by shared words
│   │       ├── router.py          Sorts messages and completes follow-ups
│   │       ├── twin_agent.py      The twin's rules and answers
│   │       └── faq_writer.py      Drafts FAQs from closed expert chats
│   ├── migrations/            SQL to update an existing database
│   └── scripts/
│       ├── make_admin.py          Creates an admin
│       ├── make_expert.py         Turns a visitor into an expert
│       ├── check_*.py             Scripts for checking each stage
│       └── experiments/           Early standalone demos
├── frontend/src/              React app
│   ├── App.tsx                Page routes
│   ├── app/                   Pages
│   ├── auth/                  Login state and protected routes
│   ├── components/            Parts of the pages
│   ├── hooks/                 Page logic
│   ├── services/              API calls
│   └── types/                 Shared types
├── docs/                      Notes on the chat page
├── ai-twin-dataset/           Fictional clinic documents for testing
├── schema.sql                 Database tables
└── docker-compose.yml         PostgreSQL
```

### Settings you may want to tune

| Setting | File | Current value |
| --- | --- | --- |
| `CHUNK_SIZE` | `app/rag/chunker.py` | 400 characters |
| `CHUNK_OVERLAP` | `app/rag/chunker.py` | 120 characters |
| `MAX_DISTANCE` | `app/rag/vector_store.py` | 0.85 (lower is stricter) |
| `limit` in `search` | `app/rag/vector_store.py` | 8 chunks |

Run `scripts.check_retrieval` before and after changing any of these. After changing the chunk settings, stop the backend and run `uv run python -m scripts.rechunk` from `backend/` to split the uploaded sample documents again. Any other documents must be uploaded again.

## Checking your changes

From `backend/`:

| Command | Checks |
| --- | --- |
| `uv run python -m scripts.check_chunks <file>` | How a file is split |
| `uv run python -m scripts.check_embeddings` | That similar sentences score higher |
| `uv run python -m scripts.check_search` | Search results and access rules, using temporary data |
| `uv run python -m scripts.check_retrieval` | How often search finds the right passage, using the sample documents |
| `uv run python -m scripts.check_chat [--expert]` | Full answers from your uploaded documents |
| `uv run python -m scripts.check_router` | How sample messages are sorted, using the LLM |
| `uv run python -m scripts.check_faq` | Which closed chats become FAQ drafts, using sample chats and the LLM |

From `frontend/`:

| Command | Checks |
| --- | --- |
| `npm run lint` | Code problems |
| `npm run build` | Types, and that the app builds |

## Troubleshooting

- **Internal server error on every database route:** the database is probably stopped. Run `docker compose up -d`.
- **`relation "users" does not exist`:** the tables haven't been created. See step 2.
- **403 when uploading:** the account is still a visitor. An admin can switch it to Expert, or run `uv run python -m scripts.make_expert <email>`.
- **The twin never finds anything for a visitor:** check that the documents were uploaded as `PUBLIC`. `scripts/check_chat.py` lists the files it can search.
- **A different app opens on port 8000:** use `127.0.0.1` instead of `localhost`, or stop the other app.

## Project status

**Working:** accounts and login, document upload, chunking, embeddings, filtered search, answers with sources, chat API, chat page, follow-up questions, saved chats, managing documents, expert chats, FAQ review and managing users.

**Not built yet:**

- Showing sources on the chat page. The API already sends them.

**Known limits:**

- Google login fails until the database supports it. The code needs a unique `google_sub` text column in `users`, and `password_hash` must allow empty values. `schema.sql` and the migrations don't do this yet.
- The login cookies aren't marked `Secure`, and only `http://localhost:5173` is allowed as another origin. Change both before deploying.
- Scanned PDFs aren't supported, because there is no OCR.
- Original files aren't kept, only their text.
- Uploading the same file twice stores it twice, but search shows repeated text only once.
- The listed sources are the passages given to the LLM, not proof that each one was used.

## Disclaimer

The clinic, doctor and documents in `ai-twin-dataset` are fictional. This is a software project, not a medical service, and its answers must not be used as medical advice.
