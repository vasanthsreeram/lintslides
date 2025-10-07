"use client";

import { useState, FormEvent, KeyboardEvent, useRef } from 'react';
import { useChat } from '@/providers/ChatProvider';
import { useSlides } from '@/providers/SlideProvider';
import { useSlideGeneration } from '@/hooks/use-slide-generation';
import { useSlideEditing } from '@/hooks/use-slide-editing';
import { parseSlides } from '@/lib/slide-parser';
import { Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function InputForm() {
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<{ name: string; url: string; type: string; size?: number }[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { addMessage, updateMessage, isGenerating, setIsGenerating } = useChat();
  const { slides, addSlides, setEditingSlideId, selectedSlideId, setPlanTitles, setLastTopic, planTitles, lastTopic } = useSlides();
  const { generate } = useSlideGeneration();
  const { editSlide } = useSlideEditing();

  // No local guessing: delegate selection to the agent API

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!input.trim() || isGenerating) return;

    const userMessage = input.trim();
    setInput('');

    // Add user message
    addMessage({
      role: 'user',
      content: userMessage,
    });

    const assistantMessageId = addMessage({
      role: 'assistant',
      content: '',
      isStreaming: true,
    });

    // Show initial decision step
    updateMessage(assistantMessageId, {
      appendContent: 'Deciding best action…',
      isStreaming: true,
    });

    setIsGenerating(true);

    try {
      const agentResp = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: userMessage,
          slides,
          selectedSlideIndex: selectedSlideId ? slides.findIndex(s => s.id === selectedSlideId) : undefined,
          context: {
            topic: lastTopic || userMessage,
            planTitles,
          },
        }),
      });

      if (!agentResp.ok) throw new Error('Agent failed');
      const agent = await agentResp.json();

      if (agent.action === 'clarify') {
        updateMessage(assistantMessageId, {
          content: agent.clarification || 'Which slide should I edit?',
          isStreaming: false,
        });
        setIsGenerating(false);
        return;
      }

      if (agent.action === 'generate') {
        updateMessage(assistantMessageId, {
          appendContent: 'Action: generate slides',
          isStreaming: true,
        });
        const generatedSlides: any[] = [];
        await generate(
          userMessage,
          async (plan) => {
            const slidesArr: any[] = Array.isArray(plan?.slides) ? plan.slides : [];
            const titlesArr: string[] = slidesArr.map((s: any) => s.title);
            setPlanTitles(titlesArr);
            setLastTopic(userMessage);

            // Stream the full plan with speaker notes
            updateMessage(assistantMessageId, {
              appendContent: `Plan (${slidesArr.length || 0} slides):`,
              isStreaming: true,
            });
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
              updateMessage(assistantMessageId, {
                appendContent: parts.join('\n'),
                isStreaming: true,
              });
              // Small yield to feel streamed
              // eslint-disable-next-line no-await-in-loop
              await new Promise((r) => setTimeout(r, 10));
            }
            updateMessage(assistantMessageId, {
              appendContent: `\nStarting generation…`,
              isStreaming: true,
            });
          },
          (slide, slideNumber, totalSlides) => {
            generatedSlides.push(slide);
            addSlides([slide]);
            updateMessage(assistantMessageId, {
              appendContent: `Created slide ${slideNumber}/${totalSlides}${slide?.title ? ` — ${slide.title}` : ''}.`,
              appendSlides: [slide],
              isStreaming: true,
            });
          },
          () => {
            updateMessage(assistantMessageId, {
              appendContent: `Generated ${generatedSlides.length} slides successfully!`,
              isStreaming: false,
              slides: generatedSlides,
            });
          },
          (status) => {
            updateMessage(assistantMessageId, {
              appendContent: status,
              isStreaming: true,
            });
          }
          ,
          attachments
        );
        setIsGenerating(false);
        return;
      }

      if (agent.action === 'edited') {
        updateMessage(assistantMessageId, {
          appendContent: 'Action: edit slide',
          isStreaming: true,
        });
        const targetIndex = agent.targetSlideIndex;
        if (typeof targetIndex === 'number' && slides[targetIndex]) {
          const slide = slides[targetIndex];
          setEditingSlideId(slide.id);
          updateMessage(assistantMessageId, {
            appendContent: `Editing slide ${targetIndex + 1}${slide.title ? ` — ${slide.title}` : ''}…`,
            isStreaming: true,
          });
          await editSlide(slide.id, slide, userMessage);
          updateMessage(assistantMessageId, {
            appendContent: `Updated slide ${targetIndex + 1} successfully.`,
            isStreaming: false,
          });
          setEditingSlideId(null);
        } else {
          updateMessage(assistantMessageId, {
            content: 'Please specify which slide to edit (e.g., "edit slide 2").',
            isStreaming: false,
          });
        }
        setIsGenerating(false);
        return;
      }

      updateMessage(assistantMessageId, {
        content: 'I could not determine the right action. Please try again.',
        isStreaming: false,
      });
      setIsGenerating(false);
    } catch (error) {
      updateMessage(assistantMessageId, {
        error: error instanceof Error ? error.message : 'Unknown error',
        isStreaming: false,
      });
      setIsGenerating(false);
    }
  };

  const handlePickFiles = () => {
    fileInputRef.current?.click();
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      const form = new FormData();
      Array.from(files).forEach((f) => form.append('files', f));
      const resp = await fetch('/api/upload', { method: 'POST', body: form });
      if (!resp.ok) throw new Error('Upload failed');
      const json = await resp.json();
      if (Array.isArray(json?.files)) {
        setAttachments((prev) => [...prev, ...json.files]);
      }
      // reset input so same file can be selected again if needed
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      console.error('Upload error:', err);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as any);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2 text-xs">
          {attachments.map((f, idx) => (
            <span key={`${f.url}-${idx}`} className="px-2 py-1 rounded-md bg-gray-100 text-gray-700 border border-gray-200">
              {f.name}
            </span>
          ))}
        </div>
      )}
      <div className="flex gap-3 items-end">
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          multiple
          onChange={handleFilesSelected}
        />
        <Button
          type="button"
          onClick={handlePickFiles}
          disabled={isGenerating}
          className="h-12 px-4 glass-strong bg-white border border-gray-200 text-gray-700 rounded-xl shadow-sm hover:shadow transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Attach
        </Button>
        <div className="flex-1 relative">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isGenerating}
          placeholder="Describe the presentation you want to create..."
          rows={1}
          className="w-full px-4 py-3 pr-12 glass-strong text-gray-900 placeholder-gray-500 rounded-xl border border-gray-200/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 disabled:opacity-50 resize-none transition-all"
          style={{
            minHeight: '48px',
            maxHeight: '120px',
          }}
        />
        <div className="absolute right-2 bottom-2 text-xs text-gray-400">
          {isGenerating ? '' : 'Press Enter to send'}
        </div>
        </div>
        <Button
          type="submit"
          disabled={isGenerating || !input.trim()}
          className="h-12 px-6 glass-strong bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-white font-medium rounded-xl shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Generating
            </>
          ) : (
            <>
              <Send className="h-4 w-4 mr-2" />
              Send
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
