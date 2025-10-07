import { SLIDE_EDIT_SYSTEM_PROMPT } from '@/lib/prompts';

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

    // Call Grok for non-streaming response
    const grokResponse = await fetch('https://api.x.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'grok-4-fast-non-reasoning',
        messages: [
          {
            role: 'system',
            content: SLIDE_EDIT_SYSTEM_PROMPT,
          },
          {
            role: 'user',
            content: editPrompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    if (!grokResponse.ok) {
      const errorText = await grokResponse.text();
      console.error('Grok API error:', errorText);
      return new Response(
        JSON.stringify({ error: `Grok API error: ${grokResponse.status}` }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const result = await grokResponse.json();
    const content = result.choices[0]?.message?.content || '';

    // Extract JSON from response
    const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      const updates = JSON.parse(jsonMatch[1]);
      return new Response(
        JSON.stringify(updates),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    } else {
      // Try to parse the entire content as JSON
      try {
        const updates = JSON.parse(content);
        return new Response(
          JSON.stringify(updates),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      } catch (e) {
        return new Response(
          JSON.stringify({ error: 'Failed to parse AI response' }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }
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
