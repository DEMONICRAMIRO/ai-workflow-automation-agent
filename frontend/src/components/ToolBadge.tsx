/**
 * ToolBadge — pill badge for tool names.
 *
 * Botanical Observatory theme: uses semantic green palette
 * with ghost border styling per the design system spec.
 */

interface ToolBadgeProps {
  toolName: string;
}

const TOOL_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  csv_analyzer: {
    bg: "bg-primary/10",
    text: "text-primary",
    border: "border-primary/20",
  },
  meeting_scheduler: {
    bg: "bg-secondary/10",
    text: "text-secondary",
    border: "border-secondary/20",
  },
  report_summarizer: {
    bg: "bg-tertiary/10",
    text: "text-tertiary",
    border: "border-tertiary/20",
  },
};

const DEFAULT_COLOR = {
  bg: "bg-surface-container-highest",
  text: "text-on-surface-variant",
  border: "border-outline-variant/20",
};

export function ToolBadge({ toolName }: ToolBadgeProps) {
  const colors = TOOL_COLORS[toolName] ?? DEFAULT_COLOR;
  const displayName = toolName.replace(/_/g, " ");

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-label font-bold uppercase tracking-widest border ${colors.bg} ${colors.text} ${colors.border}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
      {displayName}
    </span>
  );
}
