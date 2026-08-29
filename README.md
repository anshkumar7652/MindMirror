# MindMirror - Intelligent Journaling & Cognitive Reflection Dashboard

A production-grade, full-stack intelligent journaling web application. MindMirror enables users to write or dictate private journal entries via Web Speech voice recognition, converse in real time with Gemini for empathetic cognitive reflections, track their emotional sentiment arc (1–10 scoring & mood emojis), extract actionable goals into private subcollections, and synthesize comprehensive Weekly AI Digests.

---

## 📊 Visual Flow & System Diagrams

### 1. Overall System Architecture & Data Flow
```
┌─────────────────────────────────────────────────────────────────────────┐
│                     Client Layer (React 19 + Tailwind CSS)              │
│                                                                         │
│   ┌─────────────────────┐  ┌──────────────────┐  ┌──────────────────┐   │
│   │ Google Federated    │  │ Web Speech Voice │  │ Recharts Mood    │   │
│   │ Authentication      │  │ Dictation Engine │  │ Sentiment Arc    │   │
│   └──────────┬──────────┘  └────────┬─────────┘  └────────┬─────────┘   │
│              │                      │                     │             │
│              │ User Session         │ Audio Stream / Text │ Mood Query  │
└──────────────┼──────────────────────┼─────────────────────┼─────────────┘
               │                      │                     │
               │ Direct Firestore Ops │ Proxy AI Requests   │ Direct Read
               │ (Owner-Bound Rules)  │ (JSON Endpoints)    │ (Indexed)
               ▼                      ▼                     ▼
┌──────────────────────────────────────┐ ┌────────────────────────────────┐
│           Cloud Firestore            │ │    Node.js / Express Server    │
│                                      │ │                                │
│ 📁 users/{userId}                    │ │ 🛡️ Null-Safe Payload Parser    │
│  ├── 📁 entries/{entryId}            │ │ 🔁 Resilient Fallback Ladder:  │
│  ├── 📁 actionItems/{itemId}         │ │    1. gemini-3.6-flash         │
│  ├── 📁 conversations/{id}/messages  │ │    2. gemini-3.1-flash-lite    │
│  └── 📁 digests/{digestId}           │ │    3. gemini-flash-latest      │
│                                      │ │    4. gemini-3.7-flash         │
└──────────────────────────────────────┘ └───────────────┬────────────────┘
                                                         │
                                                         ▼
                                         ┌────────────────────────────────┐
                                         │    Google Gemini Flash API     │
                                         │  (Cloud Secret Manager Key)    │
                                         └────────────────────────────────┘
```

---

### 2. Voice Dictation & Reflection Pipeline Flow
```
 [ User Speaks ] ──▶ [ Web Speech Recognition ] ──▶ [ Real-Time Interim Transcript ]
                             │
                             ▼
                 [ Insert Into Editor Draft ]
                             │
                             ▼ (User Clicks "Reflect & Save")
                 [ POST /api/reflect (Express) ]
                             │
                             ▼
                 [ Gemini Fallback Ladder ]
                 ├── 1. gemini-3.6-flash (Primary)
                 ├── 2. gemini-3.1-flash-lite (Fast Failover)
                 ├── 3. gemini-flash-latest (Dynamic Alias)
                 └── 4. gemini-3.7-flash (Deep Reasoning)
                             │
                             ▼
                 [ Structured JSON Validation ]
                 ├── Emotional Sentiment (1–10 Score, Mood Emoji, Tone)
                 ├── Empathetic Cognitive Reflection
                 └── Extracted Actionable Micro-Goals
                             │
                             ▼
             ┌───────────────┴───────────────┐
             ▼                               ▼
   [ Save to Firestore ]           [ Save Action Items ]
   users/{userId}/entries/{id}     users/{userId}/actionItems/{id}
             │                               │
             └───────────────┬───────────────┘
                             ▼
                   [ Confetti & UI Update ]
```

---

