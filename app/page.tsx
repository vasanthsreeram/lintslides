"use client";

import { Thread } from "@/components/chat/thread";
import { RevealPreview } from "@/components/slides/reveal-preview";

export default function Home() {
  return (
    <main className="h-screen w-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
      <div className="h-full grid grid-cols-1 lg:grid-cols-2 gap-0">
        {/* Chat Interface */}
        <div className="h-full border-r border-gray-200 dark:border-gray-800">
          <Thread />
        </div>

        {/* Preview Panel */}
        <div className="h-full hidden lg:block">
          <RevealPreview />
        </div>
      </div>
    </main>
  );
}
