/**
 * LogDrawer — slide-in overlay showing historical action logs.
 *
 * Botanical Observatory theme: glass-panel drawer with ghost border
 * log cards, animated slide-in, and overlay backdrop.
 * Fetches from GET /logs with pagination.
 */

import { useState, useEffect, useCallback } from "react";
import { X, RefreshCw, Clock, Calendar } from "lucide-react";
import { API_BASE_URL } from "../config";
import type { LogEntry, PaginatedLogs } from "../types";
import { ToolBadge } from "./ToolBadge";
import { StatusIndicator } from "./StatusIndicator";

interface LogDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function LogDrawer({ isOpen, onClose }: LogDrawerProps) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/logs?page=1&page_size=50`);
      if (!res.ok) throw new Error("Failed to fetch logs");
      const data: PaginatedLogs = await res.json();
      setLogs(data.items ?? []);
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) fetchLogs();
  }, [isOpen, fetchLogs]);

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-[60] backdrop-blur-[2px]"
          onClick={onClose}
        />
      )}

      {/* Drawer */}
      <aside
        className={`fixed right-0 top-0 h-full w-[320px] glass-panel z-[70] shadow-[-20px_0_40px_rgba(0,0,0,0.5)] flex flex-col transform transition-transform duration-300 ease-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="p-6 border-b border-outline-variant/15 flex items-center justify-between">
          <div>
            <h2 className="font-headline text-xl font-bold text-primary tracking-tight">
              History
            </h2>
            <p className="font-label text-[10px] uppercase tracking-widest text-accent-green">
              Execution Logs
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={fetchLogs}
              className="p-1.5 rounded-lg hover:bg-surface-container-high transition-colors"
              title="Refresh"
            >
              <RefreshCw
                className={`w-4 h-4 text-outline ${
                  loading ? "animate-spin" : ""
                }`}
              />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-surface-container-high transition-colors"
            >
              <X className="w-4 h-4 text-outline" />
            </button>
          </div>
        </div>

        {/* Log entries */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
          {logs.length === 0 && !loading && (
            <p className="text-center text-xs text-accent-green/40 mt-8 font-label uppercase tracking-widest">
              No logs yet
            </p>
          )}

          {logs.map((log) => (
            <div
              key={log.id}
              className="bg-surface-container-highest/40 p-4 rounded-xl border border-outline-variant/10 hover:border-primary/30 transition-all cursor-pointer group"
            >
              <div className="flex justify-between items-start mb-2">
                <ToolBadge toolName={log.tool_used} />
                <StatusIndicator status={log.status} />
              </div>
              {log.intent && (
                <h4 className="text-sm font-medium text-on-background mb-1 group-hover:text-primary transition-colors line-clamp-2">
                  {log.intent}
                </h4>
              )}
              <div className="flex items-center gap-3 mt-3 text-[10px] font-label text-outline uppercase tracking-wider">
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>
                    {log.duration_ms >= 1000
                      ? `${(log.duration_ms / 1000).toFixed(1)}s`
                      : `${log.duration_ms}ms`}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  <span>
                    {new Date(log.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <footer className="p-6 border-t border-outline-variant/15 flex justify-center gap-4 items-center w-full bg-surface-container-low/50 font-body text-[10px] text-accent-green/40">
          <span>© 2024 Botanical Systems LLC</span>
        </footer>
      </aside>
    </>
  );
}
