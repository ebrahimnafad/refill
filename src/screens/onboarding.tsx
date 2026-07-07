import { useState } from "react";
import { motion } from "framer-motion";
import { Home, ScanLine, ListChecks, Zap } from "lucide-react";
import { C } from "../theme/tokens";

export function Onboarding({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(0);
  const steps = [
    { icon: Home, title: "Welcome to RX Tracker", desc: "A thermal-label inspired prescription refill queue for pharmacy branch 558." },
    { icon: ScanLine, title: "Scan Barcodes", desc: "Use the Scan tab to process prescriptions. Show barcodes to your scanner, then swipe to mark actions." },
    { icon: ListChecks, title: "Track Due Refills", desc: "The Due tab shows refills that need attention. Send WhatsApp reminders or mark them dispensed." },
    { icon: Zap, title: "Keyboard Shortcuts", desc: "Press 1-4 for tabs, Space to advance, arrow keys for actions, / to search, ? for help." },
  ];
  const s = steps[step];
  const Icon = s.icon;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] flex items-center justify-center bg-ink/95 p-6"
    >
      <motion.div
        key={step}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="w-full max-w-[340px] text-center"
      >
        <div className="mx-auto mb-5 flex size-[72px] items-center justify-center rounded-[20px] border border-panel-border bg-panel">
          <Icon size={32} color={C.go} />
        </div>
        <h2 className="m-0 mb-[10px] font-mono text-xl font-bold">{s.title}</h2>
        <p className="m-0 mb-7 text-sm leading-[1.6] text-text-muted">{s.desc}</p>

        {/* Dots */}
        <div className="mb-6 flex justify-center gap-1.5">
          {steps.map((_, i) => (
            <div key={i} className="size-2 rounded-full transition-colors duration-200" style={{ background: i === step ? C.go : C.panelBorder }} />
          ))}
        </div>

        {/* Buttons */}
        <div className="flex gap-[10px]">
          {step > 0 && (
            <motion.button whileTap={{ scale: 0.97 }} onClick={() => setStep((s) => s - 1)} className="flex-1 cursor-pointer rounded-[10px] border border-panel-border bg-panel py-3 font-bold text-text-primary">
              Back
            </motion.button>
          )}
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => step < steps.length - 1 ? setStep((s) => s + 1) : onComplete()}
            className="flex-1 cursor-pointer rounded-[10px] border-none bg-go py-3 font-bold text-[#0F1A18]"
          >
            {step < steps.length - 1 ? "Next" : "Get Started"}
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}
