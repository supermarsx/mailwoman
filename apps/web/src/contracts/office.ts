export type OfficeFormat = 'docx' | 'xlsx' | 'pptx';
export const OFFICE_MAX_BYTES = 16 * 1024 * 1024;

export function officeFormatFor(mime: string, name: string): OfficeFormat | undefined {
  switch (mime.toLowerCase().split(';')[0]?.trim()) {
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': return 'docx';
    case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': return 'xlsx';
    case 'application/vnd.openxmlformats-officedocument.presentationml.presentation': return 'pptx';
    case '': case 'application/octet-stream': case 'binary/octet-stream': case 'application/zip': {
      const extension = name.toLowerCase().split('.').pop();
      if (name.includes('.') && (extension === 'docx' || extension === 'xlsx' || extension === 'pptx')) return extension;
    }
  }
  return undefined;
}