### 3. Multi-Turn Socratic Dialogue Flow
```
[ User Opens Entry Modal ] ──▶ [ Select "Dialogue with MindMirror" ]
                                                │
                                                ▼
                               [ User Types / Selects Suggested Question ]
                                                │
                                                ▼
                               [ POST /api/chat ]
                                 Payload: { entryTitle, entryContent,
                                            previousMessages, newMessage }
                                                │
                                                ▼
                               [ Gemini Socratic Guide Engine ]
                               (Empathetic tone, psychological framing)
                                                │
                                                ▼
                               [ Response Stream / Completion ]
                                                │
                                                ▼
                               [ Persist Message to Firestore ]
                               users/{userId}/conversations/{entryId}/messages
```

---

### 4. Weekly AI Digest Synthesis Flow
```
[ User Clicks "Generate Weekly Digest" ]
                 │
                 ▼
[ Query Last 7 Days of Entries from Firestore ]
                 │
                 ▼ (If entries >= 1)
[ POST /api/digest ]
  Payload: Array of { date, title, content, sentimentScore, moodEmoji }
                 │
                 ▼
[ Gemini Chief Cognitive Synthesizer ]
  - Evaluates emotional trajectory across 7-day window
  - Identifies recurring cognitive patterns & triggers
  - Synthesizes wins, breakthroughs, and personalized counsel
                 │
                 ▼
[ Return Validated Digest JSON ]
                 │
                 ▼
[ Store in users/{userId}/digests/{digestId} ] ──▶ [ Render Interactive Digest Modal ]
```

---

### 5. Authentication & Security Access Flow
```
[ User Clicks "Sign in with Google" ]
                 │
                 ▼
[ Firebase Auth Client Popup (GoogleAuthProvider) ]
                 │
                 ▼
[ Issue Scoped JWT Auth Token (auth.uid) ]
                 │
                 ├───────────────────────────────────────────────────────┐
                 ▼                                                       ▼
    [ Firestore Direct Access ]                             [ Server-Side Proxy ]
    Rule: request.auth != null &&                           Authorization Header:
          request.auth.uid == userId                        Bearer <Firebase-JWT>
                 │                                                       │
                 ▼                                                       ▼
    [ Isolated Read/Write Permitted ]                       [ Context-Bound Execution ]
```

---

## 💻 How to Run & Test the Project Locally

### 1. Prerequisites
Ensure the following tools are installed on your machine:
- **Node.js**: `v20.x` or later (`node -v`)
- **npm**: `v10.x` or later (`npm -v`)
- **Git**: (`git --version`)
- A **Gemini API Key** from [Google AI Studio](https://aistudio.google.com/)

---

### 2. Clone and Install Dependencies
```bash
# Clone the repository
git clone https://github.com/your-username/mindmirror.git
cd mindmirror

# Install npm dependencies
npm install
```

---

### 3. Configure Environment Variables
Create a local `.env` file in the root directory based on `.env.example`:

```bash
cp .env.example .env
```

Ensure your `.env` contains your Gemini API key (and optionally Firebase client keys):
```env
# Gemini API Key for Server-Side AI Reflection & Synthesis
GEMINI_API_KEY=AIzaSy...your-gemini-key-here

# Optional local port override (default is 3000)
PORT=3000
```

---

### 4. Start the Local Development Server
```bash
# Boots the unified full-stack Express + Vite development server
npm run dev
```

Your terminal will display:
```
MindMirror Server running on http://0.0.0.0:3000
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

### 5. Local API Endpoint Testing (via `curl` / HTTP)

You can verify the backend API endpoints directly from your terminal:

#### 1. Health Check:
```bash
curl -s http://localhost:3000/api/health | jq
```
*Expected Output:*
```json
{
  "status": "ok",
  "service": "MindMirror API",
  "hasGeminiKey": true
}
```

#### 2. Test Reflection & Sentiment Analysis Endpoint:
```bash
curl -X POST http://localhost:3000/api/reflect \
  -H "Content-Type: application/json" \
  -d '{
    "title": "A Productive Morning",
    "content": "I woke up early, completed my morning workout, and focused deeply on my project. Felt energized and accomplished.",
    "tags": ["productivity", "morning"]
  }' | jq
