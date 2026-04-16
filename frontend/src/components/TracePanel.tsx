/**
 * TracePanel — vertical timeline of agent execution steps.
 *
 * Botanical Observatory theme: connected trace nodes with glowing dots,
 * vertical connector lines, and expandable JSON detail panels.
 * Styled per the "Trace Node" spec in DESIGN.md.
 */

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { TraceStep } from "../types";
import { StatusIndicator } from "./StatusIndicator";

interface TracePanelProps {
  trace: TraceStep[];
  isLoading: boolean;
}

export function TracePanel({ trace, isLoading }: TracePanelProps) {
  const [expandedStep, setExpandedStep] = useState<number | null>(null);

  const toggleStep = (stepNumber: number) => {
    setExpandedStep((prev) => (prev === stepNumber ? null : stepNumber));
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-outline-variant/15 flex justify-between items-center">
        <h3 className="font-headline font-bold text-primary uppercase tracking-widest text-xs">
          Analysis Trace
        </h3>
        {isLoading && (
          <span className="flex items-center gap-1.5 text-xs text-accent-green/60">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            Processing
          </span>
        )}
      </div>

      {/* Trace steps — vertical timeline */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-thin relative">
        {trace.length === 0 && !isLoading && (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-accent-green/40">
            <p className="text-xs font-label uppercase tracking-widest">
              Trace steps will appear here
            </p>
          </div>
        )}

        {trace.map((step, index) => {
          const isLast = index === trace.length - 1;
          const isExpanded = expandedStep === step.step_number;

          return (
            <div key={step.step_number} className="relative pl-6">
              {/* Glowing dot */}
              <div
                className={`absolute left-0 top-1 w-2 h-2 rounded-full ${
                  step.status === "success"
                    ? "bg-primary glow-pulse"
                    : "bg-error shadow-[0_0_8px_rgba(255,180,171,0.6)]"
                }`}
              />
              {/* Vertical connector line */}
              {!isLast && (
                <div className="absolute left-[3px] top-4 bottom-[-24px] w-[1px] bg-outline-variant/30" />
              )}

              <div className="space-y-2">
                {/* Step header row */}
                <button
                  type="button"
                  onClick={() => toggleStep(step.step_number)}
                  className="flex justify-between items-center w-full text-left group"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-label text-primary font-bold">
                      {String(step.step_number).padStart(2, "0")}_{step.tool_used.toUpperCase()}
                    </span>
                    <StatusIndicator status={step.status} />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] text-accent-green/40 font-mono">
                      {step.duration_ms}ms
                    </span>
                    {isExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5 text-accent-green/40" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-accent-green/40" />
                    )}
                  </div>
                </button>

                {/* Expanded detail panel */}
                {isExpanded && (
                  <div className="space-y-3 animate-in">
                    {step.error_message && (
                      <div className="px-3 py-2 rounded-lg bg-error-container/20 text-on-error-container text-xs">
                        {step.error_message}
                      </div>
                    )}
                    <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant/10">
                      <p className="text-[9px] font-label text-accent-green/60 uppercase tracking-widest mb-1">
                        Input
                      </p>
                      <code className="text-[10px] text-primary/70 font-mono leading-tight block whitespace-pre-wrap break-all">
                        {JSON.stringify(step.input, null, 2)}
                      </code>
                    </div>
                    <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant/10">
                      <p className="text-[9px] font-label text-accent-green/60 uppercase tracking-widest mb-1">
                        Output
                      </p>
                      <code className="text-[10px] text-primary/70 font-mono leading-tight block whitespace-pre-wrap break-all max-h-40 overflow-y-auto">
                        {JSON.stringify(step.output, null, 2)}
                      </code>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Trace footer metrics */}
      {trace.length > 0 && (
        <div className="p-6 bg-surface-container-high border-t border-outline-variant/20">
          <div className="flex justify-between text-[10px] font-label text-accent-green/60 uppercase tracking-widest mb-4">
            <span>Performance Meta</span>
            <span>
              {trace.filter((s) => s.status === "success").length}/{trace.length} Passed
            </span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 bg-background/50 rounded-sm border border-outline-variant/10">
              <div className="text-[9px] text-accent-green/50 mb-1">Total Latency</div>
              <div className="text-sm font-headline font-bold text-primary">
                {trace.reduce((sum, s) => sum + s.duration_ms, 0)}ms
              </div>
            </div>
            <div className="p-3 bg-background/50 rounded-sm border border-outline-variant/10">
              <div className="text-[9px] text-accent-green/50 mb-1">Steps</div>
              <div className="text-sm font-headline font-bold text-primary">
                {trace.length}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
