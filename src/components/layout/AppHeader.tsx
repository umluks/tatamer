import React from "react";

interface AppHeaderProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}

export function AppHeader({
  icon,
  title,
  description,
  badge,
  actions,
  children,
}: AppHeaderProps) {
  return (
    <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-[#414141]">
      <div className="flex items-start sm:items-center space-x-3.5 min-w-0">
        {icon && (
          <div className="w-12 h-12 rounded-2xl bg-[#292929] border border-[#414141] flex items-center justify-center text-[#FFC107] shrink-0 shadow-sm">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <div className="flex items-center space-x-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {title}
            </h1>
            {badge && <div>{badge}</div>}
          </div>
          {description && (
            <p className="text-xs sm:text-sm text-[#A5A5A5] mt-0.5 leading-relaxed">
              {description}
            </p>
          )}
        </div>
      </div>

      {(actions || children) && (
        <div className="flex items-center space-x-2.5 shrink-0 flex-wrap">
          {actions}
          {children}
        </div>
      )}
    </div>
  );
}
