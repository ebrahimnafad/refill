import { motion } from "framer-motion";
import { C } from "../theme/tokens";

export function EmptyState({ icon: Icon, title, subtitle, action }: { icon: React.ComponentType<{ size?: number; color?: string }>; title: string; subtitle: string; action?: { label: string; onClick: () => void } }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-8 text-center"
    >
      <div className="flex size-16 items-center justify-center rounded-[16px] border border-panel-border bg-panel">
        <Icon color={C.go} size={30} />
      </div>
      <p className="m-0 text-base font-bold">{title}</p>
      <p className="m-0 text-[13px] leading-normal text-text-muted">{subtitle}</p>
      {action && (
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={action.onClick}
          className="mt-2 cursor-pointer rounded-lg border-none bg-go px-5 py-[10px] text-[13px] font-bold text-[#0F1A18]"
        >
          {action.label}
        </motion.button>
      )}
    </motion.div>
  );
}
