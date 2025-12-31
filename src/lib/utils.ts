import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Splits a large text into smaller, overlapping chunks.
 * @param text The full text to be chunked.
 * @param chunkSize The maximum size of each chunk (in characters).
 * @param chunkOverlap The number of characters to overlap between chunks.
 * @returns An array of text chunks.
 */
export function chunkText(
  text: string,
  chunkSize: number = 4000,
  chunkOverlap: number = 500
): string[] {
  if (text.length <= chunkSize) {
    return [text];
  }

  const chunks: string[] = [];
  let i = 0;
  while (i < text.length) {
    const end = Math.min(i + chunkSize, text.length);
    chunks.push(text.slice(i, end));
    i += chunkSize - chunkOverlap;
    if (i + chunkOverlap >= text.length) {
        i = text.length;
    }
  }
  return chunks;
}