```
*Expected Output:* JSON containing `reflection`, `sentimentScore` (e.g. 8.5), `moodEmoji` ("⚡" or "😊"), `dominantEmotions`, and `actionItems`.

#### 3. Test Socratic Dialogue Chat Endpoint:
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "entryTitle": "Dealing with Imposter Syndrome",
    "entryContent": "Felt overwhelmed during the team sprint planning today.",
    "previousMessages": [],
    "newMessage": "How can I stop comparing myself to senior engineers?"
  }' | jq
```
*Expected Output:* JSON containing `{ "reply": "..." }` with empathetic, psychologically grounded advice.

#### 4. Test Weekly Digest Synthesis Endpoint:
```bash
curl -X POST http://localhost:3000/api/digest \
  -H "Content-Type: application/json" \
  -d '{
    "entries": [
      {
        "date": "2026-08-25",
        "title": "High stress day",
        "content": "Too many meetings, felt drained.",
        "sentimentScore": 3.5,
        "moodEmoji": "😓"
      },
      {
        "date": "2026-08-28",
        "title": "Breakthrough on code",
        "content": "Solved the bug and had a quiet walk.",
        "sentimentScore": 8.0,
        "moodEmoji": "🌱"
      }
    ]
  }' | jq
```

---

### 6. Local Quality Assurance & Build Verification Commands

Run these automated verification checks before pushing or deploying:

```bash
# 1. Type check without emitting files
npm run lint

# 2. Compile client static bundle and server CommonJS bundle
npm run build

# 3. Test the production bundle locally
npm start
```

---

## 🔒 Firestore Database Schema & Security Rules

### Subcollection Hierarchy:
- `users/{userId}`: User root metadata and preferences.
- `users/{userId}/entries/{entryId}`: Private journal entries containing raw text, AI reflection insights, sentiment metrics (`score`, `emoji`, `label`, `energyLevel`, `dominantEmotions`), and tags.
- `users/{userId}/actionItems/{actionItemId}`: Isolated actionable tasks & micro-goals automatically extracted from reflections.
- `users/{userId}/conversations/{entryId}/messages/{messageId}`: Multi-turn Socratic reflection dialogue messages with MindMirror.
- `users/{userId}/digests/{digestId}`: Weekly AI synthesis records, themes, breakthroughs, and personalized guidance.

### Security Rules (`firestore.rules`):
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // User root document isolation
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;

      // Private journal entries
      match /entries/{entryId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }

      // Extracted action items & micro-goals
      match /actionItems/{actionItemId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }

      // Socratic dialogue messages
      match /conversations/{conversationId}/messages/{messageId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }

      // Synthesized weekly digests
      match /digests/{digestId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}
```

---

## 🛡️ Structured Threat Summary Table (The 5 Threat Zones)

| Threat Zone | Identified Risk | Implemented Countermeasure | Standard |
|---|---|---|---|
| **1. Input Surfaces** | Malicious text, voice transcript injections, prompt overrides | Strict schema validation, null-safe payload parsing, bounded input lengths | OWASP A03 / LLM02 |
| **2. Planning & Reasoning** | Prompt injection, persona hijacking, jailbreak formatting | Isolated system instructions, strict JSON schema output parsing, resilient fallback ladder | OWASP LLM01 |
| **3. Tool Execution** | SSRF, privilege escalation, unauthenticated API triggers | Server-side Express proxy; API keys never exposed to client; strict input validation | OWASP A01 |
| **4. Memory & State** | Cross-user data leakage, unauthorized reads/writes in Firestore | Zero insecure defaults (`request.auth.uid == userId` path isolation across all subcollections) | Zero Trust Auth |
| **5. Inter-System Comm** | Gemini API token leakage, hardcoded credentials in bundle | Google Cloud Secret Manager / `.env` server-side injection; federated Google Auth only | OWASP A07 |

---

## 🚀 Google Cloud Run Deployment & Secret Management

### Prerequisites & Google Cloud APIs:
```bash
# Set your active GCP project
gcloud config set project YOUR_PROJECT_ID

# Enable required Google Cloud Services
gcloud services enable \
  run.googleapis.com \
  secretmanager.googleapis.com \
  firestore.googleapis.com
```

### Secret Manager Configuration:
```bash
# 1. Create the secret in Secret Manager
gcloud secrets create GEMINI_API_KEY --replication-policy="automatic"

