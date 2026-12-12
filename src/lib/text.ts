/** The text with `backtick` markers removed, for labels read by assistive tech. */
export function plainText(text: string): string {
  return text.replace(/`([^`]+)`/g, '$1')
}
