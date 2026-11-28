import { useMemo, useState, type ReactNode } from 'react';
import {
  BookText,
  Check,
  Code,
  Copy,
  Download,
  FileText,
  FolderTree,
  Search,
  X,
} from 'lucide-react';
import {
  DOC_DOMAIN_META,
  DOCS_MANIFEST,
  exportDocsManifestCsv,
  exportDocsManifestJson,
  filterDocsManifest,
  renderDocMarkdown,
  type DocArchiveEntry,
  type DocDomain,
} from '../data/docsArchive';

interface DocsArchiveModalProps {
  open: boolean;
  onClose: () => void;
}

const DOMAIN_TABS: ReadonlyArray<{ id: DocDomain | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'cultivation-lore', label: 'Lore & Cultivation' },
  { id: 'architecture-engine', label: 'Architecture' },
  { id: 'security-legal', label: 'Security & Legal' },
  { id: 'operations-sre', label: 'Ops & QA' },
  { id: 'github-templates', label: 'GitHub' },
  { id: 'adr-rfc', label: 'ADRs & RFCs' },
];

function renderInlineMarkdown(text: string): ReactNode[] {
  const tokens: ReactNode[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIdx) {
      tokens.push(text.slice(lastIdx, match.index));
    }
    const raw = match[0];
    if (raw.startsWith('`')) {
      tokens.push(
        <code
          key={keyIdx++}
          className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700/80 font-mono-tabular text-[11px] text-amber-200"
        >
          {raw.slice(1, -1)}
        </code>,
      );
    } else if (raw.startsWith('**')) {
      tokens.push(
        <strong key={keyIdx++} className="font-semibold text-slate-50">
          {raw.slice(2, -2)}
        </strong>,
      );
    } else if (raw.startsWith('*')) {
      tokens.push(
        <em key={keyIdx++} className="italic text-slate-200">
          {raw.slice(1, -1)}
        </em>,
      );
    }
    lastIdx = match.index + raw.length;
  }
  if (lastIdx < text.length) {
    tokens.push(text.slice(lastIdx));
  }
  return tokens;
}

