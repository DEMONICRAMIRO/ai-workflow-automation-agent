/**
 * StatusIndicator — green/red pulsing dot for success/failed status.
 *
 * Botanical Observatory theme: uses the primary green palette for success
 * and the error palette for failures, with a soft glow effect.
 */

interface StatusIndicatorProps {
  status: "success" | "failed";
  size?: "sm" | "md";
}

export function StatusIndicator({ status, size = "sm" }: StatusIndicatorProps) {
  const dimensions = size === "sm" ? "w-2 h-2" : "w-3 h-3";
  const isSuccess = status === "success";

  return (
    <span className="relative inline-flex items-center justify-center">
      {/* Animated pulse ring */}
      <span
        className={`absolute inline-flex rounded-full opacity-40 animate-ping ${dimensions} ${
          isSuccess ? "bg-primary" : "bg-error"
        }`}
        style={{ animationDuration: "2s" }}
      />
      {/* Solid dot */}
      <span
        className={`relative inline-flex rounded-full ${dimensions} ${
          isSuccess
            ? "bg-primary shadow-[0_0_8px_rgba(169,210,182,0.6)]"
            : "bg-error shadow-[0_0_8px_rgba(255,180,171,0.6)]"
        }`}
      />
    </span>
  );
}
