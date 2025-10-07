import OpenAI from 'openai';
import { SLIDE_EDIT_SYSTEM_PROMPT } from '@/lib/prompts';
import { UpdateSlideSchema, UpdateSlideSchemaJSON } from '@/lib/schemas';

export async function POST(req: Request) {
  try {
    const { slideId, currentSlide, userRequest } = await req.json();

    if (!slideId || !currentSlide || !userRequest) {
      return new Response(
        JSON.stringify({ error: 'Missing required parameters' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'XAI_API_KEY not configured' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Create the edit prompt
    const editPrompt = `Current slide:
${JSON.stringify(currentSlide, null, 2)}

User request: ${userRequest}

Update the slide according to the user's request. Output the updated slide in JSON format:
\`\`\`json
{
  "slideId": "${slideId}",
  "updates": {
    // Only include fields that need to be updated
  }
}
\`\`\``;

    // Use OpenAI-compatible client pointing at xAI for strict structured output
    const client = new OpenAI({ apiKey, baseURL: 'https://api.x.ai/v1' });

    const maxTokensEnv = process.env.XAI_MAX_TOKENS;
    const completion = await client.chat.completions.create({
      model: process.env.AI_MODEL || 'grok-4-fast-non-reasoning',
      messages: [
        { role: 'system', content: SLIDE_EDIT_SYSTEM_PROMPT },
        { role: 'user', content: editPrompt },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'UpdateSlide',
          schema: UpdateSlideSchemaJSON,
          strict: true,
        },
      },
      temperature: Number(process.env.XAI_TEMPERATURE ?? 0.7),
      ...(maxTokensEnv ? { max_tokens: Number(maxTokensEnv) } : {}),
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return new Response(
        JSON.stringify({ error: 'No content in response' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Parse and validate strictly
    const parsed = JSON.parse(content);
    const validated = UpdateSlideSchema.parse(parsed);

    return new Response(
      JSON.stringify(validated),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('API error:', error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Failed to edit slide'
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}
