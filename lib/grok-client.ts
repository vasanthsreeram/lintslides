interface GrokMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface GrokCompletionRequest {
  model: string;
  messages: GrokMessage[];
  stream?: boolean;
  temperature?: number;
  max_tokens?: number;
}

export async function createGrokCompletion(
  messages: GrokMessage[],
  options: {
    stream?: boolean;
    temperature?: number;
    maxTokens?: number;
  } = {}
) {
  const apiKey = process.env.XAI_API_KEY;

  if (!apiKey) {
    throw new Error('XAI_API_KEY is not configured');
  }

  const response = await fetch('https://api.x.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: process.env.AI_MODEL || 'grok-4-fast-non-reasoning',
      messages,
      stream: options.stream ?? false,
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxTokens ?? 4000,
    } satisfies GrokCompletionRequest),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Grok API error: ${response.status} ${response.statusText} - ${errorText}`);
  }

  return response;
}
