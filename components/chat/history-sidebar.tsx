"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { PanelRightClose, PanelRightOpen, SquarePen, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ChatThread {
  id: string;
  title: string;
  preview: string;
  timestamp: Date;
}

interface HistorySidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  currentThreadId?: string;
  onThreadSelect: (threadId: string) => void;
  onNewThread: () => void;
}

export function HistorySidebar({
  isOpen,
  onToggle,
  currentThreadId,
  onThreadSelect,
  onNewThread,
}: HistorySidebarProps) {
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [hoveredThread, setHoveredThread] = useState<string | null>(null);

  // Load threads from localStorage
  useEffect(() => {
    const savedThreads = localStorage.getItem("lintslides_threads");
    if (savedThreads) {
      setThreads(JSON.parse(savedThreads));
    }
  }, []);

  const handleDeleteThread = (threadId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setThreads((prev) => {
      const updated = prev.filter((t) => t.id !== threadId);
      localStorage.setItem("lintslides_threads", JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <div className="relative h-full">
      <AnimatePresence mode="wait">
        {isOpen && (
          <motion.div
            initial={{ x: -300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -300, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="absolute left-0 top-0 z-20 h-full w-[280px] glass-strong border-r shadow-lg"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-gray-200/50 p-4">
              <h2 className="text-sm font-semibold text-gray-900">Chat History</h2>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onNewThread}
                  className="h-8 w-8 hover:bg-gray-100/80"
                  title="New chat"
                >
                  <SquarePen className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onToggle}
                  className="h-8 w-8 hover:bg-gray-100/80"
                >
                  {isOpen ? (
                    <PanelRightClose className="h-4 w-4" />
                  ) : (
                    <PanelRightOpen className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>

            {/* Thread List */}
            <ScrollArea className="h-[calc(100%-65px)] scrollbar-thin">
              <div className="space-y-1 p-2">
                {threads.length === 0 ? (
                  <div className="py-8 text-center text-sm text-gray-500">
                    No chat history yet
                  </div>
                ) : (
                  threads.map((thread) => (
                    <motion.div
                      key={thread.id}
                      whileHover={{ x: 4 }}
                      transition={{ type: "spring", stiffness: 400, damping: 25 }}
                      onMouseEnter={() => setHoveredThread(thread.id)}
                      onMouseLeave={() => setHoveredThread(null)}
                    >
                      <button
                        onClick={() => onThreadSelect(thread.id)}
                        className={`group relative w-full rounded-lg p-3 text-left transition-all ${
                          currentThreadId === thread.id
                            ? "bg-primary/10 border border-primary/20"
                            : "hover:bg-gray-100/80 border border-transparent"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <h3
                              className={`truncate text-sm font-medium ${
                                currentThreadId === thread.id
                                  ? "text-primary"
                                  : "text-gray-900"
                              }`}
                            >
                              {thread.title}
                            </h3>
                            <p className="mt-1 truncate text-xs text-gray-500">
                              {thread.preview}
                            </p>
                          </div>
                          {hoveredThread === thread.id && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(e) => handleDeleteThread(thread.id, e)}
                              className="h-6 w-6 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-100 hover:text-red-600"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                      </button>
                    </motion.div>
                  ))
                )}
              </div>
            </ScrollArea>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toggle button when closed */}
      {!isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute left-4 top-4 z-10"
        >
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggle}
            className="glass h-10 w-10 shadow-md hover:bg-white/90"
          >
            <PanelRightOpen className="h-5 w-5" />
          </Button>
        </motion.div>
      )}
    </div>
  );
}
