/**
 * Sidebar — glassmorphic vertical navigation bar.
 *
 * Botanical Observatory design: translucent dark surface with
 * backdrop-blur, pill-shaped nav links, and active state highlighting.
 * Uses react-router-dom NavLink for route-aware styling.
 */

import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  MessageSquare,
  BarChart3,
  History,
  Settings,
  Plus,
  Leaf,
} from "lucide-react";

const NAV_ITEMS = [
  { to: "/", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/chat", icon: MessageSquare, label: "Chat" },
  { to: "/analyze", icon: BarChart3, label: "Analyze" },
  { to: "/logs", icon: History, label: "Logs" },
] as const;

export function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 h-full z-40 w-64 border-r border-primary/15 bg-background/75 backdrop-blur-lg shadow-[40px_0_40px_rgba(0,23,24,0.06)] flex flex-col">
      {/* Brand */}
      <div className="p-6">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-8 h-8 rounded-lg bg-primary-container flex items-center justify-center">
            <Leaf className="w-4 h-4 text-on-primary-container" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-primary tracking-tighter leading-none font-headline">
              Botanical AI
            </h1>
            <p className="font-label uppercase tracking-wider text-[10px] font-bold text-accent-green mt-0.5">
              Observatory Mode
            </p>
          </div>
        </div>
      </div>

      {/* New Workflow CTA */}
      <button
        type="button"
        className="mx-4 mt-2 mb-6 flex items-center justify-center gap-2 bg-primary text-on-primary rounded-full py-3 px-6 font-headline font-bold text-xs uppercase tracking-widest hover:shadow-[0_0_20px_rgba(169,210,182,0.3)] active:scale-95 transition-all"
      >
        <Plus className="w-4 h-4" />
        New Workflow
      </button>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-2">
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 mx-2 rounded-full transition-all duration-300 group ${
                isActive
                  ? "bg-primary text-on-primary font-bold"
                  : "text-accent-green hover:bg-surface-container-high"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`w-5 h-5 ${
                    isActive
                      ? ""
                      : "group-hover:text-primary"
                  }`}
                />
                <span className="font-label uppercase tracking-wider text-[10px] font-bold">
                  {label}
                </span>
              </>
            )}
          </NavLink>
        ))}

        {/* Settings (no route — placeholder) */}
        <button
          type="button"
          className="flex items-center gap-3 text-accent-green px-4 py-3 mx-2 hover:bg-surface-container-high transition-all duration-300 rounded-full group w-full"
        >
          <Settings className="w-5 h-5 group-hover:text-primary" />
          <span className="font-label uppercase tracking-wider text-[10px] font-bold">
            Settings
          </span>
        </button>
      </nav>

      {/* User profile stub */}
      <div className="p-6 mt-auto">
        <div className="flex items-center gap-3 px-2">
          <div className="w-8 h-8 rounded-full bg-secondary-container flex items-center justify-center border border-primary/20">
            <span className="text-xs font-bold text-on-secondary-container">
              AR
            </span>
          </div>
          <div className="flex flex-col overflow-hidden">
            <span className="text-xs font-bold text-on-background truncate">
              Lead Researcher
            </span>
            <span className="text-[10px] text-accent-green/60 truncate">
              Active session
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
