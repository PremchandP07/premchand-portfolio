import { createFileRoute } from '@tanstack/react-router';
import { contact } from '@/lib/portfolio-data';

function isPdfBytes(bytes: Uint8Array): boolean {
  return (
    bytes.byteLength >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

function extractDriveConfirmUrl(html: string): string | null {
  const formMatch = html.match(/action="(https:\/\/drive\.usercontent\.google\.com\/download[^"]*)"/i);
  const action = formMatch?.[1];
  if (!action) return null;

  const url = new URL(action);
  const inputRegex = /<input[^>]+type="hidden"[^>]+name="([^"]+)"[^>]+value="([^"]*)"/gi;
  for (const match of html.matchAll(inputRegex)) {
    const name = match[1];
    const value = match[2];
    if (name && value !== undefined) url.searchParams.set(name, value);
  }
  return url.toString();
}

async function fetchPublicDrivePdf(downloadUrl: string): Promise<Uint8Array | null> {
  const headers = { Accept: 'application/pdf,application/octet-stream,*/*' };
  const firstResponse = await fetch(downloadUrl, { method: 'GET', redirect: 'follow', headers });
  if (!firstResponse.ok) return null;

  const firstBytes = new Uint8Array(await firstResponse.arrayBuffer());
  if (isPdfBytes(firstBytes)) return firstBytes;

  const contentType = firstResponse.headers.get('content-type') ?? '';
  if (!contentType.includes('text/html')) return null;

  const html = new TextDecoder().decode(firstBytes);
  const confirmUrl = extractDriveConfirmUrl(html);
  if (!confirmUrl) return null;

  const confirmedResponse = await fetch(confirmUrl, { method: 'GET', redirect: 'follow', headers });
  if (!confirmedResponse.ok) return null;

  const confirmedBytes = new Uint8Array(await confirmedResponse.arrayBuffer());
  return isPdfBytes(confirmedBytes) ? confirmedBytes : null;
}

export const Route = createFileRoute('/api/resume')({
  server: {
    handlers: {
      GET: async () => {
        try {
          const pdfBytes = await fetchPublicDrivePdf(contact.resumeDriveDownloadUrl);
          if (!pdfBytes) {
            return Response.json(
              { error: 'Resume PDF is currently unavailable. Please verify Google Drive link sharing permissions.' },
              { status: 502 },
            );
          }

          return new Response(pdfBytes, {
            status: 200,
            headers: {
              'Content-Type': 'application/pdf',
              'Content-Disposition': `attachment; filename="${contact.resumeFilename}"`,
              'Content-Length': String(pdfBytes.byteLength),
              'X-Content-Type-Options': 'nosniff',
              'Cache-Control': 'public, max-age=300',
            },
          });
        } catch (error) {
          console.error('Resume download fetch failed:', error);
          return Response.json(
            { error: 'Unable to retrieve the resume PDF right now. Please try again shortly.' },
            { status: 502 },
          );
        }
      },
    },
  },
});