function SafeMarkdownRenderer({ markdown }: { markdown: string }) {
  const lines = markdown.split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(trimmed)) {
      blocks.push(<hr key={blockKey++} className="border-slate-800 my-4" />);
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // consume closing fence
      blocks.push(
        <div key={blockKey++} className="rounded-lg bg-slate-950 border border-slate-800 overflow-hidden my-3">
          {lang && (
            <div className="px-3 py-1 border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400 font-mono-tabular">
              {lang}
            </div>
          )}
          <pre className="p-3 overflow-x-auto text-[11px] leading-relaxed font-mono-tabular text-sky-200">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>,
      );
      continue;
    }

    // Headings
    if (trimmed.startsWith('# ')) {
      blocks.push(
        <h1 key={blockKey++} className="font-display text-lg font-bold text-slate-50 tracking-wide mb-2">
          {renderInlineMarkdown(trimmed.slice(2))}
        </h1>,
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      blocks.push(
        <h2
          key={blockKey++}
          className="font-display text-sm font-semibold text-amber-300 tracking-wide mt-5 mb-2 pb-1 border-b border-slate-800/90"
        >
          {renderInlineMarkdown(trimmed.slice(3))}
        </h2>,
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('### ')) {
      blocks.push(
        <h3 key={blockKey++} className="text-xs font-semibold text-slate-100 mt-4 mb-1.5">
          {renderInlineMarkdown(trimmed.slice(4))}
        </h3>,
      );
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2).replace(/\s+$/, ''));
        i++;
      }
      blocks.push(
        <blockquote
          key={blockKey++}
          className="border-l-2 border-amber-400/70 bg-slate-950/70 rounded-r-lg px-3.5 py-2.5 my-3 space-y-1 text-xs text-slate-300"
        >
          {quoteLines.map((ql, idx) => (
            <div key={idx}>{renderInlineMarkdown(ql)}</div>
          ))}
        </blockquote>,
      );
      continue;
    }

    // Markdown table
    if (trimmed.startsWith('|') && i + 1 < lines.length && /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())) {
      const parseCells = (row: string) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = parseCells(trimmed);
      i += 2; // skip header & separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseCells(lines[i]));
        i++;
      }
      blocks.push(
        <div key={blockKey++} className="overflow-x-auto my-3 rounded-lg border border-slate-800">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-950/90 border-b border-slate-800">
              <tr>
                {headers.map((h, hIdx) => (
                  <th key={hIdx} className="px-3 py-2 font-semibold text-amber-200 whitespace-nowrap">
                    {renderInlineMarkdown(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 bg-slate-950/40">
              {rows.map((r, rIdx) => (
                <tr key={rIdx}>
                  {r.map((cell, cIdx) => (
                    <td key={cIdx} className="px-3 py-2 text-slate-300 align-top leading-relaxed">
                      {renderInlineMarkdown(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Bullet / checklist / numbered list
    if (/^([-*]|\d+\.)\s+/.test(trimmed)) {
      const ordered = /^\d+\.\s+/.test(trimmed);
      const items: string[] = [];
      while (i < lines.length && /^([-*]|\d+\.)\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^([-*]|\d+\.)\s+/, ''));
        i++;
      }
      const ListTag = ordered ? 'ol' : 'ul';
      blocks.push(
        <ListTag
          key={blockKey++}
          className={`my-2.5 space-y-1.5 pl-5 text-xs text-slate-300 leading-relaxed ${
            ordered ? 'list-decimal' : 'list-disc'
          }`}
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item)}</li>
          ))}
        </ListTag>,
      );
      continue;
    }

    // Standard paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('|') &&
      !lines[i].trim().startsWith('```') &&
      !/^([-*]|\d+\.)\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push(
      <p key={blockKey++} className="text-xs text-slate-300 leading-relaxed my-2">
        {renderInlineMarkdown(paraLines.join(' '))}
      </p>,
    );
  }

  return <div className="space-y-1">{blocks}</div>;
}

export function DocsArchiveModal({ open, onClose }: DocsArchiveModalProps) {
  const [query, setQuery] = useState('');
  const [activeDomain, setActiveDomain] = useState<DocDomain | 'all'>('all');
  const [selectedPath, setSelectedPath] = useState<string>('README.md');
  const [rawView, setRawView] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredDocs = useMemo(() => filterDocsManifest(query, activeDomain), [query, activeDomain]);

  const domainCounts = useMemo(() => {
    const counts: Record<string, number> = { all: DOCS_MANIFEST.length };
    for (const d of DOCS_MANIFEST) {
      counts[d.domain] = (counts[d.domain] ?? 0) + 1;
    }
    return counts;
  }, []);

  if (!open) return null;

  const activeDoc: DocArchiveEntry =
    filteredDocs.find((d) => d.path === selectedPath) ??
    DOCS_MANIFEST.find((d) => d.path === selectedPath) ??
    DOCS_MANIFEST[0];

  const activeMarkdown = renderDocMarkdown(activeDoc);
  const activeDomainMeta = DOC_DOMAIN_META[activeDoc.domain];

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    } catch {
      // Clipboard blocked in restricted sandbox
    }
  };

  const handleDownload = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Voxel Realms Markdown Documentation Archive"
      onClick={onClose}
    >
      <div
        className="hud-surface rounded-2xl w-full max-w-6xl h-[84vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-700/70">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
              <BookText className="w-4 h-4 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold text-slate-50 tracking-wide truncate">
                REALM DOCUMENTATION ARCHIVE ({DOCS_MANIFEST.length} MARKDOWN FILES)
              </h2>
              <p className="text-xs text-slate-400 truncate">
                143 Core &amp; Cultivation · 50 Operational SRE · 16 GitHub Templates · 3 ADRs/RFCs
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                handleDownload('voxel-realms-docs-manifest.json', exportDocsManifestJson(), 'application/json')
              }
              className="h-8 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-sky-400" />
              <span>JSON</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownload('voxel-realms-docs-manifest.csv', exportDocsManifestCsv(), 'text/csv')}
              className="h-8 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              aria-label="Close Documentation Archive"
              onClick={onClose}
              className="w-9 h-9 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 px-5 py-2.5 border-b border-slate-800/90 bg-slate-950/60">
          {DOMAIN_TABS.map((tab) => {
            const active = activeDomain === tab.id;
            const count = domainCounts[tab.id] ?? 0;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveDomain(tab.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#d99b38] text-[#080d18] font-semibold'
                    : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>

        {/* Split Master-Detail Layout */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[310px_1fr]">
          {/* Left File Navigator */}
          <div className="border-r border-slate-800 flex flex-col min-h-0 bg-slate-950/50">
            <div className="p-3 border-b border-slate-800/80">
              <label className="relative block">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter 212 .md files..."
                  aria-label="Filter Markdown documentation files"
                  className="w-full h-9 pl-8 pr-3 rounded-lg bg-slate-900 border border-slate-700/80 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
                />
              </label>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400 font-mono-tabular">
                <span>Showing {filteredDocs.length} files</span>
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="text-amber-300 hover:text-amber-200 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredDocs.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400">
                  No Markdown documents match &ldquo;{query}&rdquo;.
                </div>
              ) : (
                filteredDocs.map((doc) => {
                  const selected = doc.path === activeDoc.path;
                  const meta = DOC_DOMAIN_META[doc.domain];
                  return (
                    <button
                      key={doc.path}
                      type="button"
                      onClick={() => setSelectedPath(doc.path)}
                      className={`w-full text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-slate-800/95 border-amber-400/60'
                          : 'bg-transparent border-transparent hover:bg-slate-900/80 hover:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-3.5 h-3.5 shrink-0" style={{ color: meta.accentHex }} />
                        <span className="text-xs font-medium text-slate-100 truncate">{doc.fileName}</span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] font-mono-tabular text-slate-400">
                        <span className="truncate">{doc.folder === '/' ? 'root/' : `${doc.folder}/`}</span>
                        <span className="shrink-0" style={{ color: meta.accentHex }}>
                          {meta.shortLabel}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Live Markdown Reader */}
          <div className="flex flex-col min-h-0 bg-slate-950/25">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b border-slate-800/90 bg-slate-950/60">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-mono-tabular text-amber-300 truncate">
                  <FolderTree className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{activeDoc.path}</span>
                </div>
                <div className="text-[11px] text-slate-400 truncate mt-0.5">{activeDomainMeta.label}</div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setRawView((v) => !v)}
                  className={`h-8 px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 border cursor-pointer transition-colors ${
                    rawView
                      ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  <Code className="w-3.5 h-3.5" />
                  <span>{rawView ? 'Formatted' : 'Raw .md'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(activeDoc.path, activeMarkdown)}
                  className="h-8 px-2.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedId === activeDoc.path ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-amber-300" />
                      <span>Copy .md</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {rawView ? (
                <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono-tabular text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {activeMarkdown}
                </pre>
              ) : (
                <SafeMarkdownRenderer markdown={activeMarkdown} />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
