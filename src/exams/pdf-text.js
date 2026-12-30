export function pageText(items) {
  let text = '';
  let previousY;
  for (const item of items) {
    if (typeof item.str !== 'string') continue;
    const y = item.transform?.[5];
    if (text && previousY !== undefined && y !== undefined && Math.abs(y - previousY) > 3) text += '\n';
    else if (text && !text.endsWith('\n')) text += ' ';
    text += item.str;
    if (item.hasEOL) text += '\n';
    previousY = y;
  }
  return text.replace(/[ \t]+/g, ' ').replace(/\n\s*\n/g, '\n').trim();
}

export function splitExerciseCaptures(pages) {
  const found = [];
  for (const [pageIndex, page] of pages.entries()) {
    const lines = [...page.lines].sort((a, b) => a.top - b.top);
    const headings = lines.flatMap((line, index) => {
      const match = line.text.match(/^\s*ejercicio\s+(\d{1,2}(?:\.\d{1,2})?)(?=[\s.):\-]|$)/i);
      return match ? [{ line, index, number: Number(match[1]) }] : [];
    });
    for (const [index, heading] of headings.entries()) {
      const next = headings[index + 1]?.index ?? lines.length;
      const body = [];
      let boundary = headings[index + 1]?.line.top ?? page.height;
      for (const line of lines.slice(heading.index, next)) {
        if (body.length && /^\s*(?:bloque\s+con\s+optatividad|parte\s+(?:optativa|obligatoria))\b/i.test(line.text)) {
          boundary = Math.min(boundary, line.top);
          break;
        }
        body.push(line);
      }
      const match = heading.line.text.match(/(\d+(?:[,.]\d+)?)\s*(?:puntos?|ptos?\.?)/i);
      const margin = Math.max(8, page.height * 0.01);
      const top = Math.max(0, heading.line.top - margin) / page.height;
      const bottom = Math.min(page.height, boundary, Math.max(...body.map(line => line.bottom)) + margin) / page.height;
      if (bottom > top) found.push({
        exerciseNumber: heading.number, pageNumber: pageIndex + 1,
        points: match ? Number(match[1].replace(',', '.')) : null,
        statement: '', capture: { top, bottom },
      });
    }
  }
  return found;
}

export function splitExercises(pages) {
  const points = text => {
    const match = text.match(/(\d+(?:[,.]\d+)?)\s*(?:puntos?|ptos?\.?)/i);
    return match ? Number(match[1].replace(',', '.')) : null;
  };
  const found = [];
  for (const [pageIndex, page] of pages.entries()) {
    const pattern = /(?:^|\n)\s*(?:ejercicio\s+(\d{1,2})\s*[.):\-]?\s*|(\d{1,2})\s*[.):\-]\s+)(?=\S)/gi;
    const matches = [...page.text.matchAll(pattern)];
    for (let i = 0; i < matches.length; i++) {
      const match = matches[i];
      const statement = page.text.slice(match.index, matches[i + 1]?.index ?? page.text.length).trim();
      const partMatches = [...statement.matchAll(/(?:^|\n)\s*([a-z])\)\s*/gi)];
      const parts = partMatches.map((part, index) => {
        const text = statement.slice(part.index, partMatches[index + 1]?.index ?? statement.length).trim();
        return { part: part[1].toLowerCase(), statement: text, points: points(text) };
      });
      found.push({
        exerciseNumber: Number(match[1] ?? match[2]),
        pageNumber: pageIndex + 1,
        points: points(statement.slice(0, partMatches[0]?.index ?? statement.length)),
        statement,
        parts,
      });
    }
  }
  return found;
}
