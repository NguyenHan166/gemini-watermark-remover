import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, open, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { checkCloudflarePagesBuild } from '../../scripts/check-cloudflare-pages.js';

test('kiểm tra Pages phát hiện tệp vượt giới hạn và tài nguyên bị thiếu', async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'hansys-pages-'));
    try {
        const file = await open(path.join(dir, 'oversized.wasm'), 'w');
        try {
            await file.truncate(25 * 1024 * 1024 + 1);
        } finally {
            await file.close();
        }
        const result = await checkCloudflarePagesBuild(dir);
        assert.ok(result.errors.some((error) => error.includes('oversized.wasm')));
        assert.ok(result.errors.some((error) => error.includes('Thiếu tệp cần thiết: video-app.js')));
    } finally {
        await rm(dir, { recursive: true, force: true });
    }
});
