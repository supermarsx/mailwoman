// Byte budgets must account for UTF-8. ASCII JSON already has the right
// length, so avoid allocating a second copy of an entire message.
const utf8 = new TextEncoder();
// eslint-disable-next-line no-control-regex -- matching control characters is the point of this check
const nonAscii = /[^\u0000-\u007f]/;
export const byteLength = (value: string) => nonAscii.test(value) ? utf8.encode(value).byteLength : value.length;
