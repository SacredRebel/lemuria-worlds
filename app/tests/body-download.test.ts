import {afterEach, describe, expect, it, vi} from 'vitest';
import {BODY_DOWNLOAD_LIMIT_MS, downloadStockAvatar, stockAvatars} from '../src/avatar-pack/stock-avatars';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('human body download on a slow line', () => {
  it('reports percent, keeps waiting past 30 s, and gives up in plain words at its limit', async () => {
    vi.useFakeTimers();
    const half = stockAvatars[0].size / 2;
    let signal!: AbortSignal;
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
      signal = init.signal!;
      const body = new ReadableStream({start(c) {
        c.enqueue(new Uint8Array(half));
        signal.addEventListener('abort', () => c.error(new DOMException('aborted', 'AbortError')));
      }});
      return new Response(body);
    });
    const seen: number[] = [];
    const failed = expect(downloadStockAvatar('aarav', undefined, p => seen.push(p))).rejects.toThrow('took too long');
    await vi.advanceTimersByTimeAsync(30_000);
    expect(signal.aborted).toBe(false);
    expect(seen).toEqual([50]);
    await vi.advanceTimersByTimeAsync(BODY_DOWNLOAD_LIMIT_MS);
    await failed;
  });
});

describe('where the body comes from', () => {
  it('asks our own site first, then the pinned source, and accepts neither if the hash is wrong', async () => {
    const asked: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
      asked.push(url);
      return new Response(new Uint8Array(stockAvatars[0].size));
    });
    await expect(downloadStockAvatar('aarav')).rejects.toThrow('integrity verification failed');
    expect(asked).toEqual(['/assets/avatars/aarav.glb', stockAvatars[0].url]);
  });
});
