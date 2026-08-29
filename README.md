# MindMirror - Intelligent Journaling & Cognitive Reflection Dashboard

A production-grade, full-stack intelligent journaling web application. MindMirror enables users to write or dictate private journal entries via Web Speech voice recognition, converse in real time with Gemini for empathetic cognitive reflections, track their emotional sentiment arc (1–10 scoring & mood emojis), extract actionable goals into private subcollections, and synthesize comprehensive Weekly AI Digests.

---

## 🏗️ Architecture & Security Model

```
┌─────────────────────────────────────────────────────────────┐
│                 Client Layer (React 19 + Vite)              │
│  - Google Sign-In (Firebase Auth Federated Provider)        │
│  - Web Speech API Real-Time Dictation (Microphone)          │
│  - Recharts Emotional Sentiment Arc Visualization           │
│  - Multi-Turn Reflection Dialogue Interface                 │
└──────────────┬───────────────────────────────┬──────────────┘
               │                               │
               │ Direct Firestore Reads/Writes │ Proxy AI Calls
               │ (Bound by Security Rules)     │
               ▼                               ▼
┌──────────────────────────────┐ ┌──────────────────────────────┐
│       Cloud Firestore        │ │     Node.js / Express Server │
│  - users/{userId}            │ │  - Gemini Fallback Ladder:   │
│  - .../entries/{entryId}     │ │     1. gemini-2.5-flash      │
│  - .../actionItems/{actionId}│ │     2. gemini-2.0-flash      │
│  - .../conversations/{...}   │ │     3. gemini-1.5-flash      │
│  - .../digests/{digestId}    │ │     4. gemini-2.5-pro        │
│                              │ │  - Sanitized Payload Hygiene │
└──────────────────────────────┘ └──────────────┬───────────────┘
                                                │
                                                ▼
                                 ┌──────────────────────────────┐
                                 │   Google Gemini Flash API    │
                                 │   & Secret Manager Keys      │
                                 └──────────────────────────────┘
```

---

## 🔒 1. Firestore Database Schema & Security Rules

### Database Collections Architecture:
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
    // User root document
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;

      // Journal entries subcollection
      match /entries/{entryId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }

      // Action items & goals subcollection
      match /actionItems/{actionItemId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }

      // Multi-turn reflection messages
      match /conversations/{conversationId}/messages/{messageId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }

      // Weekly AI digests
      match /digests/{digestId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}
```

---

## 🛡️ 2. Structured Threat Summary Table (The 5 Threat Zones)

| Threat Zone | Identified Risk | Implemented Countermeasure | Standard |
|---|---|---|---|
| **1. Input Surfaces** | Malicious text, voice transcript injections, prompt overrides | Strict schema validation, null-safe payload parsing, bounded input lengths | OWASP A03 / LLM02 |
| **2. Planning & Reasoning** | Prompt injection, persona hijacking, jailbreak formatting | Isolated system instructions, strict JSON schema output parsing, resilient fallback ladder | OWASP LLM01 |
| **3. Tool Execution** | SSRF, privilege escalation, unauthenticated API triggers | Server-side Express proxy; API keys never exposed to client; strict input validation | OWASP A01 |
| **4. Memory & State** | Cross-user data leakage, unauthorized reads/writes in Firestore | Zero insecure defaults (`request.auth.uid == userId` path isolation across all subcollections) | Zero Trust Auth |
| **5. Inter-System Comm** | Gemini API token leakage, hardcoded credentials in bundle | Google Cloud Secret Manager / `.env` server-side injection; federated Google Auth only | OWASP A07 |

---

## 🚀 3. Google Cloud Run Deployment & Secret Management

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

## 🧪 4. End-to-End Functional Test Walkthroughs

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
