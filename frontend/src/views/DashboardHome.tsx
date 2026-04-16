/**
 * DashboardHome — overview dashboard with live stats and recent activity.
 *
 * Botanical Observatory theme: bento grid stat tiles, glassmorphic
 * activity cards, and editorial typography.
 * Fetches live data from GET /logs and GET /tools.
 */

import { useState, useEffect, useCallback } from "react";
import {
  GitMerge,
  ShieldCheck,
  Clock,
  Wrench,
  ChevronRight,
  Table,
  TrendingUp,
  RefreshCw,
} from "lucide-react";
import { API_BASE_URL } from "../config";
import type { LogEntry, PaginatedLogs, ToolInfo, DashboardStats } from "../types";

export function DashboardHome() {
  const [stats, setStats] = useState<DashboardStats>({
    totalRuns: 0,
    successRate: 0,
    avgDuration: 0,
    toolsUsed: 0,
  });
  const [recentLogs, setRecentLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [logsRes, toolsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/logs?page=1&page_size=100`),
        fetch(`${API_BASE_URL}/tools`),
      ]);

      let logs: LogEntry[] = [];
      let tools: ToolInfo[] = [];

      if (logsRes.ok) {
        const logsData: PaginatedLogs = await logsRes.json();
        logs = logsData.items ?? [];
      }

      if (toolsRes.ok) {
        tools = await toolsRes.json();
      }

      // Compute stats from logs
      const total = logs.length;
      const successes = logs.filter((l) => l.status === "success").length;
      const avgMs =
        total > 0
          ? Math.round(logs.reduce((sum, l) => sum + l.duration_ms, 0) / total)
          : 0;

      setStats({
        totalRuns: total,
        successRate: total > 0 ? Math.round((successes / total) * 1000) / 10 : 0,
        avgDuration: avgMs,
        toolsUsed: tools.length,
      });

      setRecentLogs(logs.slice(0, 5));
    } catch {
      // Leave defaults
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const STAT_TILES = [
    {
      label: "Total Runs",
      value: stats.totalRuns.toLocaleString(),
      sub: "All time",
      icon: GitMerge,
    },
    {
      label: "Success Rate",
      value: `${stats.successRate}%`,
      sub: stats.successRate >= 95 ? "Optimal" : "Needs attention",
      icon: ShieldCheck,
    },
    {
      label: "Avg Duration",
      value: `${stats.avgDuration}ms`,
      sub: "Per step",
      icon: Clock,
    },
    {
      label: "Tools Registered",
      value: String(stats.toolsUsed),
      sub: "Active",
      icon: Wrench,
    },
  ];

  const TOOL_ICONS: Record<string, typeof Table> = {
    csv_analyzer: Table,
    report_summarizer: TrendingUp,
  };

  return (
    <section className="p-8 max-w-7xl mx-auto w-full">
      {/* Page header */}
      <div className="mb-10 flex items-end justify-between">
        <div>
          <h1 className="text-4xl font-headline font-bold text-on-surface tracking-tight mb-2">
            Ecosystem Health
          </h1>
          <p className="text-primary-fixed-dim text-sm max-w-lg">
            Monitoring real-time signal propagation and agent-to-tool neural
            mapping across the observatory.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchDashboardData}
          disabled={loading}
          className="p-2 rounded-full hover:bg-surface-container-high transition-colors"
          title="Refresh"
        >
          <RefreshCw
            className={`w-5 h-5 text-accent-green ${loading ? "animate-spin" : ""}`}
          />
        </button>
      </div>

      {/* Bento grid stat tiles */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
        {STAT_TILES.map(({ label, value, sub, icon: Icon }) => (
          <div
            key={label}
            className="bg-deep-jungle p-8 rounded-2xl relative overflow-hidden group hover:brightness-110 transition-all border border-white/5"
          >
            <div className="flex justify-between items-start mb-4">
              <p className="font-label uppercase tracking-widest text-[11px] font-bold text-accent-green">
                {label}
              </p>
              <div className="w-8 h-8 rounded-full bg-[#1A3D37] flex items-center justify-center">
                <Icon className="w-4 h-4 text-primary" />
              </div>
            </div>
            <div className="flex items-end gap-3">
              <span className="text-4xl font-headline font-bold text-mint-text">
                {loading ? "—" : value}
              </span>
              <span className="text-primary text-[10px] font-bold mb-1.5">
                {sub}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Recent activity */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-headline font-bold text-on-surface tracking-tight">
          Recent Activity
        </h2>
      </div>

      <div className="space-y-4">
        {recentLogs.length === 0 && !loading && (
          <p className="text-center text-sm text-accent-green/40 py-8 font-label uppercase tracking-widest">
            No activity yet — run your first workflow!
          </p>
        )}

        {recentLogs.map((log) => {
          const ToolIcon = TOOL_ICONS[log.tool_used] ?? Wrench;
          return (
            <div
              key={log.id}
              className="glass-surface p-5 rounded-2xl flex items-center justify-between hover:translate-x-2 transition-transform duration-300"
            >
              <div className="flex items-center gap-6">
                <div className="w-12 h-12 rounded-xl bg-primary-container/20 flex items-center justify-center text-primary">
                  <ToolIcon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-on-surface font-semibold text-sm">
                    {log.tool_used.replace(/_/g, " ")}
                  </h3>
                  <p className="text-[10px] text-accent-green/60 font-label uppercase tracking-widest mt-0.5">
                    {log.status === "success"
                      ? "Execution Successful"
                      : "Execution Failed"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-8">
                <div className="hidden md:block text-right">
                  <p className="text-xs text-on-surface/80 line-clamp-2 max-w-[200px]">
                    {log.intent ?? "—"}
                  </p>
                  <p className="text-[10px] text-primary/40">
                    Session: {log.session_id.slice(0, 8)}
                  </p>
                </div>
                <span className="text-xs text-primary/40 font-medium">
                  {log.duration_ms}ms
                </span>
                <ChevronRight className="w-5 h-5 text-primary/60" />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
