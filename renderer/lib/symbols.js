// ── symbol extraction for Goto Symbol (Ctrl+R / "@") ─────────
// Sublime indexes symbols from syntax scopes; Specter approximates that with
// per-language line patterns. Each pattern's first capture group is the name.

const SYMBOL_RULES = {
  javascript: [
    [/^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s*\*?\s*([\w$]+)/, 'function'],
    [/^\s*(?:export\s+)?(?:default\s+)?(?:abstract\s+)?class\s+([\w$]+)/, 'class'],
    [/^\s*(?:export\s+)?(?:const|let|var)\s+([\w$]+)\s*=\s*(?:async\s+)?(?:function|\([^)]*\)\s*=>|[\w$]+\s*=>)/, 'function'],
    [/^\s+(?:static\s+)?(?:async\s+)?(?:get\s+|set\s+)?(?!if\b|for\b|while\b|switch\b|catch\b|return\b)([\w$]+)\s*\([^)]*\)\s*\{/, 'method'],
  ],
  typescript: [
    [/^\s*(?:export\s+)?(?:declare\s+)?(?:interface|type|enum)\s+([\w$]+)/, 'type'],
  ],
  python: [
    [/^\s*(?:async\s+)?def\s+(\w+)/, 'function'],
    [/^\s*class\s+(\w+)/, 'class'],
  ],
  markdown: [[/^(#{1,6}\s+.+?)\s*#*\s*$/, 'heading']],
  css:  [[/^\s*([^\s{}@/][^{}]*?)\s*\{/, 'selector'], [/^\s*(@media[^{]*?)\s*\{/, 'rule']],
  scss: [[/^\s*([^\s{}/][^{}]*?)\s*\{/, 'selector']],
  less: [[/^\s*([^\s{}/][^{}]*?)\s*\{/, 'selector']],
  go:   [[/^func\s+(?:\([^)]*\)\s*)?(\w+)/, 'function'], [/^type\s+(\w+)/, 'type']],
  rust: [[/^\s*(?:pub(?:\([^)]*\))?\s+)?(?:async\s+)?fn\s+(\w+)/, 'function'],
         [/^\s*(?:pub(?:\([^)]*\))?\s+)?(?:struct|enum|trait|mod)\s+(\w+)/, 'type'],
         [/^\s*impl(?:<[^>]*>)?\s+([\w:<>, ]+?)\s*(?:\{|where)/, 'impl']],
  ruby: [[/^\s*def\s+([\w.?!]+)/, 'function'], [/^\s*(?:class|module)\s+([\w:]+)/, 'class']],
  php:  [[/^\s*(?:(?:public|private|protected|static|abstract|final)\s+)*function\s+(\w+)/, 'function'],
         [/^\s*(?:abstract\s+|final\s+)?(?:class|interface|trait)\s+(\w+)/, 'class']],
  shell:      [[/^\s*(?:function\s+)?([\w-]+)\s*\(\)\s*\{?/, 'function']],
  powershell: [[/^\s*function\s+([\w-]+)/i, 'function']],
  bat:  [[/^:(\w+)/, 'label']],
  yaml: [[/^([\w-][\w .-]*):/, 'key']],
  ini:  [[/^\s*\[([^\]]+)\]/, 'section']],
  html: [[/<h[1-6][^>]*>([^<]+)</i, 'heading'], [/\sid="([^"]+)"/, 'id']],
  sql:  [[/^\s*create\s+(?:or\s+replace\s+)?(?:table|view|function|procedure|index)\s+([\w."]+)/i, 'definition']],
};
SYMBOL_RULES.typescript = [...SYMBOL_RULES.typescript, ...SYMBOL_RULES.javascript];

const C_LIKE = [
  [/^\s*(?:class|struct|interface|enum|namespace|record)\s+(\w+)/, 'type'],
  [/^\s*(?:[\w:<>,*&\[\]]+\s+)+\**(\w+)\s*\([^;]*$/, 'function'],
];
for (const l of ['c', 'cpp', 'csharp', 'java', 'kotlin', 'swift']) SYMBOL_RULES[l] = C_LIKE;

const NOT_A_NAME = new Set(['if', 'for', 'while', 'switch', 'return', 'catch', 'else', 'new', 'sizeof', 'do']);

function extractSymbols(text, lang) {
  const rules = SYMBOL_RULES[lang];
  if (!rules) return [];
  const out = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length && out.length < 5000; i++) {
    const line = lines[i];
    if (line.length > 500) continue;
    for (const [re, kind] of rules) {
      const m = re.exec(line);
      if (m && m[1] && !NOT_A_NAME.has(m[1])) {
        out.push({ name: m[1].trim(), kind, line: i + 1 });
        break;
      }
    }
  }
  return out;
}
