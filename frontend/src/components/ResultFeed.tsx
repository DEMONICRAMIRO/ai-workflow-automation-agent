/**
 * ResultFeed — scrollable list of agent conversation entries.
 *
 * Botanical Observatory theme: glassmorphic response cards, tonal layering,
 * organic typography with Space Grotesk labels and Manrope body text.
 */

import { useRef, useEffect } from "react";
import { Sparkles, FileText } from "lucide-react";
import type { ConversationEntry } from "../types";
import { ToolBadge } from "./ToolBadge";

interface ResultFeedProps {
  entries: ConversationEntry[];
  isLoading: boolean;
}

export function ResultFeed({ entries, isLoading }: ResultFeedProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new entries
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [entries.length, isLoading]);

  return (
    <div className="flex-1 overflow-y-auto px-8 py-12 space-y-12 scrollbar-thin scroll-smooth">
      {/* Empty state */}
      {entries.length === 0 && !isLoading && (
        <div className="flex flex-col items-center justify-center h-full gap-4">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Sparkles className="w-8 h-8 text-primary/40" />
          </div>
          <div className="text-center space-y-1.5">
            <p className="text-lg font-headline font-bold text-on-surface tracking-tight">
              Botanical Observatory
            </p>
            <p className="text-sm text-accent-green/60 max-w-sm font-body">
              Type a command below to analyze data, schedule meetings, or
              send reports. The agent will chain tools automatically.
            </p>
          </div>
        </div>
      )}

      {/* Conversation entries */}
      {entries.map((entry) => {
        const tools = [
          ...new Set(entry.response.trace.map((s) => s.tool_used)),
        ];

        return (
          <div key={entry.id} className="max-w-4xl mx-auto w-full space-y-12 animate-in">
            {/* User message */}
            <div className="flex flex-col gap-3 max-w-2xl">
              <span className="font-label small-caps text-accent-green text-xs font-bold">
                Researcher
              </span>
              <div className="bg-surface-container-high/40 p-6 rounded-2xl border border-outline-variant/10">
                <p className="text-mint-text font-body text-[15px] leading-relaxed">
                  {entry.command}
                </p>
                {/* Attached file chip */}
                {entry.fileName && (
                  <div className="mt-4 flex items-center gap-3 bg-surface-container-lowest p-2 rounded-lg border border-outline-variant/20 w-fit">
                    <FileText className="w-5 h-5 text-primary" />
                    <span className="text-xs font-label">{entry.fileName}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Agent response card */}
            <div className="flex flex-col gap-3 w-full">
              <div className="flex items-center gap-3">
                <span className="font-label small-caps text-accent-green text-xs font-bold">
                  Botanical AI
                </span>
                {tools.map((tool) => (
                  <ToolBadge key={tool} toolName={tool} />
                ))}
              </div>
              <div className="glass-panel p-8 rounded-xl border border-primary/10 shadow-2xl">
                {/* AI answer */}
                <p className="font-body text-mint-text leading-relaxed whitespace-pre-wrap">
                  {entry.response.answer}
                </p>

                {/* Metadata footer */}
                <div className="flex items-center gap-6 pt-6 mt-6 border-t border-outline-variant/20">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-label text-accent-green/60 uppercase tracking-tighter">
                      Steps
                    </span>
                    <span className="text-primary font-headline font-bold">
                      {entry.response.trace.length} STEP
                      {entry.response.trace.length !== 1 ? "S" : ""}
                    </span>
                  </div>
                  <div className="w-[1px] h-8 bg-outline-variant/20" />
                  <div className="flex flex-col">
                    <span className="text-[10px] font-label text-accent-green/60 uppercase tracking-tighter">
                      Latency
                    </span>
                    <span className="text-primary font-headline font-bold">
                      {entry.response.trace.reduce(
                        (sum, s) => sum + s.duration_ms,
                        0
                      )}
                      MS
                    </span>
                  </div>
                  <div className="w-[1px] h-8 bg-outline-variant/20" />
                  <div className="flex flex-col">
                    <span className="text-[10px] font-label text-accent-green/60 uppercase tracking-tighter">
                      Session
                    </span>
                    <span className="text-primary font-headline font-bold">
                      {entry.response.session_id.slice(0, 8).toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* Loading indicator */}
      {isLoading && (
        <div className="max-w-4xl mx-auto flex items-center gap-4 p-6 animate-pulse">
          <div className="w-10 h-10 rounded-full bg-surface-container-highest flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-primary/40" />
          </div>
          <p className="text-xs font-label uppercase tracking-[0.2em] text-primary/40">
            Analyzing Sequence Delta...
          </p>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
