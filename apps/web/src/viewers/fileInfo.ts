import {viewerKindFor} from '../contracts/viewer.ts';
import {officeFormatFor} from '../contracts/office.ts';
import type { IconName } from '../components/Icon.tsx';
import { loadCatalog, t } from '../i18n';

void loadCatalog('mail');

const EXECUTABLE = new Set('exe dll com scr msi msp bat cmd ps1 psm1 vbs vbe js jse wsf wsh hta lnk url desktop app dmg pkg deb rpm sh bash jar apk iso img reg chm cpl pif gadget msc msix msixbundle appx appxbundle vb sct ocx sys drv inf scf iqy slk xll'.split(' '));
const MACRO = new Set('docm dotm xlsm xltm xlam xlsb pptm potm ppam ppsm sldm'.split(' '));
const FORMATS = {
  document: { pdf: 'PDF', xml: 'XML', html: 'HTML', htm: 'HTML', doc: 'Word', docx: 'Word' },
  text: { md: 'Markdown', odt: 'OpenDocument' },
  workbook: { xls: 'Excel', xlsx: 'Excel' },
  spreadsheet: { ods: 'OpenDocument' },
  presentation: { ppt: 'PowerPoint', pptx: 'PowerPoint', odp: 'OpenDocument' },
  archive: { zip: 'ZIP', '7z': '7-Zip', rar: 'RAR', tar: 'TAR', gz: 'Gzip', bz2: 'Bzip2', xz: 'XZ' },
  image: { png: 'PNG', jpg: 'JPEG', jpeg: 'JPEG', gif: 'GIF', webp: 'WebP', avif: 'AVIF', heic: 'HEIC', svg: 'SVG', tif: 'TIFF', tiff: 'TIFF' },
  audio: { mp3: 'MP3', wav: 'WAVE', opus: 'Opus', flac: 'FLAC', m4a: 'MPEG-4', aac: 'AAC' },
  video: { mp4: 'MPEG-4', webm: 'WebM', mov: 'QuickTime', avi: 'AVI', mkv: 'Matroska' },
};
const formats = new Map(Object.entries(FORMATS).flatMap(([kind, entries]) =>
  Object.entries(entries).map(([extension, format]) => [extension, { kind, format }] as const)));
const FILE_TYPES = new Map([
  ['txt', 'mail-file-type-plain'], ['csv', 'mail-file-type-csv'], ['tsv', 'mail-file-type-tsv'],
  ['json', 'mail-file-type-json'], ['log', 'mail-file-type-log'], ['eml', 'mail-file-type-email'],
  ['msg', 'mail-file-type-outlook'], ['dat', 'mail-file-type-data'], ['ics', 'mail-file-type-calendar'],
  ['vcf', 'mail-file-type-contact'], ['rtf', 'mail-file-type-rich'], ['ico', 'mail-file-type-icon'],
  ['ogg', 'mail-file-type-ogg'], ['bmp', 'mail-file-type-bitmap'],
]);

function describeFile(extension: string): string {
  const entry = formats.get(extension);
  if (entry) return t(`mail-file-type-${entry.kind}`, { format: entry.format });
  return t(FILE_TYPES.get(extension) ?? (EXECUTABLE.has(extension) ? 'mail-file-type-executable'
    : MACRO.has(extension) ? 'mail-file-type-macro' : 'common-attach-column-name'));
}
export type FileWarning = 'executable' | 'macro' | 'disguisedName' | 'typeMismatch' | 'activeDocument';
export function inspectFile(name: string, mime: string, header = new Uint8Array()): { extension: string; description: string; detected: string | null; icon: IconName; warnings: FileWarning[]; blockPreview: boolean } {
  const extension = name.trim().split('.').length > 1 ? name.trim().split('.').pop()!.toLowerCase() : '';
  const normalized = mime.toLowerCase().split(';')[0]!.trim();
  const prefix = (...bytes: number[]): boolean => bytes.every((byte, i) => header[i] === byte);
  let detected: string | null = null;
  if (prefix(0x4d, 0x5a) || prefix(0x7f, 0x45, 0x4c, 0x46)) detected = 'application/x-executable';
  else if (prefix(0x25, 0x50, 0x44, 0x46, 0x2d)) detected = 'application/pdf';
  else if (prefix(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) detected = 'image/png';
  else if (prefix(0xff, 0xd8, 0xff)) detected = 'image/jpeg';
  else if (prefix(0x47, 0x49, 0x46, 0x38)) detected = 'image/gif';
  else if (prefix(0x50, 0x4b, 0x03, 0x04)) detected = 'application/zip';
  const warnings: FileWarning[] = [];
  if (EXECUTABLE.has(extension) || detected === 'application/x-executable') warnings.push('executable');
  if (MACRO.has(extension)) warnings.push('macro');
  if (/[\u202a-\u202e\u2066-\u2069]/u.test(name) || /\.(?:pdf|txt|docx?|xlsx?|jpe?g|png)\s*\.[^.]+$/i.test(name)) warnings.push('disguisedName');
  const zipDocument = !!officeFormatFor(mime,name) || /^(?:docx|xlsx|pptx|odt|ods|odp)$/.test(extension) || MACRO.has(extension);
  if (detected && normalized && normalized !== 'application/octet-stream' && detected !== normalized && !(detected === 'application/zip' && zipDocument)) warnings.push('typeMismatch');
  if (['html', 'htm', 'svg'].includes(extension)) warnings.push('activeDocument');
  const icon: IconName = normalized.startsWith('image/') ? 'image' : normalized.startsWith('audio/') ? 'fileAudio' : normalized.startsWith('video/') ? 'fileVideo' : extension === 'pdf' ? 'filePdf' : /^(?:zip|7z|rar|tar|gz|bz2|xz)$/.test(extension) ? 'archive' : /^(?:json|xml|html|htm|md|js|css|yaml|yml)$/.test(extension) ? 'fileCode' : ['eml', 'msg'].includes(extension) ? 'mail' : 'file';
  return { extension, get description() { return describeFile(extension); }, detected, icon, warnings, blockPreview: (warnings.includes('executable')&&viewerKindFor(mime,name)!=='code'||detected==='application/x-executable') || warnings.includes('typeMismatch') };
}
