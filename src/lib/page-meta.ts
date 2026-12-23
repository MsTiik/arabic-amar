import type { Metadata } from "next";

/**
 * A page's title, its own description and its one true address. Search engines
 * and link previews show the description; previews reuse it automatically.
 */
export function pageMeta(path: string, title: string, description: string): Metadata {
  return { title, description, alternates: { canonical: path } };
}
