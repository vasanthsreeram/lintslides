"use client";

import { Message as MessageType } from '@/types/message';
import { User, Sparkles, CheckCircle2, Loader2, Brain, Zap, Presentation, Wand2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { useChat } from '@/providers/ChatProvider';
import { useSlides } from '@/providers/SlideProvider';
import { useSlideGeneration } from '@/hooks/use-slide-generation';

interface MessageProps {
  message: MessageType;
}

function StreamingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="mt-4 glass-strong rounded-xl p-4 border border-purple-200/50 bg-gradient-to-r from-purple-50/50 to-pink-50/50"
    >
      <div className="flex items-center gap-3">
        <div className="relative">
          <motion.div
            animate={{
              rotate: 360,
              scale: [1, 1.1, 1],
            }}
            transition={{
              rotate: { duration: 2, repeat: Infinity, ease: "linear" },
              scale: { duration: 1, repeat: Infinity, ease: "easeInOut" },
            }}
            className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center shadow-lg"
          >
            <Brain className="h-5 w-5 text-white" />
          </motion.div>
          <motion.div
            animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="absolute inset-0 rounded-full bg-purple-400/30"
          />
        </div>

        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <Zap className="h-4 w-4 text-purple-600" />
            <span className="text-sm font-medium text-purple-900">Generating your presentation...</span>
          </div>
          <div className="text-xs text-gray-600">
            Creating slides with AI-powered content
          </div>
        </div>
      </div>

      {/* Progress dots */}
      <div className="mt-3 flex items-center justify-center gap-1.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <motion.div
            key={i}
            animate={{
              scale: [1, 1.5, 1],
              backgroundColor: ['#d8b4fe', '#a855f7', '#d8b4fe'],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              delay: i * 0.2,
            }}
            className="w-1.5 h-1.5 rounded-full bg-purple-300"
          />
        ))}
      </div>
    </motion.div>
  );
}

function TypingCursor() {
  return (
    <motion.span
      animate={{ opacity: [1, 0, 1] }}
      transition={{ duration: 0.8, repeat: Infinity }}
      className="inline-block w-0.5 h-4 bg-purple-500 ml-0.5"
    />
  );
}

