use mw_search::{Index, IndexDoc, MimeMetadataQuery, parse_query};

#[test]
fn metadata_operators_query_bounded_terms_without_treating_keywords_as_headers() {
    let index = Index::open_in_ram().unwrap();
    let terms = [
        MimeMetadataQuery::Bcc("Hidden@example.org".into()),
        MimeMetadataQuery::DeliveredTo("alias@example.org".into()),
        MimeMetadataQuery::MessageId("message.7@example.org".into()),
        MimeMetadataQuery::Header {
            name: "X-Test".into(),
            value: None,
        },
        MimeMetadataQuery::Header {
            name: "X-Test".into(),
            value: Some("two\r\n words: yes".into()),
        },
        MimeMetadataQuery::Document,
        MimeMetadataQuery::InlineImage,
        MimeMetadataQuery::Encrypted,
    ];
    index
        .upsert_batch(&[
            IndexDoc {
                stable_id: "match".into(),
                mime_search: Some(terms.iter().filter_map(MimeMetadataQuery::term).collect()),
                ..Default::default()
            },
            IndexDoc {
                stable_id: "other".into(),
                keywords: vec!["$mw:mime:header:x-test".into(), "$mw:mime:v1".into()],
                ..Default::default()
            },
        ])
        .unwrap();
    for query in [
        "bcc:<hidden@example.org>",
        "deliveredto:ALIAS@example.org",
        "rfc822msgid:<message.7@example.org>",
        "header:x-test",
        "header:X-TEST:\"two words: yes\"",
        "header:\"X-Test:two words: yes\"",
        "has:images has:document label:encryptedmail",
    ] {
        assert_eq!(
            index.search(&parse_query(query).unwrap(), 10).unwrap(),
            ["match"],
            "{query}"
        );
    }
    for query in [
        "header:x-test:yes",
        "bcc:alias@example.org",
        "deliveredto:hidden@example.org",
        "rfc822msgid:message@example.org",
    ] {
        assert!(
            index
                .search(&parse_query(query).unwrap(), 10)
                .unwrap()
                .is_empty(),
            "{query}"
        );
    }
    assert_eq!(
        index
            .search(&parse_query("-header:x-test").unwrap(), 10)
            .unwrap(),
        ["other"]
    );
}
