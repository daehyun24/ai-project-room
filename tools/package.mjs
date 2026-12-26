// EN/KO 패키지 빌드: 두 zip은 default-lang.json 하나만 다르다.
// 사용법: node tools/package.mjs [--runtime <runtime 폴더>] [--out <출력 폴더>]
//   --runtime: node.exe와 LICENSE-node.txt가 든 폴더 (Windows 패키지용).
//              없으면 runtime 없이 만든다 (소스 실행용).
// 출력: ai-paneldesk-v23-en.zip, ai-paneldesk-v23-ko.zip (내부 폴더는 ai-project-room-local/)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : ''; };
const runtimeDir = opt('--runtime');
const outDir = opt('--out') || path.join(ROOT, 'dist');
const VERSION = 'v23';
const FOLDER = 'ai-project-room-local';

const FILES = [
  '1-start-paneldesk.bat', 'server.mjs', 'README.md', 'README.ko.md',
  'CHANGELOG.md', 'LICENSE', 'public/index.html',
  'lib/agents.mjs', 'lib/figma.mjs', 'lib/usage.mjs',
];

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function makeZip(entries) {
  const locals = [], centrals = [];
  let offset = 0;
  for (const e of entries) {
    const nameBuf = Buffer.from(e.name, 'utf8');
    const crc = crc32(e.data);
    let method = 8, comp = zlib.deflateRawSync(e.data, { level: 6 });
    if (comp.length >= e.data.length) { method = 0; comp = e.data; }
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6);
    lh.writeUInt16LE(method, 8);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(e.data.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26);
    locals.push(lh, nameBuf, comp);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(method, 10);
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(e.data.length, 24);
    ch.writeUInt16LE(nameBuf.length, 28); ch.writeUInt32LE(offset, 42);
    centrals.push(ch, nameBuf);
    offset += lh.length + nameBuf.length + comp.length;
  }
  const centralSize = centrals.reduce((a, b) => a + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8); eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralSize, 12); eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...centrals, eocd]);
}

fs.mkdirSync(outDir, { recursive: true });
const baseEntries = FILES.map((f) => ({
  name: `${FOLDER}/${f}`,
  data: fs.readFileSync(path.join(ROOT, f)),
}));
let runtimeEntries = [];
if (runtimeDir) {
  const runtimeFiles = fs.readdirSync(runtimeDir).filter((f) => fs.statSync(path.join(runtimeDir, f)).isFile()).sort();
  const expected = ['LICENSE-node.txt', 'node.exe'];
  if (JSON.stringify(runtimeFiles) !== JSON.stringify(expected)) {
    throw new Error(`runtime folder must contain exactly ${expected.join(', ')}; found: ${runtimeFiles.join(', ') || '(none)'}`);
  }
  runtimeEntries = runtimeFiles.map((f) => ({
    name: `${FOLDER}/runtime/${f}`,
    data: fs.readFileSync(path.join(runtimeDir, f)),
  }));
}
for (const lang of ['en', 'ko']) {
  const entries = [
    ...baseEntries,
    { name: `${FOLDER}/default-lang.json`, data: Buffer.from(JSON.stringify({ lang }, null, 2) + '\n') },
    ...runtimeEntries,
  ];
  const out = path.join(outDir, `ai-paneldesk-${VERSION}-${lang}.zip`);
  fs.writeFileSync(out, makeZip(entries));
  console.log(`${out} (${entries.length} files, default lang: ${lang}${runtimeDir ? '' : ', no runtime'})`);
}
