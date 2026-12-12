export const MESSAGE_LIMIT = 240;
export const MESSAGE_HISTORY = 40;

export function messageText(value) {
  if (typeof value !== 'string' || value.length > 1024) throw new Error('消息最多 240 个字。');
  const text = value.replace(/[\r\n\t]+/g, ' ').trim();
  if (!text) throw new Error('先写一句话吧。');
  if (Array.from(text).length > MESSAGE_LIMIT) throw new Error('消息最多 240 个字。');
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)) throw new Error('消息里有不能显示的字符。');
  return text;
}
