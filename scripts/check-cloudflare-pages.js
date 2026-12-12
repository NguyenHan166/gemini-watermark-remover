import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const MAX_ASSET_BYTES = 25 * 1024 * 1024;
const REQUIRED_FILES = [
    'index.html', 'dev-preview.html', 'dev-preview.css', 'app.js', 'LICENSE',
    'video-preview.html', 'video.css', 'video-app.js', 'hansys-logo.png',
    'workers/watermark-worker.js',
    'models/allenk-fdncnn/model_core_fp32_86x74.onnx',
    'models/allenk-fdncnn/model_core_fp32_104.onnx',
    'models/allenk-fdncnn/model_core_fp32_200.onnx',
    'onnxruntime/ort-wasm-simd-threaded.js',
    'onnxruntime/ort-wasm-simd-threaded.wasm',
    'onnxruntime/ort-wasm-simd-threaded.asyncify.mjs',
    'onnxruntime/ort-wasm-simd-threaded.asyncify.wasm',
    'onnxruntime/LICENSE', 'onnxruntime/ThirdPartyNotices.txt'
];

export async function checkCloudflarePagesBuild(directory = 'dist') {
    const root = path.resolve(directory);
    const errors = [];
    let fileCount = 0;
    let largest = null;

    async function visit(dir) {
        for (const entry of await readdir(dir, { withFileTypes: true })) {
            const target = path.join(dir, entry.name);
            if (entry.isSymbolicLink()) {
                errors.push(`Không hỗ trợ liên kết tượng trưng: ${path.relative(root, target)}`);
            } else if (entry.isDirectory()) {
                await visit(target);
            } else if (entry.isFile()) {
                const { size } = await stat(target);
                const name = path.relative(root, target).split(path.sep).join('/');
                fileCount++;
                if (!largest || size > largest.size) largest = { name, size };
                if (size > MAX_ASSET_BYTES) errors.push(`Tệp vượt 25 MiB: ${name} (${size} bytes)`);
            }
        }
    }

    try {
        await visit(root);
    } catch (error) {
        errors.push(`Không thể đọc thư mục build ${root}: ${error.message}`);
    }
    for (const name of REQUIRED_FILES) {
        try {
            const info = await stat(path.join(root, name));
            if (!info.isFile() || info.size === 0) errors.push(`Tệp rỗng hoặc không hợp lệ: ${name}`);
        } catch {
            errors.push(`Thiếu tệp cần thiết: ${name}`);
        }
    }
    if (fileCount > 20000) errors.push(`Số tệp ${fileCount} vượt giới hạn 20.000 của Pages Free`);
    return { errors, fileCount, largest };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    const result = await checkCloudflarePagesBuild(process.argv[2] || 'dist');
    if (result.errors.length) {
        for (const error of result.errors) console.error(`✗ ${error}`);
        process.exitCode = 1;
    } else {
        console.log(`✓ Cloudflare Pages: ${result.fileCount} tệp; lớn nhất ${result.largest.name} (${(result.largest.size / 1024 / 1024).toFixed(2)} MiB).`);
    }
}
