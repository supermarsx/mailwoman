//! The Exchange ActiveSync subset of WBXML as specified by MS-ASWBXML §2.
//! Command schemas interpret the numeric code pages and tags after decoding.

use std::fmt;

const HEADER: [u8; 4] = [0x03, 0x01, 0x6a, 0x00];
const SWITCH_PAGE: u8 = 0x00;
const END: u8 = 0x01;
const STR_I: u8 = 0x03;
const OPAQUE: u8 = 0xc3;
const HAS_CONTENT: u8 = 0x40;
const LOWEST_TAG: u8 = 0x05;
const HIGHEST_TAG: u8 = 0x3f;
const HIGHEST_PAGE: u8 = 25;

/// Maximum encoded document size in bytes. HTTP handlers can impose tighter limits.
pub const MAX_DOCUMENT_BYTES: usize = 50_000_000;
const MAX_DEPTH: usize = 64;
const MAX_NODES: usize = 65_536;

#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Element {
    pub page: u8,
    /// Code page token without content or attribute flags.
    pub tag: u8,
    pub content: Vec<Content>,
}

impl Element {
    pub fn new(page: u8, tag: u8, content: Vec<Content>) -> Self {
        Self { page, tag, content }
    }

    /// Finds the first direct child with the given page and tag.
    pub fn child(&self, page: u8, tag: u8) -> Option<&Element> {
        self.content.iter().find_map(|content| match content {
            Content::Element(child) if child.page == page && child.tag == tag => Some(child),
            _ => None,
        })
    }

    /// Returns the value of an element containing a single inline string.
    pub fn text(&self) -> Option<&str> {
        match self.content.as_slice() {
            [Content::Text(text)] => Some(text),
            _ => None,
        }
    }
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub enum Content {
    Element(Element),
    Text(String),
    Opaque(Vec<u8>),
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Error {
    InvalidHeader,
    UnexpectedEnd,
    InvalidInteger,
    UnsupportedToken(u8),
    UnsupportedPage(u8),
    InvalidText,
    TrailingData,
    LimitExceeded,
}

impl fmt::Display for Error {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::InvalidHeader => formatter.write_str("invalid ActiveSync WBXML header"),
            Self::UnexpectedEnd => formatter.write_str("incomplete ActiveSync WBXML document"),
            Self::InvalidInteger => formatter.write_str("invalid WBXML multibyte integer"),
            Self::UnsupportedToken(token) => {
                write!(formatter, "unsupported WBXML token {token:#04x}")
            }
            Self::UnsupportedPage(page) => write!(formatter, "unsupported WBXML code page {page}"),
            Self::InvalidText => formatter.write_str("invalid WBXML inline text"),
            Self::TrailingData => formatter.write_str("data after the WBXML root element"),
            Self::LimitExceeded => formatter.write_str("ActiveSync WBXML document limit exceeded"),
        }
    }
}

impl std::error::Error for Error {}

/// Decodes a single document with WBXML 1.2 or 1.3 framing, UTF-8 text, and
/// no string table. Command-specific handling of empty HTTP bodies belongs
/// to the calling transport.
pub fn decode(bytes: &[u8]) -> Result<Element, Error> {
    if bytes.len() > MAX_DOCUMENT_BYTES {
        return Err(Error::LimitExceeded);
    }
    let mut decoder = Decoder {
        remaining: bytes,
        page: 0,
        nodes: 0,
    };
    if !matches!(decoder.byte()?, 0x02 | 0x03)
        || decoder.integer()? != 1
        || decoder.integer()? != 106
        || decoder.integer()? != 0
    {
        return Err(Error::InvalidHeader);
    }
    let token = decoder.token()?;
    let root = decoder.element(token, 1)?;
    if !decoder.remaining.is_empty() {
        return Err(Error::TrailingData);
    }
    Ok(root)
}

/// Encodes a document using WBXML 1.3 framing, as in the ActiveSync examples.
/// The result has one root and deterministic namespace transitions.
pub fn encode(root: &Element) -> Result<Vec<u8>, Error> {
    let mut encoder = Encoder {
        bytes: HEADER.to_vec(),
        page: 0,
        nodes: 0,
    };
    encoder.element(root, 1)?;
    Ok(encoder.bytes)
}

fn check_page(page: u8) -> Result<(), Error> {
    if page > HIGHEST_PAGE {
        return Err(Error::UnsupportedPage(page));
    }
    Ok(())
}

fn count_node(nodes: &mut usize) -> Result<(), Error> {
    if *nodes == MAX_NODES {
        return Err(Error::LimitExceeded);
    }
    *nodes += 1;
    Ok(())
}

struct Decoder<'a> {
    remaining: &'a [u8],
    page: u8,
    nodes: usize,
}

