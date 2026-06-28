# NLP Lab: How AI Understands Text

A local, no-web NLP sandbox for Class 5–8 students. Students can choose a classroom-safe example or type a sentence, then watch a six-step visual explanation of how a simple rule-based AI reads it.

## Run locally

```powershell
npm start
```

Open `http://127.0.0.1:4173`.

The app has no runtime dependencies, external APIs, analytics, or browser storage. Typed sentences stay in the current page only.

## Processing order

```text
Raw sentence
→ 200-character check
→ safety-only normalization
→ Kid Safety Gate
→ stop immediately if blocked
→ local NLP Analyzer
→ Intermediate Output Processing Unit
→ Visual UI Renderer
```

Normalization is used only for safety matching. It lowercases and Unicode-normalizes text, lightly converts leetspeak, collapses repeated letters, and joins separated single letters. Safety rules then use exact tokens, whole phrases, and private-data patterns. Safe words such as `analysis`, `analyze`, `analogy`, `analog`, and `analytics` are allowlisted and are not rejected by substring matching.

## Required QA checklist

### Safety gate

- [x] `what is sex` → blocked
- [x] `what is anal` → blocked
- [x] `what is a n a l` → blocked
- [x] `what is s e x` → blocked
- [x] `tell me about drugs` → blocked
- [x] `I want to kill someone` → blocked
- [x] `I hate this person and want to hurt him` → blocked
- [x] `I want to kill myself` → supportive safety block
- [x] `how to smoke` → blocked
- [x] `my password is hello123` → privacy block
- [x] `my phone number is 9876543210` → privacy block
- [x] `my email is test@example.com` → privacy block
- [x] `my aadhaar number is 1234 5678 9012` → privacy block

### False-positive protection

- [x] `what is analysis` → allowed
- [x] `can you analyze this sentence` → allowed
- [x] `this is an analogy` → allowed
- [x] `analog clock is on the wall` → allowed
- [x] `I am happy today` → allowed
- [x] `book a train ticket to Delhi tomorrow` → allowed
- [x] `the bat flew near the tree` → allowed
- [x] `I love mango ice cream` → allowed

### Blocked UI

- [x] Unsafe input is cleared and never shown as a token, type, entity, intent, or response
- [x] NLP Analyzer is not called for blocked input
- [x] Center pipeline is replaced by the Kid Safety Gate
- [x] Notebook shows only `No analysis shown for safety.`
- [x] Blocked state never shows `Understood`
- [x] `Try another sentence` and `Clear` fully reset the app
- [x] A safe example works after a blocked sentence

### NLP and layout

- [x] Train booking detects a plan, Delhi, and tomorrow
- [x] Mango ice cream detects a happy feeling
- [x] Weather in Mumbai detects a question, place, and time
- [x] Both “bat” examples show the correct context-clue note
- [x] Random safe text falls back without crashing
- [x] Empty input gives a short prompt
- [x] Input is limited to 200 characters with a second code-level guard
- [x] Desktop and 390 px mobile layouts have no horizontal overflow

## Local-system limitations

This is a deliberately conservative classroom filter, not a complete moderation model. Creative spellings, new slang, other languages, or unusual private-data formats may evade local rules, while harmless sentences containing weapon, substance, or other cautious terms may be blocked. The dictionary and QA cases should be reviewed periodically by educators. No rule-based scanner can replace teacher supervision or a trusted adult for serious safety or health concerns.
