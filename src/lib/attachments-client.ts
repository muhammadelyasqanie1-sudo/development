export const ATTACHMENT_ACCEPT = ".png,.jpg,.jpeg,.webp,.pdf,.txt";
export const ATTACHMENT_ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp", "application/pdf", "text/plain"];
export const ATTACHMENT_MAX_BYTES = 2 * 1024 * 1024;

export type ClientAttachment = { filename: string; mimeType: string; sizeBytes: number; dataBase64: string };

export function validateAttachmentFile(file: File): string | null { if (file.size > ATTACHMENT_MAX_BYTES) return "Attachments must be 2 MB or smaller."; if (file.size === 0) return "The selected file is empty."; if (!ATTACHMENT_ALLOWED_TYPES.includes(file.type)) return "Use a PNG, JPEG, WebP, PDF, or TXT file."; if (!/^[A-Za-z0-9._ ()\-]+$/.test(file.name)) return "Rename the file with letters, numbers, dots, dashes, underscores, or spaces only."; return null; }

export async function fileToAttachment(file: File): Promise<{ ok: true; attachment: ClientAttachment } | { ok: false; message: string }> { const problem = validateAttachmentFile(file); if (problem) return { ok: false, message: problem }; try { const bytes = new Uint8Array(await file.arrayBuffer()); let binary = ""; const chunk = 0x8000; for (let index = 0; index < bytes.length; index += chunk) { binary += String.fromCharCode(...bytes.subarray(index, index + chunk)); } return { ok: true, attachment: { filename: file.name, mimeType: file.type, sizeBytes: bytes.length, dataBase64: btoa(binary) } }; } catch { return { ok: false, message: "The file could not be read. Try selecting it again." }; } }

export function formatBytes(bytes: number): string { if (bytes < 1024) return `${bytes} B`; if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`; return `${(bytes / (1024 * 1024)).toFixed(2)} MB`; }
