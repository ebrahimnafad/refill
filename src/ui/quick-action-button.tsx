import React from "react";
import { motion } from "framer-motion";

export function QuickActionButton({ icon: Icon, label, onClick }: { icon: React.ComponentType<{ size?: number; color?: string }>; label: string; onClick: () => void }) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-panel-border bg-ink py-[10px] text-xs font-semibold text-text-primary"
    >
      <Icon size={14} /> {label}
    </motion.button>
  );
}
