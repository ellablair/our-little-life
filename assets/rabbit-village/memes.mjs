// Reuse the journal's existing 36 transparent bunny stickers.
export const MEME_CATEGORIES = { love: '恋爱', mood: '心情', daily: '日常' };
export const MEMES = Object.fromEntries([
  ['love','爱你','love'],['kiss','亲亲','love'],['shy','害羞','love'],['hug','抱抱','love'],['miss','想你','love'],['cuddle','贴贴','love'],['blush','心动','love'],['goodmorning','早安','love'],['sleep','晚安','love'],['date','约会','love'],['sweetheart','宝宝','love'],['promise','拉勾','love'],
  ['happy','开心','mood'],['sad','委屈','mood'],['angry','生气','mood'],['excited','期待','mood'],['confused','疑惑','mood'],['cheer','加油','mood'],['wink','眨眼','mood'],['laugh','大笑','mood'],['cry','哭哭','mood'],['sulk','哼哼','mood'],['surprised','惊讶','mood'],['proud','得意','mood'],
  ['snack','吃饭','daily'],['coffee','喝咖啡','daily'],['work','忙碌','daily'],['study','学习','daily'],['tired','好累','daily'],['sorry','对不起','daily'],['thanks','谢谢','daily'],['ok','好的','daily'],['wait','等等','daily'],['bored','发呆','daily'],['sick','不舒服','daily'],['goodjob','真棒','daily'],
].map(([id,label,category]) => [id,{label,category}]));
