"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface PremiumButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
}

export const PremiumButton: React.FC<PremiumButtonProps> = ({
  children,
  className,
  variant = "primary",
  size = "md",
  isLoading,
  ...props
}) => {
  const variants = {
    primary: "bg-gradient-to-r from-gold-600 to-gold-400 text-white shadow-lg shadow-gold-600/20",
    secondary: "glass-emerald text-emerald-100 border-white/5",
    outline: "border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/5",
    danger: "bg-gradient-to-r from-rose-600 to-rose-400 text-white shadow-lg shadow-rose-600/20",
  };

  const sizes = {
    sm: "px-4 py-2 text-xs",
    md: "px-6 py-3 text-sm",
    lg: "px-8 py-4 text-base",
  };

  return (
    <motion.button
      whileHover={{ scale: props.disabled || isLoading ? 1 : 1.02 }}
      whileTap={{ scale: props.disabled || isLoading ? 1 : 0.98 }}
      className={cn(
        "rounded-xl font-bold font-outfit transition-all duration-300 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {isLoading ? (
        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
      ) : null}
      {children}
    </motion.button>
  );
};
