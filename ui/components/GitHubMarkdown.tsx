"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import type { Components } from "react-markdown";

const githubSanitizeSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    source: [...(defaultSchema.attributes?.source || []), "media", "type"],
    code: [
      ...(defaultSchema.attributes?.code || []),
      ["className", /^language-./, "hljs"],
    ],
    span: [...(defaultSchema.attributes?.span || []), "className"],
    div: [...(defaultSchema.attributes?.div || []), "align", "dir"],
    p: [...(defaultSchema.attributes?.p || []), "align", "dir"],
    h1: [...(defaultSchema.attributes?.h1 || []), "align"],
    h2: [...(defaultSchema.attributes?.h2 || []), "align"],
    h3: [...(defaultSchema.attributes?.h3 || []), "align"],
    h4: [...(defaultSchema.attributes?.h4 || []), "align"],
    h5: [...(defaultSchema.attributes?.h5 || []), "align"],
    h6: [...(defaultSchema.attributes?.h6 || []), "align"],
    td: [...(defaultSchema.attributes?.td || []), "align", "valign", "width"],
    th: [...(defaultSchema.attributes?.th || []), "align", "valign", "width"],
    img: [
      ...(defaultSchema.attributes?.img || []),
      "align",
      "width",
      "height",
      "alt",
      "title",
    ],
  },
};

const markdownComponents: Components = {
  a: ({ href, children, ...props }) => {
    const isAnchor = typeof href === "string" && href.startsWith("#");
    return (
      <a
        href={href}
        {...(isAnchor
          ? {}
          : { target: "_blank", rel: "noopener noreferrer" })}
        {...props}
      >
        {children}
      </a>
    );
  },
};

interface GitHubMarkdownProps {
  content: string;
}

export default function GitHubMarkdown({ content }: GitHubMarkdownProps) {
  if (!content || !content.trim()) {
    return (
      <div className="py-6 text-center text-xs text-zinc-400 italic">
        No markdown documentation provided for this repository.
      </div>
    );
  }

  return (
    <div className="markdown-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, [rehypeSanitize, githubSanitizeSchema]]}
        components={markdownComponents}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
