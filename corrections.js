// Keep corrections separate from stroke randomness and from the editable source.
function automaticCorrections(text, frequency, seed) {
  if (!frequency) return text;
  const random = generator(seed ^ 0x6d3a52);
  const pick = length => Math.floor((random() + .5) * length);
  const candidates = [];
  const lines = text.split('\n');
  const pattern = /\[\[.*?\]\]|\S+/g;
  lines.forEach((line, row) => {
    if (/^\s*(?:#\s|\[page break\]|\[diagram:)/.test(line)) return;
    for (const match of line.matchAll(pattern)) {
      const token = /^([("“]*)([A-Za-z]{4,16})([.,?!;:)"”]*)$/.exec(match[0]);
      if (!token || /^[A-Z]+$/.test(token[2])) continue;
      const word = token[2];
      const swaps = [];
      for (let i = 1; i < word.length - 1; i++) {
        if (word[i] !== word[i + 1]) swaps.push(i);
      }
      if (swaps.length) candidates.push({row, word, start: match.index + token[1].length, swaps});
    }
  });
  // Choose one word per interval, including short notes.
  const count = Math.min(candidates.length, Math.max(1, Math.round(candidates.length * frequency / 100)));
  for (let i = count - 1; i >= 0; i--) {
    const first = Math.floor(i * candidates.length / count);
    const last = Math.floor((i + 1) * candidates.length / count);
    const {row, word, start, swaps} = candidates[first + pick(last - first)];
    const k = swaps[pick(swaps.length)];
    const mistake = word.slice(0,k) + word[k+1] + word[k] + word.slice(k+2);
    const line = lines[row];
    lines[row] = line.slice(0,start) + '[[' + mistake + '=>' + word + ']]' + line.slice(start + word.length);
  }
  return lines.join('\n');
}
