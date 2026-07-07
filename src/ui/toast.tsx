import React, { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { C } from "../theme/tokens";
import { CheckCircle2, AlertTriangle, Bell } from "lucide-react";

interface Toast {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

const ToastContext = React.createContext<{ showToast: (msg: string, type?: "success" | "error" | "info") => void }>({ showToast: () => {} });

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  return React.useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const showToast = useCallback((message: string, type: "success" | "error" | "info" = "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000);
  }, []);

  const colors = { success: C.go, error: C.urgent, info: C.hold };
  const icons = { success: CheckCircle2, error: AlertTriangle, info: Bell };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 top-4 z-[100] flex flex-col gap-2">
        <AnimatePresence>
          {toasts.map((t) => {
            const Icon = icons[t.type];
            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                style={{ borderLeftColor: colors[t.type] }}
                className="pointer-events-auto flex items-center gap-[10px] rounded-[10px] border border-l-4 border-panel-border bg-panel px-[14px] py-[10px] shadow-[0_10px_30px_rgba(0,0,0,0.4)]"
              >
                <Icon size={16} color={colors[t.type]} />
                <span className="text-[13px] font-semibold">{t.message}</span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
