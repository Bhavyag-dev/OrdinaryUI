import type { MDXComponents } from "mdx/types";
import Link from "next/link";

const components: MDXComponents = {
  a: ({ href = "#", children, ...props }) =>
    /\.(?:txt|md|json)$/.test(href) ? (
      <a href={href} {...props}>
        {children}
      </a>
    ) : (
      <Link
        href={href}
        data-preview={/^\/(components|backgrounds)\//.test(href) || undefined}
        {...props}
      >
        {children}
      </Link>
    ),
  pre: ({ children, ...props }) => (
    <pre {...props} tabIndex={0}>
      {children}
    </pre>
  ),
};

export function useMDXComponents(): MDXComponents {
  return components;
}
