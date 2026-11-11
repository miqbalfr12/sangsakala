export interface TacticalOutlineProps {
  variant?: "btn" | "card" | "chamfer" | "chip";
  className?: string;
  zIndex?: string;
}

/**
 * Tactical Chamfer 45-Degree Border SVG Decorator
 * Mengacu pada RECODE_MASTER_PLAN.md §6.3
 */
export function TacticalOutline({
  variant = "btn",
  className = "text-white/15",
  zIndex = "z-20",
}: TacticalOutlineProps) {
  if (variant === "card") {
    // Top-Right 24px chamfer cut
    return (
      <div className={`absolute inset-0 pointer-events-none overflow-hidden ${zIndex} ${className}`}>
        <div className="absolute top-0 left-0 right-[23px] h-[1.5px] bg-current transition-colors duration-200" />
        <svg viewBox="0 0 24 24" className="w-6 h-6 absolute top-0 right-0 pointer-events-none">
          <line
            x1="0"
            y1="0"
            x2="24"
            y2="24"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="square"
            className="transition-colors duration-200"
          />
        </svg>
        <div className="absolute top-[23px] right-0 bottom-0 w-[1.5px] bg-current transition-colors duration-200" />
        <div className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-current transition-colors duration-200" />
        <div className="absolute top-0 left-0 bottom-0 w-[1.5px] bg-current transition-colors duration-200" />
      </div>
    );
  }

  if (variant === "chamfer") {
    // Top-Right 14px + Bottom-Left 14px chamfer cut
    return (
      <div className={`absolute inset-0 pointer-events-none overflow-hidden ${zIndex} ${className}`}>
        <div className="absolute top-0 left-0 right-[13px] h-[1.5px] bg-current transition-colors duration-200" />
        <svg viewBox="0 0 14 14" className="w-3.5 h-3.5 absolute top-0 right-0 pointer-events-none">
          <line
            x1="0"
            y1="0"
            x2="14"
            y2="14"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="square"
            className="transition-colors duration-200"
          />
        </svg>
        <div className="absolute top-[13px] right-0 bottom-0 w-[1.5px] bg-current transition-colors duration-200" />
        <div className="absolute bottom-0 left-[13px] right-0 h-[1.5px] bg-current transition-colors duration-200" />
        <svg viewBox="0 0 14 14" className="w-3.5 h-3.5 absolute bottom-0 left-0 pointer-events-none">
          <line
            x1="0"
            y1="14"
            x2="14"
            y2="0"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="square"
            className="transition-colors duration-200"
          />
        </svg>
        <div className="absolute top-0 left-0 bottom-[13px] w-[1.5px] bg-current transition-colors duration-200" />
      </div>
    );
  }

  if (variant === "chip") {
    // Bottom-Right 8px chamfer cut
    return (
      <div className={`absolute inset-0 pointer-events-none overflow-hidden ${zIndex} ${className}`}>
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-current transition-colors duration-200" />
        <div className="absolute top-0 left-0 bottom-0 w-[1px] bg-current transition-colors duration-200" />
        <div className="absolute top-0 right-0 bottom-[7px] w-[1px] bg-current transition-colors duration-200" />
        <div className="absolute bottom-0 left-0 right-[7px] h-[1px] bg-current transition-colors duration-200" />
        <svg viewBox="0 0 8 8" className="w-2 h-2 absolute bottom-0 right-0 pointer-events-none">
          <line
            x1="0"
            y1="8"
            x2="8"
            y2="0"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="square"
            className="transition-colors duration-200"
          />
        </svg>
      </div>
    );
  }

  // Variant "btn": Top-Right 10px chamfer cut
  return (
    <div className={`absolute inset-0 pointer-events-none overflow-hidden ${zIndex} ${className}`}>
      <div className="absolute top-0 left-0 right-[9px] h-[1.5px] bg-current transition-colors duration-200" />
      <svg viewBox="0 0 10 10" className="w-2.5 h-2.5 absolute top-0 right-0 pointer-events-none">
        <line
          x1="0"
          y1="0"
          x2="10"
          y2="10"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="square"
          className="transition-colors duration-200"
        />
      </svg>
      <div className="absolute top-[9px] right-0 bottom-0 w-[1.5px] bg-current transition-colors duration-200" />
      <div className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-current transition-colors duration-200" />
      <div className="absolute top-0 left-0 bottom-0 w-[1.5px] bg-current transition-colors duration-200" />
    </div>
  );
}
