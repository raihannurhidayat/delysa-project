import type { ReactNode } from "react";

const INLINE_TOKEN_PATTERN =
  /(\*\*(?!\s)[^\n]+?(?<!\s)\*\*|\*(?!\s)[^*\n]+?(?<!\s)\*|<u>[^<\n]+?<\/u>)/gi;

function renderInlineFormatting(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let tokenIndex = 0;

  for (const match of text.matchAll(INLINE_TOKEN_PATTERN)) {
    const token = match[0];
    const start = match.index ?? 0;

    if (start > lastIndex) {
      nodes.push(text.slice(lastIndex, start));
    }

    const key = `${keyPrefix}-${tokenIndex}`;
    tokenIndex += 1;

    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      nodes.push(
        <strong key={key} className="font-semibold text-[#1A1A1A]">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (
      token.startsWith("*") &&
      token.endsWith("*") &&
      token.length > 2
    ) {
      nodes.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    } else if (
      token.toLowerCase().startsWith("<u>") &&
      token.toLowerCase().endsWith("</u>") &&
      token.length > 7
    ) {
      nodes.push(
        <u key={key} className="underline underline-offset-2">
          {token.slice(3, -4)}
        </u>,
      );
    } else {
      nodes.push(token);
    }

    lastIndex = start + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes.length > 0 ? nodes : [text];
}

type DescriptionBlock =
  | { type: "paragraph"; lines: string[] }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] };

function parseDescriptionBlocks(raw: string): DescriptionBlock[] {
  const normalized = raw.replace(/\r\n?/g, "\n").trim();
  if (!normalized) return [];

  const lines = normalized.split("\n");
  const blocks: DescriptionBlock[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (
        blocks.length > 0 &&
        blocks[blocks.length - 1]?.type === "paragraph"
      ) {
        blocks.push({ type: "paragraph", lines: [] });
      }
      continue;
    }

    const bulletMatch = /^[-*]\s+(.+)$/.exec(line);
    if (bulletMatch) {
      const last = blocks[blocks.length - 1];
      if (last && last.type === "ul") {
        last.items.push(bulletMatch[1]);
      } else {
        blocks.push({ type: "ul", items: [bulletMatch[1]] });
      }
      continue;
    }

    const orderedMatch = /^\d+\.\s+(.+)$/.exec(line);
    if (orderedMatch) {
      const last = blocks[blocks.length - 1];
      if (last && last.type === "ol") {
        last.items.push(orderedMatch[1]);
      } else {
        blocks.push({ type: "ol", items: [orderedMatch[1]] });
      }
      continue;
    }

    const last = blocks[blocks.length - 1];
    if (last && last.type === "paragraph") {
      last.lines.push(line);
    } else {
      blocks.push({ type: "paragraph", lines: [line] });
    }
  }

  return blocks.filter(
    (block) => block.type !== "paragraph" || block.lines.length > 0,
  );
}

/**
 * Menghapus sintaks Markdown/tag ringan (`**`, `*`, `<u>`, bullet/nomor)
 * untuk ringkasan 2 baris di PDP dan meta description SEO.
 */
export function stripDescriptionFormatting(raw?: string | null): string {
  if (!raw) return "";
  return raw
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.trim().replace(/^(?:[-*]|\d+\.)\s+/, ""))
    .filter(Boolean)
    .join(" ")
    .replace(/\*\*(?!\s)([^\n]+?)(?<!\s)\*\*/g, "$1")
    .replace(/\*(?!\s)([^*\n]+?)(?<!\s)\*/g, "$1")
    .replace(/<\/?u>/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Renderer deskripsi produk aman-XSS (tanpa `dangerouslySetInnerHTML`)
 * yang mendukung seluruh format toolbar editor admin: tebal, miring,
 * garis bawah, daftar poin, daftar bernomor, serta pemisah paragraf.
 */
export function ProductDescription({ text }: { text?: string | null }) {
  const blocks = parseDescriptionBlocks(text ?? "");
  if (blocks.length === 0) return null;

  return (
    <div className="mt-1 max-w-[80ch] space-y-2.5 text-[13px] leading-relaxed text-[#4B5563]">
      {blocks.map((block, blockIdx) => {
        if (block.type === "ul") {
          return (
            <ul
              key={`ul-${blockIdx}`}
              className="list-disc space-y-1 pl-5 marker:text-[#BE185D]"
            >
              {block.items.map((item, itemIdx) => (
                <li key={`ul-${blockIdx}-${itemIdx}`}>
                  {renderInlineFormatting(item, `ul-${blockIdx}-${itemIdx}`)}
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === "ol") {
          return (
            <ol
              key={`ol-${blockIdx}`}
              className="list-decimal space-y-1 pl-5 marker:font-semibold marker:text-[#BE185D]"
            >
              {block.items.map((item, itemIdx) => (
                <li key={`ol-${blockIdx}-${itemIdx}`}>
                  {renderInlineFormatting(item, `ol-${blockIdx}-${itemIdx}`)}
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={`p-${blockIdx}`}>
            {block.lines.map((line, lineIdx) => (
              <span key={`p-${blockIdx}-${lineIdx}`}>
                {lineIdx > 0 ? <br /> : null}
                {renderInlineFormatting(line, `p-${blockIdx}-${lineIdx}`)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
