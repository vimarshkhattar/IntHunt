import { Fragment, type ReactNode } from "react";

/**
 * The model replies in light markdown. Rendering it with a real parser would be
 * overkill, so this handles the four things it actually emits: bold, inline
 * code, bullet lists and numbered lists.
 */
function inline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = pattern.exec(text))) {
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index));
    const token = match[0];
    const key = `${keyPrefix}-i${index++}`;
    if (token.startsWith("**")) {
      nodes.push(<strong key={key}>{token.slice(2, -2)}</strong>);
    } else {
      nodes.push(<code key={key}>{token.slice(1, -1)}</code>);
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

export function RichText({ content }: { content: string }) {
  const lines = content.replace(/\r/g, "").split("\n");
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  let listKind: "ul" | "ol" | null = null;

  const flushList = () => {
    if (!listKind || !listItems.length) return;
    const ListTag = listKind;
    const key = `list-${blocks.length}`;
    blocks.push(
      <ListTag key={key}>
        {listItems.map((item, index) => (
          <li key={`${key}-${index}`}>{inline(item, `${key}-${index}`)}</li>
        ))}
      </ListTag>,
    );
    listItems = [];
    listKind = null;
  };

  lines.forEach((rawLine, lineIndex) => {
    const line = rawLine.trim();

    if (!line) {
      flushList();
      return;
    }

    const bullet = line.match(/^[-*•]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);

    if (bullet) {
      if (listKind !== "ul") flushList();
      listKind = "ul";
      listItems.push(bullet[1]);
      return;
    }

    if (numbered) {
      if (listKind !== "ol") flushList();
      listKind = "ol";
      listItems.push(numbered[1]);
      return;
    }

    flushList();

    const heading = line.match(/^#{1,4}\s+(.*)$/);
    if (heading) {
      blocks.push(
        <p key={`h-${lineIndex}`} className="mt-3 font-medium text-fg first:mt-0">
          {inline(heading[1], `h-${lineIndex}`)}
        </p>,
      );
      return;
    }

    blocks.push(<p key={`p-${lineIndex}`}>{inline(line, `p-${lineIndex}`)}</p>);
  });

  flushList();

  return <div className="prose-chat">{blocks.map((block, index) => <Fragment key={index}>{block}</Fragment>)}</div>;
}
