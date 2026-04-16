/**
 * AnalyzeView — CSV analysis view that displays the last CSV analysis result.
 *
 * Botanical Observatory theme: glassmorphic table card, bento metadata grid,
 * and atmospheric depth elements.
 *
 * Fetches the most recent csv_analyzer log from GET /logs and
 * displays its input/output as a structured table and stat cards.
 */

import { useState, useEffect, useCallback } from "react";
import {
  Database,
  Lightbulb,
  Clock,
  Filter,
  ArrowUpDown,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../config";
import type { LogEntry, PaginatedLogs } from "../types";

interface CsvRow {
  [key: string]: string | number;
}

export function AnalyzeView() {
  const [analysisLog, setAnalysisLog] = useState<LogEntry | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalysis = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `${API_BASE_URL}/logs?page=1&page_size=20&tool=csv_analyzer`
      );
      if (!res.ok) throw new Error("Failed to fetch");
      const data: PaginatedLogs = await res.json();
      const csvLogs = data.items ?? [];
      setAnalysisLog(csvLogs.length > 0 ? csvLogs[0] : null);
    } catch {
      setAnalysisLog(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalysis();
  }, [fetchAnalysis]);

  // Extract table data, stats, and trends from the log output
  const output = analysisLog?.output ?? {};
  const stats = (output.stats ?? {}) as Record<string, unknown>;
  const trends = (output.trends ?? []) as string[];
  const rawRows = (output.sample_rows ?? output.rows ?? []) as CsvRow[];
  const columns =
    rawRows.length > 0 ? Object.keys(rawRows[0]) : [];
  const fileName =
    ((analysisLog?.input as Record<string, unknown>)?.file_url as string)
      ?.split("/")
      .pop() ?? "analysis.csv";

  return (
    <section className="flex-1 p-8 flex flex-col items-center relative overflow-y-auto scrollbar-thin">
      {/* Atmospheric depth blobs */}
      <div className="absolute top-1/4 -right-24 w-96 h-96 bg-primary/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 -left-24 w-64 h-64 bg-secondary/5 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-6xl z-10 space-y-6">
        {/* Header */}
        <div className="flex items-end justify-between px-2">
          <div className="space-y-1">
            <span className="font-label text-[10px] font-bold text-accent-green uppercase tracking-[0.2em]">
              Data Analysis {analysisLog ? "Complete" : "Idle"}
            </span>
            <h2 className="text-3xl font-headline font-bold text-on-background tracking-tight">
              {loading ? "Loading..." : analysisLog ? fileName : "No Analysis Yet"}
            </h2>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={fetchAnalysis}
              disabled={loading}
              className="px-3 py-1 bg-surface-container-highest rounded-full flex items-center gap-2 hover:brightness-110 transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-accent-green ${loading ? "animate-spin" : ""}`} />
              <span className="text-[10px] font-bold text-accent-green uppercase font-label">
                Refresh
              </span>
            </button>
            {analysisLog && (
              <div className="px-3 py-1 bg-primary/10 border border-primary/20 rounded-full flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary" />
                <span className="text-[10px] font-bold text-primary uppercase font-label">
                  {analysisLog.status === "success" ? "Processed" : "Failed"}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Empty state */}
        {!loading && !analysisLog && (
          <div className="glass-surface rounded-xl p-16 border border-outline-variant/15 flex flex-col items-center justify-center gap-4">
            <Database className="w-12 h-12 text-accent-green/30" />
            <p className="text-sm text-accent-green/60 text-center max-w-sm">
              No CSV analysis data found. Go to the{" "}
              <span className="text-primary font-medium">Chat</span> view, attach a CSV
              file, and ask the agent to analyze it.
            </p>
          </div>
        )}

        {/* Table card */}
        {analysisLog && columns.length > 0 && (
          <div className="glass-surface rounded-xl overflow-hidden border border-outline-variant/15 shadow-[0_40px_100px_rgba(0,0,0,0.4)]">
            {/* Table toolbar */}
            <div className="p-4 border-b border-outline-variant/10 flex justify-between items-center bg-surface-container-highest/30">
              <div className="flex gap-4">
                <button
                  type="button"
                  className="flex items-center gap-2 text-xs font-label font-bold text-primary"
                >
                  <Filter className="w-4 h-4" />
                  <span>Filter</span>
                </button>
                <button
                  type="button"
                  className="flex items-center gap-2 text-xs font-label font-bold text-accent-green opacity-60"
                >
                  <ArrowUpDown className="w-4 h-4" />
                  <span>Sort</span>
                </button>
              </div>
              <span className="text-[10px] font-label text-accent-green/40 uppercase py-1">
                Displaying {rawRows.length} entries
              </span>
            </div>

            {/* Table */}
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-high/40">
                    {columns.map((col) => (
                      <th
                        key={col}
                        className="p-5 font-label text-[10px] font-bold text-accent-green uppercase tracking-widest border-b border-outline-variant/10"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {rawRows.map((row, i) => (
                    <tr
                      key={i}
                      className="hover:bg-primary/5 transition-colors"
                    >
                      {columns.map((col) => (
                        <td
                          key={col}
                          className="p-5 text-on-surface border-b border-outline-variant/5"
                        >
                          {String(row[col] ?? "")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Trends display */}
        {analysisLog && trends.length > 0 && (
          <div className="glass-surface p-6 rounded-lg border border-outline-variant/15">
            <p className="font-label text-[10px] font-bold text-accent-green uppercase tracking-widest mb-3">
              Detected Trends
            </p>
            <ul className="space-y-2 text-sm text-mint-text">
              {trends.map((trend, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-1 h-1 bg-primary rounded-full mt-2 shrink-0" />
                  {trend}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Bento metadata grid */}
        {analysisLog && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="glass-surface p-6 rounded-lg border border-outline-variant/15 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center">
                <Database className="w-6 h-6 text-secondary" />
              </div>
              <div>
                <p className="font-label text-[10px] font-bold text-accent-green uppercase tracking-widest">
                  Rows Processed
                </p>
                <p className="text-xl font-bold text-on-background">
                  {(stats.row_count as number) ?? rawRows.length}
                </p>
              </div>
            </div>
            <div className="glass-surface p-6 rounded-lg border border-outline-variant/15 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Lightbulb className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="font-label text-[10px] font-bold text-accent-green uppercase tracking-widest">
                  Trends Found
                </p>
                <p className="text-xl font-bold text-on-background">
                  {trends.length}
                </p>
              </div>
            </div>
            <div className="glass-surface p-6 rounded-lg border border-outline-variant/15 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-tertiary-container/10 flex items-center justify-center">
                <Clock className="w-6 h-6 text-tertiary-container" />
              </div>
              <div>
                <p className="font-label text-[10px] font-bold text-accent-green uppercase tracking-widest">
                  Duration
                </p>
                <p className="text-xl font-bold text-on-background">
                  {analysisLog.duration_ms}ms
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
