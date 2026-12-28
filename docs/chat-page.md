# Chat page: what was built and why

The chat page is at `/chat`. Visitors and experts both use it, and must be logged in. Nobody chooses an expert: visitors get answers from every `PUBLIC` document, and experts from every document, whoever uploaded it. The backend decides this from the user's role.

To try it, log in and open http://localhost:5173/chat. For sample replies without the LLM, set `VITE_MOCK_CHAT=true` in `frontend/.env`.

## How the pieces fit together

```
App.tsx                      route: /chat (login required)
└── app/chat/page.tsx        puts the page together
    ├── ChatSidebar          left panel, or slide-in menu on phones
    ├── ChatHeader           top bar
    ├── WelcomeScreen        shown before the first message
    ├── MessageList          shown after the first message
    │   └── MessageBubble    one message
    │       ├── TypingIndicator
    │       ├── EmergencyCard
    │       └── ReplyExtras
    ├── ChatInput            text box, Ask and Stop
    └── CommonQuestions      questions to pick from, before the first message
```

What happens when a visitor sends a question:

```
ChatInput → useChat → services/chat.ts → POST /twin/chat (or chatMock.ts for samples)
                ↓
     messages update → MessageList shows the reply word by word
```

## Files I changed

All paths below are inside `frontend/`.

| File | Change | Reason |
|---|---|---|
| `src/App.tsx` | Added the `/chat` route inside `ProtectedRoute` | Opens the page, and sends logged-out visitors to login |
| `src/index.css` | Added the app's colours, animations, keyboard focus outlines, and show-on-hover for Copy, time and Delete | The chat page and dashboards share one set of colours, changed in one place. Movement is turned off for people who set "reduce motion" |
| `index.html` | Added `interactive-widget=resizes-content` to the viewport setting | Helps keep the text box above the phone keyboard in browsers that support it |

## Files I added

### Page

| File | What it does | Reason |
|---|---|---|
| `src/app/chat/page.tsx` | Shows the page. Also holds the phone menu and the "Start a new chat?" question | One place that connects all the parts |

### Components (`src/components/chat/`)

| File | What it does | Reason |
|---|---|---|
| `ChatSidebar.tsx` | Logo, New chat, saved chats and the account menu (`components/account/AccountMenu.tsx`, shared with the dashboards). The open chat looks like a folder tab | The existing `Sidebar` is the expert's menu, so visitors need their own |
| `ChatHeader.tsx` | "Clinic AI assistant" title and a Home link, plus menu and New chat buttons on phones | Tells visitors they are talking to an AI. Shows a "Sample" tag while replies are fake |
| `WelcomeScreen.tsx` | The "What would you like to know?" heading | Appears instantly without an LLM call |
| `CommonQuestions.tsx` | Four clickable questions on the green area. Folds away once a chat starts | Shows visitors what they can ask |
| `MessageList.tsx` | Shows all messages in order | Also reads each finished reply to screen readers once, not word by word |
| `MessageBubble.tsx` | Shows one message: the question in the left margin with its answer beside it, or above it on narrow screens. Handles Copy, time, stopped replies and the failed message with Try again | Keeps every message state in one file |
| `ReplyExtras.tsx` | Under a finished reply: the documents it came from, or an "Ask an expert" button. Shows the "contact the clinic" note when an expert can't be asked | Visitors can check an answer, or get one from a person |
| `EmergencyCard.tsx` | Red card with buttons to call 112 and 108 | The heading and numbers are fixed in code, so they never depend on what the LLM writes |
| `TypingIndicator.tsx` | "Looking this up" with a moving highlighter, and a longer message after 5 seconds | Shows that the page hasn't frozen |
| `ChatInput.tsx` | Text box that grows to five lines. Enter sends, Shift+Enter adds a line, and Ask becomes Stop during a reply. Limit of 1,000 characters | Also stops Enter from sending while someone is choosing a word on a Malayalam or Hindi keyboard |
| `icons.tsx` | All the icons, drawn as SVG | One matching style without installing an icon package |

### Logic

| File | What it does | Reason |
|---|---|---|
| `src/hooks/useChat.ts` | Stores the messages and handles send, stop, retry and new chat. Gives up after 20 seconds with nothing new | Keeps the logic separate from the design. A reply that ends early is marked as failed, so it never looks complete |
| `src/hooks/useStickToBottom.ts` | Follows new text to the bottom, unless the visitor scrolls up | Lets people read older messages while a reply is arriving |
| `src/services/chat.ts` | The only file that talks to the chat API, and chooses sample or real replies | The other files don't need to know where replies come from |
| `src/services/chatMock.ts` | The sample replies | Lets us build and test the page without the LLM server |
| `src/types/chat.ts` | Describes messages, reply categories and stream events | TypeScript catches mistakes when these are used wrongly |

## Reply categories

| Category | What the visitor sees |
|---|---|
| `answered` | Normal reply |
| `greeting` | Normal reply |
| `out_of_scope` | Normal reply that politely declines |
| `needs_expert` | Reply plus "Please contact the clinic for help with this." |
| `emergency` | Red emergency card with call buttons |

The sample replies choose a category by matching keywords. That is only for the demo: the real API doesn't send a category yet, so real replies always look like normal replies, without the emergency card.

## Messages to try

| Type | Result |
|---|---|
| `hi` | Greeting |
| `I have chest pain` | Emergency card |
| `How much is a visit?` | "Contact the clinic" note |
| `Recommend a laptop` | Polite decline |
| `/slow` | Long wait, then a reply |
| `/hang` | Fails after 20 seconds |
| `/fail` | Fails, then works when you click Try again |

## What was tested

- Every state above, in Chrome with a faked login, using phone (375px), tablet (768px) and desktop (1440px) widths between them.
- Stop, Retry, New chat, logout, scrolling and moving through the welcome screen with Tab.
- Home, login, register and the 404 page still load.
- The build passes. Lint shows one error in `AuthContext.tsx`, which was there before this work.

**Not tested:** the Copy button, the upload page, real phones, and the code that reads replies from the real API.

## Still to do

1. **Reply categories:** have the API send one, so the emergency card appears on real replies.
2. **Word-by-word replies:** the API sends the whole answer at once.
3. **Login expiry:** a login lasts 15 minutes and the frontend never renews it, so real chat requests will start failing after that.
4. **Saving chats:** messages disappear when the page reloads.
5. **Follow-up questions:** each question is answered on its own, without the earlier messages.

Production builds never use sample replies.
