import React from "react";

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  trend?: {
    value: string;
    isPositive?: boolean;
    label?: string;
  };
  progress?: {
    current: number;
    total: number;
    label?: string;
  };
  highlight?: boolean;
  className?: string;
  onClick?: () => void;
}

export function MetricCard({
  title,
  value,
  subtitle,
  icon,
  trend,
  progress,
  highlight = false,
  className = "",
  onClick,
}: MetricCardProps) {
  const isClickable = Boolean(onClick);

  return (
    <div
      onClick={onClick}
      className={`p-5 rounded-2xl bg-[#25272D] border transition-all ${
        highlight 
          ? "border-[#D9232E]/50 shadow-lg shadow-[#D9232E]/5" 
          : "border-[#3C4049] hover:border-[#525763]"
      } ${
        isClickable ? "cursor-pointer hover:scale-[1.01]" : ""
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-[#C4C6CC] truncate">
            {title}
          </p>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {value}
            </span>
            {trend && (
              <span
                className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${
                  trend.isPositive !== false
                    ? "bg-[#22C55E]/15 text-[#22C55E]"
                    : "bg-[#EF4444]/15 text-[#EF4444]"
                }`}
              >
                {trend.value}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="mt-1 text-xs text-[#C4C6CC] truncate">
              {subtitle}
            </p>
          )}
        </div>

        {icon && (
          <div className="w-10 h-10 rounded-xl bg-[#1F2126] border border-[#3C4049] flex items-center justify-center text-[#FF4D58] shrink-0">
            {icon}
          </div>
        )}
      </div>

      {progress && (
        <div className="mt-4 pt-3 border-t border-[#3C4049]/60">
          <div className="flex items-center justify-between text-[11px] font-mono text-[#C4C6CC] mb-1">
            <span>{progress.label || "Progresso"}</span>
            <span className="font-bold text-white">
              {progress.current} / {progress.total}
            </span>
          </div>
          <div className="w-full h-1.5 bg-[#1F2126] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#D9232E] rounded-full transition-all duration-500"
              style={{
                width: `${Math.min(100, Math.max(0, (progress.current / (progress.total || 1)) * 100))}%`,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
