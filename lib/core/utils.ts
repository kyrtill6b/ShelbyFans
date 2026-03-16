import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date): string {
  const d = new Date(date)
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - d.getTime()) / 1000)

  if (diffInSeconds < 60) {
    return `${diffInSeconds}s ago`
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60)
  if (diffInMinutes < 60) {
    return `${diffInMinutes}m ago`
  }

  const diffInHours = Math.floor(diffInMinutes / 60)
  if (diffInHours < 24) {
    return `${diffInHours}h ago`
  }

  const diffInDays = Math.floor(diffInHours / 24)
  if (diffInDays < 7) {
    return `${diffInDays}d ago`
  }

  return d.toLocaleDateString()
}

export function truncateAddress(address: string, length: number = 6): string {
  if (address.length <= length * 2) return address
  return `${address.slice(0, length)}...${address.slice(-length)}`
}

/**
 * Normalize user-supplied text before it is written to the database.
 *
 * Why: If the PostgreSQL connection's client_encoding is misconfigured as
 * WIN1252 instead of UTF8, multi-byte Unicode characters (arrows, em-dashes,
 * smart quotes, emoji…) cause a hard insert error.  NFC normalization
 * de-duplicates combining characters and produces the most compact valid
 * UTF-8 representation, giving PostgREST the best chance of encoding the
 * text correctly even under a misconfigured client_encoding.
 *
 * Characters are preserved as-is; nothing is stripped.
 */
export function normalizeText(text: string): string {
  return text.normalize('NFC')
}
