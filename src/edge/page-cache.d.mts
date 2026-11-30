export function parseCacheControl(cc: string | null): { smax: number; swr: number; shared: boolean };
export function bypass(request: Request): boolean;
export function cacheKey(request: Request): Request;
export function storable(res: Response): boolean;
export function withPageCache(
  site: { fetch: (request: Request, env: unknown, ctx: { waitUntil: (p: Promise<unknown>) => void }) => Promise<Response> },
  opts?: { cache?: Cache; now?: () => number },
): { fetch: (request: Request, env: unknown, ctx: { waitUntil: (p: Promise<unknown>) => void }) => Promise<Response> };
