import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { WifiOff } from "lucide-react";

export function NetworkStatus() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);
  if (online) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed inset-x-0 top-0 z-[150] flex items-center justify-center gap-1.5 bg-urgent py-1.5 text-center text-xs font-bold text-white"
    >
      <WifiOff size={14} /> You are offline · Changes will sync when connection is restored
    </motion.div>
  );
}
