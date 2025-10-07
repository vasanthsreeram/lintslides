import { NextRequest } from 'next/server';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const files = form.getAll('files');

    if (!files || files.length === 0) {
      return new Response(JSON.stringify({ error: 'No files uploaded' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadDir, { recursive: true });

    const saved: Array<{ name: string; url: string; type: string; size: number }> = [];

    for (const f of files) {
      if (!(f instanceof File)) continue;
      const origName = f.name || 'file';
      const safe = origName.replace(/[^a-zA-Z0-9._-]/g, '_');
      const ts = Date.now();
      const targetName = `${ts}-${safe}`;
      const targetPath = path.join(uploadDir, targetName);
      const arrayBuffer = await f.arrayBuffer();
      await writeFile(targetPath, Buffer.from(arrayBuffer));
      saved.push({
        name: origName,
        url: `/uploads/${targetName}`,
        type: f.type || 'application/octet-stream',
        size: f.size || 0,
      });
    }

    return new Response(JSON.stringify({ files: saved }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Upload error:', error);
    return new Response(JSON.stringify({ error: 'Failed to upload files' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

