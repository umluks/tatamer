"use client";

import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

interface PasswordInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  leftIcon?: React.ReactNode;
  wrapperClassName?: string;
}

/**
 * Campo de senha padronizado com botão acessível de visualização/ocultação.
 * Mantém type="password" por padrão e alterna via ícone de olho.
 */
export function PasswordInput({
  leftIcon,
  className = "",
  wrapperClassName = "",
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className={`relative w-full ${wrapperClassName}`}>
      {leftIcon && (
        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
          {leftIcon}
        </div>
      )}
      <input
        {...props}
        type={visible ? "text" : "password"}
        className={`${className} ${leftIcon ? "pl-10" : ""} pr-11`}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
        aria-pressed={visible}
        title={visible ? "Ocultar senha" : "Mostrar senha"}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#979BA6] hover:text-[#F4F4F1] focus:outline-none focus:ring-2 focus:ring-[#D9232E]/60 transition-colors cursor-pointer"
      >
        {visible ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
      </button>
    </div>
  );
}
