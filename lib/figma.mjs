// Figma 파일 URL -> embed.figma.com 임베드 URL 변환.
// 지원: /design/KEY/..., /file/KEY/...(구형), /board/KEY, /slides/KEY, /proto/KEY,
// 이미 embed.figma.com 인 URL. node-id 쿼리는 유지한다.
const KINDS = { design: 'design', file: 'design', board: 'board', slides: 'slides', proto: 'proto' };

export function figmaEmbed(input) {
  if (!input || typeof input !== 'string') return null;
  let u;
  try { u = new URL(input.trim()); } catch { return null; }
  if (!/(^|\.)figma\.com$/.test(u.hostname)) return null;
  const parts = u.pathname.split('/').filter(Boolean);
  if (parts.length < 2) return null;
  const kind = KINDS[parts[0]];
  const key = parts[1];
  if (!kind || !/^[A-Za-z0-9_-]{8,}$/.test(key)) return null;
  const nodeId = u.searchParams.get('node-id');
  const embed = new URL(`https://embed.figma.com/${kind}/${key}`);
  embed.searchParams.set('embed-host', 'ai-project-room');
  if (nodeId) embed.searchParams.set('node-id', nodeId);
  const open = new URL(`https://www.figma.com/${kind}/${key}`);
  if (nodeId) open.searchParams.set('node-id', nodeId);
  return { embedUrl: embed.toString(), openUrl: open.toString(), key, kind, nodeId: nodeId || null };
}
