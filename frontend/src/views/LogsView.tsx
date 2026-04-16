/**
 * LogsView — full-page action log history with filtering.
 *
 * Botanical Observatory theme: full-page view of all execution logs
 * with tool and status filters, fetched from GET /logs.
 */

import { useState, useEffect, useCallback } from "react";
import {
  RefreshCw,
  Clock,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Filter,
} from "lucide-react";
import { API_BASE_URL } from "../config";
import type { LogEntry, PaginatedLogs } from "../types";
import { ToolBadge } from "../components/ToolBadge";
import { StatusIndicator } from "../components/StatusIndicator";

export function LogsView() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filterTool, setFilterTool] = useState<string>("");
  const [filterStatus, setFilterStatus] = useState<string>("");

  const PAGE_SIZE = 20;

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        page_size: String(PAGE_SIZE),
      });
      if (filterTool) params.set("tool", filterTool);
      if (filterStatus) params.set("status", filterStatus);

      const res = await fetch(`${API_BASE_URL}/logs?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch logs");
      const data: PaginatedLogs = await res.json();
      setLogs(data.items ?? []);
      setTotal(data.total);
    } catch {
      setLogs([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, filterTool, filterStatus]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <section className="flex-1 p-8 max-w-7xl mx-auto w-full overflow-y-auto scrollbar-thin">
      {/* Header */}
      <div className="mb-8 flex items-end justify-between">
        <div>
          <span className="font-label text-[10px] font-bold text-accent-green uppercase tracking-[0.2em]">
            System Records
          </span>
          <h1 className="text-4xl font-headline font-bold text-on-surface tracking-tight">
            Execution Logs
          </h1>
          <p className="text-primary-fixed-dim text-sm mt-1">
            {total} total log entries across all sessions.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchLogs}
          disabled={loading}
          className="p-2 rounded-full hover:bg-surface-container-high transition-colors"
          title="Refresh"
        >
          <RefreshCw
            className={`w-5 h-5 text-accent-green ${loading ? "animate-spin" : ""}`}
          />
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4 mb-6">
        <Filter className="w-4 h-4 text-accent-green/60" />
        <select
          value={filterTool}
          onChange={(e) => {
            setFilterTool(e.target.value);
            setPage(1);
          }}
          className="bg-surface-container-high border border-outline-variant/20 rounded-full px-4 py-2 text-xs font-label text-on-surface focus:ring-1 focus:ring-primary/30 focus:border-primary/30"
        >
          <option value="">All Tools</option>
          <option value="csv_analyzer">CSV Analyzer</option>
          <option value="meeting_scheduler">Meeting Scheduler</option>
          <option value="report_summarizer">Report Summarizer</option>
        </select>
        <select
          value={filterStatus}
          onChange={(e) => {
            setFilterStatus(e.target.value);
            setPage(1);
          }}
          className="bg-surface-container-high border border-outline-variant/20 rounded-full px-4 py-2 text-xs font-label text-on-surface focus:ring-1 focus:ring-primary/30 focus:border-primary/30"
        >
          <option value="">All Status</option>
          <option value="success">Success</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {/* Log cards */}
      <div className="space-y-4">
        {logs.length === 0 && !loading && (
          <p className="text-center text-sm text-accent-green/40 py-16 font-label uppercase tracking-widest">
            No logs match the current filters
          </p>
        )}

        {logs.map((log) => (
          <div
            key={log.id}
            className="glass-surface p-5 rounded-2xl flex items-center justify-between hover:translate-x-1 transition-transform duration-300 group"
          >
            <div className="flex items-center gap-5 min-w-0">
              <StatusIndicator status={log.status} size="md" />
              <div className="min-w-0">
                <div className="flex items-center gap-3 mb-1">
                  <ToolBadge toolName={log.tool_used} />
                  <span className="text-[10px] text-outline font-label">
                    Step {log.step_number}
                  </span>
                </div>
                {log.intent && (
                  <p className="text-sm text-on-background group-hover:text-primary transition-colors line-clamp-2">
                    {log.intent}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-6 shrink-0 ml-4">
              <div className="flex items-center gap-1 text-[10px] font-label text-outline uppercase tracking-wider">
                <Clock className="w-3 h-3" />
                <span>
                  {log.duration_ms >= 1000
                    ? `${(log.duration_ms / 1000).toFixed(1)}s`
                    : `${log.duration_ms}ms`}
                </span>
              </div>
              <div className="flex items-center gap-1 text-[10px] font-label text-outline uppercase tracking-wider">
                <Calendar className="w-3 h-3" />
                <span>{new Date(log.created_at).toLocaleDateString()}</span>
              </div>
              <span className="text-[10px] text-primary/40 font-mono">
                {log.session_id.slice(0, 8)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {total > PAGE_SIZE && (
        <div className="flex items-center justify-center gap-4 mt-8">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="p-2 rounded-full hover:bg-surface-container-high transition-colors disabled:opacity-30"
          >
            <ChevronLeft className="w-5 h-5 text-primary" />
          </button>
          <span className="text-xs font-label text-accent-green/60 uppercase tracking-widest">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="p-2 rounded-full hover:bg-surface-container-high transition-colors disabled:opacity-30"
          >
            <ChevronRight className="w-5 h-5 text-primary" />
          </button>
        </div>
      )}
    </section>
  );
}