impl<'a> Decoder<'a> {
    fn take(&mut self, length: usize) -> Result<&'a [u8], Error> {
        let (bytes, remaining) = self
            .remaining
            .split_at_checked(length)
            .ok_or(Error::UnexpectedEnd)?;
        self.remaining = remaining;
        Ok(bytes)
    }

    fn byte(&mut self) -> Result<u8, Error> {
        Ok(self.take(1)?[0])
    }

    fn integer(&mut self) -> Result<u32, Error> {
        let mut value = 0u32;
        for index in 0..5 {
            let byte = self.byte()?;
            if index == 0 && byte == 0x80 {
                return Err(Error::InvalidInteger);
            }
            value = value
                .checked_mul(128)
                .and_then(|value| value.checked_add(u32::from(byte & 0x7f)))
                .ok_or(Error::InvalidInteger)?;
            if byte & 0x80 == 0 {
                return Ok(value);
            }
        }
        Err(Error::InvalidInteger)
    }

    fn token(&mut self) -> Result<u8, Error> {
        let mut token = self.byte()?;
        while token == SWITCH_PAGE {
            self.page = self.byte()?;
            check_page(self.page)?;
            token = self.byte()?;
        }
        Ok(token)
    }

    fn inline_text(&mut self) -> Result<String, Error> {
        let length = self
            .remaining
            .iter()
            .position(|byte| *byte == 0)
            .ok_or(Error::UnexpectedEnd)?;
        let bytes = self.take(length + 1)?;
        let text = std::str::from_utf8(&bytes[..length]).map_err(|_| Error::InvalidText)?;
        Ok(text.to_owned())
    }

    fn element(&mut self, token: u8, depth: usize) -> Result<Element, Error> {
        let tag = token & !HAS_CONTENT;
        if !(LOWEST_TAG..=HIGHEST_TAG).contains(&tag) {
            return Err(Error::UnsupportedToken(token));
        }
        if depth > MAX_DEPTH {
            return Err(Error::LimitExceeded);
        }
        count_node(&mut self.nodes)?;

        let mut element = Element::new(self.page, tag, Vec::new());
        if token & HAS_CONTENT != 0 {
            loop {
                let part = match self.token()? {
                    END => break,
                    STR_I => {
                        count_node(&mut self.nodes)?;
                        Content::Text(self.inline_text()?)
                    }
                    OPAQUE => {
                        count_node(&mut self.nodes)?;
                        let length = self.integer()? as usize;
                        Content::Opaque(self.take(length)?.to_vec())
                    }
                    child => Content::Element(self.element(child, depth + 1)?),
                };
                element.content.push(part);
            }
        }
        Ok(element)
    }
}

struct Encoder {
    bytes: Vec<u8>,
    page: u8,
    nodes: usize,
}

impl Encoder {
    fn append(&mut self, bytes: &[u8]) -> Result<(), Error> {
        if bytes.len() > MAX_DOCUMENT_BYTES - self.bytes.len() {
            return Err(Error::LimitExceeded);
        }
        self.bytes.extend_from_slice(bytes);
        Ok(())
    }

    fn opaque(&mut self, bytes: &[u8]) -> Result<(), Error> {
        if bytes.len() > MAX_DOCUMENT_BYTES {
            return Err(Error::LimitExceeded);
        }
        let mut value = bytes.len() as u32;
        let mut length = [0u8; 5];
        let mut start = length.len() - 1;
        length[start] = (value & 0x7f) as u8;
        while value >= 128 {
            value >>= 7;
            start -= 1;
            length[start] = (value & 0x7f) as u8 | 0x80;
        }
        self.append(&[OPAQUE])?;
        self.append(&length[start..])?;
        self.append(bytes)
    }

