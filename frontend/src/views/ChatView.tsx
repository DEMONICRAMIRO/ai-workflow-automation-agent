/**
 * ChatView — main chat feed + trace panel, wired to POST /agent.
 *
 * Manages conversation state (entries, loading, trace, errors).
 * Sends commands and optional file_url to the /agent endpoint.
 * Renders the ResultFeed in the centre and TracePanel on the right.
 */

import { useState, useCallback } from "react";
import { API_BASE_URL } from "../config";
import type { ConversationEntry, AgentResponse, TraceStep } from "../types";
import { ChatInput } from "../components/ChatInput";
import { ResultFeed } from "../components/ResultFeed";
import { TracePanel } from "../components/TracePanel";

export function ChatView() {
  const [entries, setEntries] = useState<ConversationEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTrace, setCurrentTrace] = useState<TraceStep[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = useCallback(
    async (command: string, fileUrl?: string) => {
      setIsLoading(true);
      setError(null);
      setCurrentTrace([]);

      try {
        const payload: Record<string, string> = {
          command,
          user_id: "user-1",
        };
        if (fileUrl) {
          payload.file_url = fileUrl;
        }

        const res = await fetch(`${API_BASE_URL}/agent`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const detail = await res.json().catch(() => ({}));
          throw new Error(detail.detail ?? `Server error: ${res.status}`);
        }

        const data: AgentResponse = await res.json();

        // Update trace panel
        setCurrentTrace(data.trace);

        // Add to conversation feed
        const newEntry: ConversationEntry = {
          id: `${Date.now()}-${data.session_id}`,
          command,
          response: data,
          timestamp: new Date(),
          fileName: fileUrl ? fileUrl.split("/").pop() : undefined,
        };

        setEntries((prev) => [...prev, newEntry]);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Unknown error";
        setError(msg);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  return (
    <div className="flex h-full relative">
      {/* Main centre: chat feed + input */}
      <main className="flex-1 flex flex-col min-w-0 mr-[340px]">
        {/* Error banner */}
        {error && (
          <div className="mx-8 mt-4 px-4 py-2.5 rounded-xl bg-error-container/20 border border-error/20 text-on-error-container text-sm flex items-center justify-between">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="ml-3 text-error hover:text-on-error-container text-xs font-medium"
            >
              Dismiss
            </button>
          </div>
        )}

        <ResultFeed entries={entries} isLoading={isLoading} />
        <ChatInput onSubmit={handleSubmit} isLoading={isLoading} />
      </main>

      {/* Right: Trace panel */}
      <aside className="fixed right-0 top-[56px] bottom-0 w-[340px] bg-surface-container-low border-l border-primary/10 flex flex-col z-30 overflow-hidden">
        <TracePanel trace={currentTrace} isLoading={isLoading} />
      </aside>
    </div>
  );
}