# 2. Add your Gemini API key value
echo -n "YOUR_GEMINI_API_KEY" | gcloud secrets versions add GEMINI_API_KEY --data-file=-

# 3. Grant the Cloud Run default service account permission to access the secret
PROJECT_NUMBER=$(gcloud projects describe YOUR_PROJECT_ID --format="value(projectNumber)")
gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

### Deploy to Cloud Run:
```bash
# Build and deploy container directly to Cloud Run
gcloud run deploy mindmirror \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-secrets="GEMINI_API_KEY=GEMINI_API_KEY:latest" \
  --port 3000

# Apply the required Challenge Campaign Verification Label
gcloud run services update mindmirror \
  --update-labels=dev-tutorial=cloud-run-ai-challenge \
  --region=us-central1
```

---

## 🧪 End-to-End Functional Test Walkthroughs

### Test Case 1: Federated Google Sign-In & Isolation
1. Navigate to the landing page.
2. Click **Sign in with Google**.
3. Verify that on successful authentication, the user is redirected to the private dashboard displaying their name and photo.
4. Open the browser DevTools Console and inspect Firestore reads — confirm all queries are scoped strictly to `users/{auth.uid}/...`.

### Test Case 2: Voice-to-Text Dictation & Guided Prompts
1. Click **New Entry** on the dashboard.
2. Select a guided prompt (e.g., "Hidden Light" under Gratitude). Notice the title and context populate.
3. Click the **Dictate with Voice** microphone button.
4. Speak into your microphone. Verify the active recording banner pulses with real-time interim speech transcription.
5. Click **Stop**; verify the spoken words are seamlessly appended into the reflection textarea.

### Test Case 3: Gemini Sentiment Analysis & Action Goal Extraction
1. Add custom focus tags (e.g., `#Mindfulness`, `#Growth`).
2. Click **Reflect & Save Entry**.
3. Verify the loading spinner indicates Gemini analysis.
4. On completion, verify:
   - Confetti animation triggers.
   - The entry is created in `users/{userId}/entries/{entryId}`.
   - Sentiment metrics are rendered: 1–10 score, mood emoji (e.g., 😌), emotional label, and dominant emotions.
   - Extracted action items are populated and saved to `users/{userId}/actionItems`.

### Test Case 4: Multi-Turn Socratic Reflection Dialogue
1. Click on the saved entry to open the **Entry Detail Modal**.
2. Click the **Dialogue with MindMirror** tab.
3. Click a suggested question (e.g., *"How can I reframe the negative feeling in this entry?"*) or type a custom message.
4. Verify MindMirror responds empathetically with context-aware insights.
5. Verify messages persist in Firestore under `users/{userId}/conversations/{entryId}/messages`.

### Test Case 5: Action Goals Management
1. Click the **Action Goals** tab in the header.
2. Filter goals by status (All / Pending / Completed) and category.
3. Click the checkbox on an action item to mark it completed. Confirm celebratory confetti fires and status updates in Firestore.
4. Add a custom action item using the input form and delete an existing item.

### Test Case 6: Mood Insights & Sentiment Arc Visualization
1. Click the **Mood Insights** tab.
2. Verify the Recharts Sentiment Arc area chart renders all past scores chronologically from 1 to 10.
3. Hover over data points to inspect the tooltips with entry titles, scores, and mood emojis.
4. Inspect the average sentiment score, peak clarity day, and dominant emotion theme pills.

### Test Case 7: Weekly AI Digest Synthesis
1. Click the **Weekly Digest** button in the header or dashboard banner.
2. Click **Generate Weekly Digest**.
3. Verify Gemini synthesizes recent entries into holistic weekly mood emoji, recurring themes, breakthroughs & wins, emotional arc summary, compassionate advice, and a grounding affirmation.
4. Click **Copy Digest** to copy the formatted text to your clipboard.
5. Confirm the digest document is stored in `users/{userId}/digests`.

---

## 👤 Author

**Ansh Kumar**
- GitHub: [@anshkumar7652](https://github.com/anshkumar7652)

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](./LICENSE) file for details.