    fn element(&mut self, element: &Element, depth: usize) -> Result<(), Error> {
        check_page(element.page)?;
        if !(LOWEST_TAG..=HIGHEST_TAG).contains(&element.tag) {
            return Err(Error::UnsupportedToken(element.tag));
        }
        if depth > MAX_DEPTH {
            return Err(Error::LimitExceeded);
        }
        count_node(&mut self.nodes)?;
        if self.page != element.page {
            self.append(&[SWITCH_PAGE, element.page])?;
            self.page = element.page;
        }
        if element.content.is_empty() {
            return self.append(&[element.tag]);
        }
        self.append(&[element.tag | HAS_CONTENT])?;
        for content in &element.content {
            match content {
                Content::Element(child) => self.element(child, depth + 1)?,
                Content::Text(text) => {
                    count_node(&mut self.nodes)?;
                    if text.as_bytes().contains(&0) {
                        return Err(Error::InvalidText);
                    }
                    self.append(&[STR_I])?;
                    self.append(text.as_bytes())?;
                    self.append(&[0])?;
                }
                Content::Opaque(bytes) => {
                    count_node(&mut self.nodes)?;
                    self.opaque(bytes)?;
                }
            }
        }
        self.append(&[END])
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn folder_sync_bootstrap_matches_wire_bytes() {
        let root = Element::new(
            7,
            0x16,
            vec![Content::Element(Element::new(
                7,
                0x12,
                vec![Content::Text("0".to_owned())],
            ))],
        );
        let wire = [3, 1, 106, 0, 0, 7, 0x56, 0x52, 3, b'0', 0, 1, 1];
        assert_eq!(encode(&root).unwrap(), wire);
        assert_eq!(
            decode(&wire).unwrap().child(7, 0x12).unwrap().text(),
            Some("0")
        );
    }

    #[test]
    fn code_page_switches_remain_in_force_after_closing_elements() {
        let wire = [
            3, 1, 106, 0, 0x45, 0, 17, 0x46, 3, b'1', 0, 1, 7, 0, 0, 0x0d, 1,
        ];
        let root = decode(&wire).unwrap();
        assert_eq!(root.child(17, 0x06).unwrap().text(), Some("1"));
        assert!(root.child(17, 0x07).is_some());
        assert!(root.child(0, 0x0d).is_some());
        assert_eq!(encode(&root).unwrap(), wire);
    }

    #[test]
    fn preserves_unicode_and_binary_with_multibyte_lengths() {
        let payload = vec![0xc3; 385];
        let root = Element::new(
            21,
            0x05,
            vec![
                Content::Text("Olá, 世界".to_owned()),
                Content::Opaque(payload.clone()),
            ],
        );
        let wire = encode(&root).unwrap();
        assert!(wire.windows(3).any(|window| window == [OPAQUE, 0x83, 0x01]));
        assert_eq!(decode(&wire).unwrap(), root);
        assert_eq!(decode(&[&[2][..], &wire[1..]].concat()).unwrap(), root);
    }

    #[test]
    fn rejects_invalid_frames_and_unsupported_wbxml_features() {
        for (wire, error) in [
            (&[0, 1, 106, 0, 5][..], Error::InvalidHeader),
            (&[3, 1, 106, 1, 0, 5][..], Error::InvalidHeader),
            (&[3, 1, 106, 0][..], Error::UnexpectedEnd),
            (&[3, 1, 106, 0, 0x85][..], Error::UnsupportedToken(0x85)),
            (
                &[3, 1, 106, 0, 0x45, 2, 0xff, 1][..],
                Error::UnsupportedToken(2),
            ),
            (&[3, 1, 106, 0, 0, 26, 5][..], Error::UnsupportedPage(26)),
            (&[3, 1, 106, 0, 0x45, 3, 0xff, 0, 1][..], Error::InvalidText),
            (&[3, 1, 106, 0, 0x45, 3, b'x', 0][..], Error::UnexpectedEnd),
            (
                &[3, 1, 106, 0, 0x45, OPAQUE, 128, 0, 1][..],
                Error::InvalidInteger,
            ),
            (
                &[3, 1, 106, 0, 0x45, OPAQUE, 144, 128, 128, 128, 0, 1][..],
                Error::InvalidInteger,
            ),
            (
                &[3, 1, 106, 0, 0x45, OPAQUE, 127, 1][..],
                Error::UnexpectedEnd,
            ),
            (&[3, 1, 106, 0, 5, 5][..], Error::TrailingData),
        ] {
            assert_eq!(decode(wire), Err(error), "{wire:?}");
        }
        let root = Element::new(0, 5, vec![Content::Text("embedded\0null".to_owned())]);
        assert_eq!(encode(&root), Err(Error::InvalidText));
    }

    #[test]
    fn bounds_tree_depth_and_node_count_in_both_directions() {
        let mut wire = HEADER.to_vec();
        wire.extend(std::iter::repeat_n(0x45, MAX_DEPTH + 1));
        assert_eq!(decode(&wire), Err(Error::LimitExceeded));
        let root = (0..MAX_DEPTH).fold(Element::new(0, 5, Vec::new()), |child, _| {
            Element::new(0, 5, vec![Content::Element(child)])
        });
        assert_eq!(encode(&root), Err(Error::LimitExceeded));

        let mut wire = HEADER.to_vec();
        wire.push(0x45);
        wire.extend(std::iter::repeat_n(5, MAX_NODES));
        wire.push(1);
        assert_eq!(decode(&wire), Err(Error::LimitExceeded));
        let child = Content::Element(Element::new(0, 5, Vec::new()));
        assert_eq!(
            encode(&Element::new(0, 5, vec![child; MAX_NODES])),
            Err(Error::LimitExceeded)
        );
    }
}
