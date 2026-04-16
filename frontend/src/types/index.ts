/**
 * Shared TypeScript interfaces for the AI Workflow Agent frontend.
 *
 * All types used across multiple components are defined here.
 * Never use `any` — always define proper interfaces.
 */

/** A single step in the agent's ReAct execution trace. */
export interface TraceStep {
  step_number: number;
  tool_used: string;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  status: "success" | "failed";
  error_message: string | null;
  duration_ms: number;
}

/** The full response returned by POST /agent. */
export interface AgentResponse {
  session_id: string;
  answer: string;
  trace: TraceStep[];
}

/** A single conversation entry in the result feed. */
export interface ConversationEntry {
  id: string;
  command: string;
  response: AgentResponse;
  timestamp: Date;
  fileName?: string;
}

/** A single entry in the action log history. */
export interface LogEntry {
  id: string;
  session_id: string;
  step_number: number;
  intent: string;
  tool_used: string;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  status: "success" | "failed";
  error_message: string | null;
  duration_ms: number;
  created_at: string;
}

/** Paginated response from GET /logs. */
export interface PaginatedLogs {
  total: number;
  page: number;
  page_size: number;
  items: LogEntry[];
}

/** Metadata for a registered tool (from GET /tools). */
export interface ToolInfo {
  name: string;
  description: string;
  input_schema: Record<string, unknown>;
}

/** Response from POST /upload. */
export interface UploadResponse {
  status: string;
  filename: string;
  file_url: string;
}

/** Dashboard statistics computed from logs. */
export interface DashboardStats {
  totalRuns: number;
  successRate: number;
  avgDuration: number;
  toolsUsed: number;
}
