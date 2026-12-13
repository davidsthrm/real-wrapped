/**
 * The handlers in routes/ were Next.js API routes. In the static site they run
 * in the browser; this file gives them the two pieces of Next they use.
 */

export interface NextRequest {
  nextUrl: URL;
}

export const NextResponse = {
  json(data: unknown, init?: { status?: number; headers?: Record<string, string> }): Response {
    return new Response(JSON.stringify(data), {
      status: init?.status ?? 200,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  },
};
