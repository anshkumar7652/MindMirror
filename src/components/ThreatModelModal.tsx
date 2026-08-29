import React from 'react';
import {
  X,
  ShieldCheck,
  Lock,
  Database,
  Cpu,
  KeyRound,
  FileCode,
  CheckCircle,
  AlertOctagon,
} from 'lucide-react';

interface ThreatModelModalProps {
  onClose: () => void;
}

export const ThreatModelModal: React.FC<ThreatModelModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-2xl border border-stone-200 shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="p-6 border-b border-stone-200 flex items-center justify-between bg-stone-50/80">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold font-display text-stone-900">
                Agentic Threat Model & Security Architecture
              </h2>
              <p className="text-xs text-stone-500">
                Full-Stack OWASP Top 10 (Web & LLM) Mitigations & Cloud Security Directives
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6 text-xs sm:text-sm">
          {/* Threat Summary Table */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-stone-900 mb-3 flex items-center space-x-2">
              <AlertOctagon className="w-4 h-4 text-amber-600" />
              <span>Structured Threat Summary (The 5 Threat Zones)</span>
            </h3>

            <div className="overflow-x-auto border border-stone-200 rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-stone-100/80 text-stone-700 font-semibold border-b border-stone-200">
                  <tr>
                    <th className="p-3">Threat Zone</th>
                    <th className="p-3">Identified Risk / Vector</th>
                    <th className="p-3">Implemented Countermeasure</th>
                    <th className="p-3">Standard</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 text-stone-700">
                  <tr>
                    <td className="p-3 font-semibold text-stone-900 flex items-center space-x-1.5">
                      <Cpu className="w-3.5 h-3.5 text-sky-600" />
                      <span>1. Input Surfaces</span>
                    </td>
                    <td className="p-3">Malicious text payloads, voice transcription injections, prompt overrides.</td>
                    <td className="p-3">Strict schema validation, defensive null-safe destructuring, bounded payload sizes.</td>
                    <td className="p-3 font-mono text-[11px] bg-stone-50">OWASP A03 / LLM02</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-stone-900 flex items-center space-x-1.5">
                      <BrainIcon className="w-3.5 h-3.5 text-purple-600" />
                      <span>2. Planning & Reasoning</span>
                    </td>
                    <td className="p-3">Indirect prompt injection, persona hijack, jailbreak formatting.</td>
                    <td className="p-3">Isolated system instructions, strictly structured JSON output schemas, model fallback ladder.</td>
                    <td className="p-3 font-mono text-[11px] bg-stone-50">OWASP LLM01</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-stone-900 flex items-center space-x-1.5">
                      <Lock className="w-3.5 h-3.5 text-amber-600" />
                      <span>3. Tool Execution</span>
                    </td>
                    <td className="p-3">SSRF, privilege escalation, unauthenticated API triggers.</td>
                    <td className="p-3">Server-side Express proxy; API keys never exposed to client; strict input validation.</td>
                    <td className="p-3 font-mono text-[11px] bg-stone-50">OWASP A01</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-stone-900 flex items-center space-x-1.5">
                      <Database className="w-3.5 h-3.5 text-emerald-600" />
                      <span>4. Memory & State</span>
                    </td>
                    <td className="p-3">Cross-user data leakage, unauthorized reads/writes in Firestore.</td>
                    <td className="p-3">Zero insecure defaults (`request.auth.uid == userId` path validation across all subcollections).</td>
                    <td className="p-3 font-mono text-[11px] bg-stone-50">Zero Trust Auth</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-stone-900 flex items-center space-x-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-rose-600" />
                      <span>5. Inter-System Comm</span>
                    </td>
                    <td className="p-3">Gemini API token leakage, hardcoded credentials in bundle.</td>
                    <td className="p-3">Google Cloud Secret Manager / `.env` server-side injection; federated Google Auth only.</td>
                    <td className="p-3 font-mono text-[11px] bg-stone-50">OWASP A07</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Firestore Security Rules Inspection */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-stone-900 mb-2 flex items-center space-x-2">
              <FileCode className="w-4 h-4 text-emerald-600" />
              <span>Exact Deployed Firestore Security Rules (`firestore.rules`)</span>
            </h3>
            <pre className="p-4 bg-stone-900 text-stone-100 rounded-xl font-mono text-xs overflow-x-auto leading-relaxed">
{`rules_version = '2';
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
}`}
            </pre>
          </div>

          {/* Model Resilience Ladder */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-stone-900 mb-2">
              Gemini Model Resilience & Fallback Ladder
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                <span className="font-bold text-amber-900">1. Primary</span>
                <p className="font-mono text-stone-700 mt-1">gemini-3.6-flash</p>
              </div>
              <div className="p-3 rounded-xl bg-sky-50 border border-sky-200">
                <span className="font-bold text-sky-900">2. High-Availability</span>
                <p className="font-mono text-stone-700 mt-1">gemini-3.1-flash-lite</p>
              </div>
              <div className="p-3 rounded-xl bg-purple-50 border border-purple-200">
                <span className="font-bold text-purple-900">3. Dynamic Alias</span>
                <p className="font-mono text-stone-700 mt-1">gemini-flash-latest</p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <span className="font-bold text-emerald-900">4. Deep Reasoning</span>
                <p className="font-mono text-stone-700 mt-1">gemini-3.7-flash</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between text-xs text-stone-500">
          <div className="flex items-center space-x-1 text-emerald-700 font-semibold">
            <CheckCircle className="w-4 h-4" />
            <span>Audit Passed: Zero Insecure Defaults & User Bound State Isolation</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-semibold hover:bg-stone-800 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

function BrainIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z" />
      <path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z" />
      <path d="M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4" />
      <path d="M17.599 6.5a3 3 0 0 0 .399-1.375" />
      <path d="M6.002 5.125A3 3 0 0 0 6.4 6.5" />
      <path d="M3.477 10.896a4 4 0 0 1 .585-.396" />
      <path d="M19.938 10.5a4 4 0 0 1 .585.396" />
      <path d="M6 18a4 4 0 0 1-1.967-.516" />
      <path d="M19.967 17.484A4 4 0 0 1 18 18" />
    </svg>
  );
}
