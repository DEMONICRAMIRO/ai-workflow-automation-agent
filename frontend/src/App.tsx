/**
 * Root application component.
 *
 * Botanical Observatory layout: glassmorphic sidebar (fixed left),
 * top navigation bar, and a routed main content area.
 * Uses react-router-dom for multi-view navigation.
 */

import { Routes, Route, useLocation } from "react-router-dom";
import { useState } from "react";
import { Bell, Search, History } from "lucide-react";
import { Sidebar } from "./components/Sidebar";
import { LogDrawer } from "./components/LogDrawer";
import { DashboardHome } from "./views/DashboardHome";
import { ChatView } from "./views/ChatView";
import { AnalyzeView } from "./views/AnalyzeView";
import { LogsView } from "./views/LogsView";

/** Maps route paths to top-nav label for active indicator. */
const ROUTE_LABELS: Record<string, string> = {
  "/": "Dashboard",
  "/chat": "Chat",
  "/analyze": "Analyze",
  "/logs": "Logs",
};

export default function App() {
  const location = useLocation();
  const [showLogs, setShowLogs] = useState(false);
  const currentLabel = ROUTE_LABELS[location.pathname] ?? "";

  return (
    <div className="h-screen flex overflow-hidden bg-background text-on-background font-body">
      <h1 className="sr-only">AI Workflow Agent — Botanical Observatory</h1>

      {/* Sidebar (fixed left) */}
      <Sidebar />

      {/* Main content area (offset by sidebar width) */}
      <div className="flex-1 ml-64 flex flex-col h-screen">
        {/* Top navigation bar */}
        <header className="flex justify-between items-center px-6 w-full sticky top-0 z-50 h-[56px] bg-background font-label font-medium text-sm tracking-tight border-b border-outline-variant/10">
          <div className="flex items-center gap-8">
            <span className="text-lg font-black text-primary font-headline uppercase tracking-tighter">
              Botanical Observatory
            </span>
            <nav className="hidden md:flex gap-6 items-center">
              {Object.entries(ROUTE_LABELS).map(([path, label]) => (
                <span
                  key={path}
                  className={`text-sm tracking-tight transition-colors ${
                    currentLabel === label
                      ? "text-primary border-b-2 border-primary pb-1"
                      : "text-accent-green/60"
                  }`}
                >
                  {label}
                </span>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            {/* Search */}
            <div className="relative group hidden lg:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary/40" />
              <input
                type="text"
                placeholder="Search signals..."
                className="bg-surface-container-high border-none rounded-full py-1.5 pl-9 pr-4 text-xs text-on-surface placeholder-primary/20 focus:ring-1 focus:ring-primary/30 w-48 transition-all focus:w-64"
              />
            </div>

            <div className="flex items-center gap-2 border-l border-primary/10 pl-4">
              {/* History drawer toggle */}
              <button
                type="button"
                onClick={() => setShowLogs((v) => !v)}
                className="p-2 text-accent-green/60 hover:text-primary transition-colors"
                title="View history"
              >
                <History className="w-5 h-5" />
              </button>

              {/* Notifications (placeholder) */}
              <button
                type="button"
                className="p-2 text-accent-green/60 hover:text-primary transition-colors"
              >
                <Bell className="w-5 h-5" />
              </button>
            </div>
          </div>
        </header>

        {/* Routed content */}
        <div className="flex-1 overflow-hidden">
          <Routes>
            <Route path="/" element={<DashboardHome />} />
            <Route path="/chat" element={<ChatView />} />
            <Route path="/analyze" element={<AnalyzeView />} />
            <Route path="/logs" element={<LogsView />} />
          </Routes>
        </div>
      </div>

      {/* History drawer overlay */}
      <LogDrawer isOpen={showLogs} onClose={() => setShowLogs(false)} />

      {/* Atmospheric decorator blobs */}
      <div className="fixed top-0 right-0 w-[500px] h-[500px] bg-primary/5 blur-[120px] rounded-full pointer-events-none -z-10 translate-x-1/3 -translate-y-1/3" />
      <div className="fixed bottom-0 left-64 w-[300px] h-[300px] bg-secondary/5 blur-[100px] rounded-full pointer-events-none -z-10 -translate-x-1/2 translate-y-1/2" />
    </div>
  );
}
