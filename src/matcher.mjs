/**
 * Escape HTML special characters so untrusted strings render safely inside <mark> wrappers.
 *
 * @param {string} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Compute a fuzzy match score and matched character indices for a query against text.
 * Returns null if the query is not a subsequence of text (when keywords don't match either).
 *
 * @param {string} query
 * @param {string} text
 * @param {string[]} [keywords]
 * @returns {{ score: number, indices: number[] } | null}
 */
export function fuzzyScore(query, text, keywords = []) {
  const q = String(query ?? "").trim().toLowerCase();
  const label = String(text ?? "");
  const lower = label.toLowerCase();

  if (!q) {
    return { score: 0, indices: [] };
  }

  let qi = 0;
  let score = 0;
  let consecutive = 0;
  const indices = [];

  for (let i = 0; i < lower.length && qi < q.length; i++) {
    if (lower[i] === q[qi]) {
      indices.push(i);
      consecutive += 1;
      // Reward consecutive characters and word-boundary matches
      const isBoundary = i === 0 || /[\s\-_/:.]/.test(lower[i - 1]);
      score += 10 + consecutive * 4 + (isBoundary ? 8 : 0);
      qi += 1;
    } else {
      consecutive = 0;
    }
  }

  if (qi === q.length) {
    // Prefer tighter / shorter label matches
    if (lower.startsWith(q)) score += 25;
    score -= Math.floor((label.length - q.length) * 0.25);
    return { score, indices };
  }

  // Fall back to keyword matching without label highlight indices
  const kwList = Array.isArray(keywords) ? keywords : [];
  for (const kw of kwList) {
    const kwLower = String(kw ?? "").toLowerCase();
    if (kwLower.includes(q)) {
      return { score: 12, indices: [] };
    }
  }

  return null;
}

/**
 * Wrap matched character indices in <mark> tags while escaping all HTML.
 *
 * @param {string} text
 * @param {number[]} indices
 * @returns {string}
 */
export function highlightMatch(text, indices) {
  const str = String(text ?? "");
  if (!indices || indices.length === 0) {
    return escapeHtml(str);
  }

  const matched = new Set(indices);
  let out = "";
  let inMark = false;

  for (let i = 0; i < str.length; i++) {
    const isHit = matched.has(i);
    if (isHit && !inMark) {
      out += "<mark>";
      inMark = true;
    } else if (!isHit && inMark) {
      out += "</mark>";
      inMark = false;
    }
    out += escapeHtml(str[i]);
  }

  if (inMark) out += "</mark>";
  return out;
}

/**
 * Filter, score, and return commands matching a search query.
 * Preserves input order when query is empty, otherwise sorts descending by match score.
 *
 * @param {Array<{ id?: string, title: string, subtitle?: string, group?: string, keywords?: string[] }>} commands
 * @param {string} query
 * @returns {Array<{ command: object, score: number, titleIndices: number[] }>}
 */
export function filterCommands(commands, query) {
  const list = (Array.isArray(commands) ? commands : []).filter(
    (c) => c && typeof c === "object"
  );
  const q = String(query ?? "").trim();

  if (!q) {
    return list.map((command) => ({
      command,
      score: 0,
      titleIndices: [],
    }));
  }

  const results = [];
  for (const command of list) {
    const titleMatch = fuzzyScore(q, command.title, command.keywords);
    if (titleMatch) {
      results.push({
        command,
        score: titleMatch.score,
        titleIndices: titleMatch.indices,
      });
      continue;
    }

    if (command.subtitle) {
      const subMatch = fuzzyScore(q, command.subtitle);
      if (subMatch) {
        results.push({
          command,
          score: Math.max(1, subMatch.score - 12),
          titleIndices: [],
        });
      }
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results;
}

/**
 * Wrap-around keyboard navigation index helper.
 *
 * @param {number} current
 * @param {number} delta
 * @param {number} total
 * @returns {number}
 */
export function nextIndex(current, delta, total) {
  if (total <= 0) return -1;
  return (((current + delta) % total) + total) % total;
}
