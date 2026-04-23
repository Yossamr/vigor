import fs from 'fs';
import path from 'path';

const dir = path.join('src-tauri', 'icons');

// Create icons directory if it doesn't exist
if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
}

// A valid 32x32 PNG (red square) as a fallback
const pngBase64 = "iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAALUlEQVRYR+3QQREAAAjDsM0fmsId9uIDpCZZ8noDDAAAAAEAAAABAgQIECAAAAIECBAgQIAAAQIECHgBL7Uf0QAAAABJRU5ErkJggg==";
const pngBuffer = Buffer.from(pngBase64, 'base64');

// A valid minimal 16x16 ICO file buffer with correct size
const entrySize = 1128; // 0x68 0x04 0x00 0x00 from header
const icoHeaderAndEntry = Buffer.from([
    0x00, 0x00, 0x01, 0x00, 0x01, 0x00, // Header
    0x10, 0x10, 0x00, 0x00, 0x01, 0x00, 0x20, 0x00, 0x68, 0x04, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00  // Entry
]);

const bitmapHeader = Buffer.from([
    0x28, 0x00, 0x00, 0x00, 0x10, 0x00, 0x00, 0x00, 0x20, 0x00, 0x00, 0x00, 0x01, 0x00, 0x20, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00
]);

const icoBuffer = Buffer.concat([
    icoHeaderAndEntry,
    bitmapHeader,
    Buffer.alloc(entrySize - bitmapHeader.length)
]);

const files = {
    '32x32.png': pngBuffer,
    '128x128.png': pngBuffer,
    '128x128@2x.png': pngBuffer,
    'icon.icns': pngBuffer,
    'icon.ico': icoBuffer
};

console.log('🛡️ Generating local VIGOR GYM icons (OFFLINE MODE)...');

Object.entries(files).forEach(([file, buffer]) => {
    const filePath = path.join(dir, file);
    fs.writeFileSync(filePath, buffer);
    console.log(`✅ Ready: ${file}`);
});

console.log('\n🎉 ALL ICONS READY! No internet download needed.');
console.log('🚀 Running Tauri Dev...');

