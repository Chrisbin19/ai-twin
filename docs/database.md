# Database

Open [`database.html`](database.html) in a browser for an interactive view of the tables. GitHub shows its code instead, so open it from your own copy.

It is copied from `schema.sql`, not read from the live database, so update it when the schema changes.

## How the tables are used

1. **A person signs up:** a row in `users`. Each login adds a row in `refresh_tokens`.
2. **They chat with the AI twin:** one row in `conversations`, and one in `messages` for each message.
3. **The twin can't answer:** the visitor can send the question to an expert. That opens a second row in `conversations`, of type `EXPERT`. Its `forwarded_from` points to the reply that couldn't answer.
4. **The expert chat is closed:** it can be drafted into one row in `faq_entries`. The twin uses it once an expert approves it.
5. **An expert uploads a file:** a row in `documents`. Its text goes to ChromaDB, not PostgreSQL.

`users` connects to `conversations` three times because a chat can involve three roles: who asked, which expert answers, and who closed it.

## What happens on delete

| Deleted | Also deleted | Kept, with the link emptied |
| --- | --- | --- |
| A conversation | Its messages | Its FAQ, and any expert chat started from its messages |
| A document | Its chunks in ChromaDB (by the app) | Nothing |
| A user (by the app) | Their chats, logins, documents and FAQs | Nothing |

Before a user is removed, their open expert chats move to other experts.

## Known gap

- **`messages.category`:** the comment in `schema.sql` is out of date. The code saves `answered`, `needs_expert`, `emergency`, `out_of_scope` or `greeting`.