export function Message({ message }: MessageProps) {
  const isUser = message.role === 'user';
  const hasContent = message.content && message.content.length > 0;
  const isStreaming = message.isStreaming;

  // Check if we're in the initial "thinking" state (no content yet but streaming)
  const isThinking = isStreaming && !hasContent;

  const { addMessage, updateMessage, isGenerating, setIsGenerating } = useChat();
  const { addSlides, setPlanTitles, setLastTopic } = useSlides();
  const { generate } = useSlideGeneration();

  // Detect absolute file paths and file:// URLs referencing common asset types
  const detectedPaths = useMemo(() => {
    if (!hasContent) return [] as string[];
    const regex = /(?:file:\/\/)?(\/[\w@.\-\s\/]+\.(?:png|jpe?g|gif|webp|pdf))/gi;
    const matches = new Set<string>();
    let m: RegExpExecArray | null;
    while ((m = regex.exec(message.content)) !== null) {
      const p = (m[1] || m[0] || '').trim();
      if (p) matches.add(p);
    }
    return Array.from(matches);
  }, [message.content, hasContent]);

  const deriveTopicFromPath = (p: string) => {
    try {
      const last = p.split('/').filter(Boolean).pop() || p;
      const noExt = last.replace(/\.[^.]+$/, '');
      let topic = noExt.replace(/[_-]+/g, ' ');
      topic = topic.replace(/^(screenshot|screen shot)/i, '').trim();
      topic = topic.replace(/\bat\b\s*\d{1,2}[.:]\d{2}(?:[.:]\d{2})?\s*(AM|PM)?/i, '').trim();
      topic = topic.replace(/\d{4}-\d{2}-\d{2}/, '').trim();
      return topic || 'image';
    } catch {
      return 'image';
    }
  };

  const handleGenerateFromPath = async (p: string) => {
    if (isGenerating) return;
    const topic = deriveTopicFromPath(p);

    addMessage({ role: 'user', content: `Generate slides for: ${topic}` });
    const assistantMessageId = addMessage({ role: 'assistant', content: '', isStreaming: true });
    updateMessage(assistantMessageId, { appendContent: 'Action: generate slides', isStreaming: true });
    setIsGenerating(true);

    try {
      const generatedSlides: any[] = [];
      await generate(
        topic,
        async (plan) => {
          const slidesArr: any[] = Array.isArray(plan?.slides) ? plan.slides : [];
          const titlesArr: string[] = slidesArr.map((s: any) => s.title);
          setPlanTitles(titlesArr);
          setLastTopic(topic);
          updateMessage(assistantMessageId, { appendContent: `Plan (${slidesArr.length || 0} slides):`, isStreaming: true });
          for (let i = 0; i < slidesArr.length; i++) {
            const s = slidesArr[i] || {};
            const title = s.title || `Slide ${i + 1}`;
            const notes = (s.notes || '').toString().trim();
            const objective = (s.objective || '').toString().trim();
            const parts = [
              `${i + 1}. ${title}`,
              objective ? `Objective: ${objective}` : '',
              notes ? `Speaker notes: ${notes}` : 'Speaker notes: (none)',
            ].filter(Boolean);
            updateMessage(assistantMessageId, { appendContent: parts.join('\n'), isStreaming: true });
            // eslint-disable-next-line no-await-in-loop
            await new Promise((r) => setTimeout(r, 10));
          }
          updateMessage(assistantMessageId, { appendContent: `\nStarting generation…`, isStreaming: true });
        },
        (slide, slideNumber, totalSlides) => {
          generatedSlides.push(slide);
          addSlides([slide]);
          updateMessage(assistantMessageId, { appendContent: `Created slide ${slideNumber}/${totalSlides}${slide?.title ? ` — ${slide.title}` : ''}.`, appendSlides: [slide], isStreaming: true });
        },
        () => {
          updateMessage(assistantMessageId, { appendContent: `Generated ${generatedSlides.length} slides successfully!`, isStreaming: false, slides: generatedSlides });
        },
        (status) => {
          updateMessage(assistantMessageId, { appendContent: status, isStreaming: true });
        }
      );
    } catch (err) {
      updateMessage(assistantMessageId, { error: err instanceof Error ? err.message : 'Unknown error', isStreaming: false });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[85%] ${isUser ? 'order-2' : 'order-1'}`}>
        <div className={`flex items-center gap-2 mb-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
          <motion.div
            animate={!isUser && isStreaming ? {
              scale: [1, 1.1, 1],
            } : {}}
            transition={{
              duration: 1,
              repeat: isStreaming ? Infinity : 0,
            }}
            className={`w-8 h-8 rounded-full flex items-center justify-center shadow-md ${
              isUser
                ? 'glass-strong bg-gradient-to-br from-primary/20 to-primary/30'
                : 'glass-strong bg-gradient-to-br from-purple-100 to-purple-200'
            }`}
          >
            {isUser ? (
              <User className="h-4 w-4 text-primary" />
            ) : (
              <Sparkles className="h-4 w-4 text-purple-600" />
            )}
          </motion.div>
          <span className="text-sm font-medium text-gray-700">
            {isUser ? 'You' : 'AI Assistant'}
          </span>
          {!isUser && isStreaming && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-strong px-2 py-0.5 rounded-full text-xs text-purple-600 border border-purple-200/50 flex items-center gap-1"
            >
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Generating</span>
            </motion.div>
          )}
        </div>

        {/* Show thinking state when no content yet */}
        <AnimatePresence mode="wait">
          {isThinking ? (
            <StreamingIndicator />
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className={`rounded-2xl px-5 py-3 shadow-sm ${
                isUser
                  ? 'glass-strong bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20'
                  : 'glass bg-white/80 border border-gray-200/50'
              }`}
            >
              {hasContent && (
                <div className={`whitespace-pre-wrap break-words leading-relaxed ${
                  isUser ? 'text-gray-900' : 'text-gray-800'
                }`}>
                  {message.content}
                  {!isUser && isStreaming && <TypingCursor />}
                </div>
              )}

              {/* Detected file paths → quick action buttons */}
              {detectedPaths.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {detectedPaths.map((p) => {
                    const topic = deriveTopicFromPath(p);
                    return (
                      <Button
                        key={p}
                        variant="outline"
                        size="sm"
                        className="glass-strong border-gray-200/60"
                        onClick={() => handleGenerateFromPath(p)}
                        disabled={isGenerating}
                        title={`Generate slides for: ${topic}`}
                      >
                        <Wand2 className="h-4 w-4 mr-2" />
                        {topic}
                      </Button>
                    );
                  })}
                </div>
              )}

              {message.error && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-3 text-sm text-red-600 glass-strong bg-red-50/50 px-3 py-2 rounded-lg border border-red-200/50"
                >
                  <span className="font-medium">Error:</span> {message.error}
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {message.slides && message.slides.length > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: 0.3, type: "spring", stiffness: 300 }}
            className="mt-3 glass-strong rounded-xl p-3 border border-green-200/50 bg-gradient-to-r from-green-50/50 to-emerald-50/50"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center shadow-md">
                <Presentation className="h-5 w-5 text-white" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span className="text-sm font-medium text-green-900">
                    Slides Generated Successfully!
                  </span>
                </div>
                <p className="text-xs text-gray-600 mt-0.5">
                  {message.slides.length} {message.slides.length === 1 ? 'slide' : 'slides'} ready to view
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
