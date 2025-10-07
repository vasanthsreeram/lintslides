"use client";

import { useState, useEffect } from "react";
import { Thread } from "@/components/chat/thread";
import { RevealPreview } from "@/components/slides/reveal-preview";
import { HistorySidebar } from "@/components/chat/history-sidebar";
import { motion, AnimatePresence } from "framer-motion";
import { useSlides } from "@/providers/SlideProvider";

export default function Home() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentThreadId, setCurrentThreadId] = useState<string>();
  const [previewOpen, setPreviewOpen] = useState(false);
  const { slides } = useSlides();

  // Auto-open preview when slides are generated
  useEffect(() => {
    if (slides.length > 0 && !previewOpen) {
      setPreviewOpen(true);
    }
  }, [slides.length]);

  const handleNewThread = () => {
    setCurrentThreadId(undefined);
    // Additional logic to clear current chat state
  };

  const handleThreadSelect = (threadId: string) => {
    setCurrentThreadId(threadId);
    // Additional logic to load thread data
  };

  return (
    <main className="h-screen w-screen overflow-hidden relative">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-white via-gray-50 to-gray-100" />

      <div className="relative h-full flex">
        {/* History Sidebar */}
        <HistorySidebar
          isOpen={sidebarOpen}
          onToggle={() => setSidebarOpen(!sidebarOpen)}
          currentThreadId={currentThreadId}
          onThreadSelect={handleThreadSelect}
          onNewThread={handleNewThread}
        />

        {/* Main Content Area */}
        <motion.div
          className="flex-1 flex h-full"
          animate={{
            marginLeft: sidebarOpen ? 280 : 0,
          }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        >
          {/* Chat Interface */}
          <div
            className={`h-full transition-all duration-300 ${
              previewOpen ? "w-1/2" : "w-full"
            } border-r border-gray-200/50`}
          >
            <Thread
              onTogglePreview={() => setPreviewOpen(!previewOpen)}
              previewOpen={previewOpen}
            />
          </div>

          {/* Preview Panel */}
          <AnimatePresence mode="wait">
            {previewOpen && (
              <motion.div
                initial={{ x: "100%", opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: "100%", opacity: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className="w-1/2 h-full glass-strong shadow-2xl"
              >
                <RevealPreview onClose={() => setPreviewOpen(false)} />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </main>
  );
}
