/** Link previews (WhatsApp, Instagram) only accept full addresses. */
export const absoluteUrl = (path: string, base: string) => new URL(path, base).href
