import {gzipSync} from 'node:zlib';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {BODY_DOWNLOAD_LIMIT_MS, downloadStockAvatar, stockAvatars} from '../src/avatar-pack/stock-avatars';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('human body download on a slow line', () => {
  it('reports percent, keeps waiting past 30 s, and gives up in plain words at its limit', async () => {
    vi.useFakeTimers();
    const half = stockAvatars[0].size / 2;
    let signal!: AbortSignal;
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      if (url.endsWith('z')) return new Response(null, {status: 404}); // no packed copy: the file as it is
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
  it('asks our own site first, packed and then as it is, then the pinned source, and accepts none if the hash is wrong', async () => {
    const asked: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
      asked.push(url);
      return new Response(new Uint8Array(stockAvatars[0].size));
    });
    await expect(downloadStockAvatar('aarav')).rejects.toThrow('integrity verification failed');
    expect(asked).toEqual(['/assets/avatars/aarav.glbz', '/assets/avatars/aarav.glb', stockAvatars[0].url]);
  });
  it('unpacks the packed body and still checks it', async () => {
    const asked: string[] = [], seen: number[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
      asked.push(url);
      return url.endsWith('z') ? new Response(new Uint8Array(gzipSync(new Uint8Array(stockAvatars[0].size)))) : new Response(null, {status: 404});
    });
    await expect(downloadStockAvatar('aarav', undefined, p => seen.push(p))).rejects.toThrow('unavailable');
    expect(seen.at(-1)).toBe(100); expect(asked).toHaveLength(3); // whole and unpacked, but not the right bytes: thrown away
  });
});
