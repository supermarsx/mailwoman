use super::*;
fn doc(id: &str, account: &str, from: &[&str], to: &[&str], cc: &[&str]) -> IndexDoc {
    IndexDoc {
        stable_id: id.into(),
        account_id: account.into(),
        mailbox_id: "inbox".into(),
        from: "Pretend name@display.test".into(),
        address_version: 1,
        from_addresses: from.iter().map(|s| s.to_string()).collect(),
        to_addresses: to.iter().map(|s| s.to_string()).collect(),
        cc_addresses: cc.iter().map(|s| s.to_string()).collect(),
        ..Default::default()
    }
}
fn ids(index: &Index, text: &str) -> Vec<String> {
    let mut ids = index.search(&parse_query(text).unwrap(), 100).unwrap();
    ids.sort();
    ids
}
#[test]
fn address_glob_matches_parsed_full_addresses_without_crossing_fields() {
    let index = Index::open_in_ram().unwrap();
    index
        .upsert_batch(&[
            doc(
                "from",
                "a",
                &["Other@else.test", "Person+Tag@NAME.Example.test"],
                &[],
                &[],
            ),
            doc("to", "a", &[], &["recipient@name.example.test"], &[]),
            doc("cc", "a", &[], &[], &["copy@name.example.test"]),
            doc("display", "a", &["person@else.test"], &[], &[]),
            doc("foreign", "b", &["other@name.example.test"], &[], &[]),
        ])
        .unwrap();
    assert_eq!(ids(&index, "from:*@*name*"), ["foreign", "from"]);
    assert_eq!(ids(&index, "to:*@*NAME*"), ["to"]);
    assert_eq!(ids(&index, "cc:*@*name*"), ["cc"]);
    assert_eq!(ids(&index, "*@*name*"), ["cc", "foreign", "from", "to"]);
    assert!(ids(&index, "from:*@display.test").is_empty());
    assert_eq!(ids(&index, "from:person+tag@name.*"), ["from"]);
    let query = parse_query("*@*name*").unwrap();
    let query = SearchQuery {
        expr: Expr::And(vec![Expr::Clause(Clause::Account("a".into())), query.expr]),
        ..query
    };
    assert_eq!(index.search(&query, 100).unwrap().len(), 3);
    assert_eq!(wildcard_pattern("***@**NAME**"), ".*\\@.*name.*");
    assert!(matches!(
        parse_query("»@»name»").unwrap().expr,
        Expr::Clause(Clause::Text { .. })
    ));
    assert_eq!(wildcard_pattern("»name»"), "\\»name\\»");
    assert!(!wildcard_pattern(r"person\»*@name.test").starts_with("person.*"));
    assert!(matches!(
        parse_query(r#"from:"*@*name*""#).unwrap().expr,
        Expr::Clause(Clause::Text { phrase: true, .. })
    ));
    assert!(matches!(
        parse_query(r"from:\»@\»name\»").unwrap().expr,
        Expr::Clause(Clause::Text { .. })
    ));
}
#[test]
fn address_glob_compatible_schemas_preserve_existing_body_terms() {
    for sealed in [false, true] {
        for extra in [false, true] {
            let dir = std::env::temp_dir().join(format!(
                "mw-preserve-{}",
                std::time::SystemTime::now()
                    .duration_since(std::time::UNIX_EPOCH)
                    .unwrap()
                    .as_nanos()
            ));
            std::fs::create_dir_all(&dir).unwrap();
            let (base, _) = build_schema();
            let mut builder = Schema::builder();
            for (_, entry) in base.fields() {
                builder.add_field(entry.clone());
            }
            if extra {
                for name in ["from_address_glob", "to_address_glob", "cc_address_glob"] {
                    builder.add_text_field(name, STRING);
                }
            }
            {
                let old = TantivyIndex::create_in_dir(&dir, builder.build()).unwrap();
                let mut writer: IndexWriter = old.writer(15_000_000).unwrap();
                let mut row = TantivyDocument::default();
                let olddoc = IndexDoc {
                    stable_id: "old".into(),
                    account_id: "a".into(),
                    subject: "retainedsubject".into(),
                    body: "retainedbody".into(),
                    ..Default::default()
                };
                for (name, value) in [
                    ("stable_id", "old"),
                    ("account_id", "a"),
                    ("subject", "retainedsubject"),
                    ("body", "retainedbody"),
                ] {
                    row.add_text(old.schema().get_field(name).unwrap(), value);
                }
                row.add_text(
                    old.schema().get_field("doc_json").unwrap(),
                    serde_json::to_string(&olddoc).unwrap(),
                );
                writer.add_document(row).unwrap();
                writer.commit().unwrap();
            }
            let key = mw_store::ServerKey::generate();
            let index = if sealed {
                Index::open_sealed(&dir, key.clone())
            } else {
                Index::open(&dir)
            }
            .unwrap();
            assert_eq!(index.num_docs(), 1);
            assert_eq!(ids(&index, "retainedbody"), ["old"]);
            assert_eq!(ids(&index, "subject:retainedsubject"), ["old"]);
            assert_eq!(index.account_address_doc_count("a").unwrap(), 0);
            assert_eq!(
                index.fetch_doc("old").unwrap().unwrap().body,
                "retainedbody"
            );
            drop(index);
            let index = if sealed {
                Index::open_sealed(&dir, key)
            } else {
                Index::open(&dir)
            }
            .unwrap();
            assert_eq!(ids(&index, "retainedbody"), ["old"]);
            drop(index);
            std::fs::remove_dir_all(dir).unwrap();
        }
    }
}
#[test]
fn address_glob_marker_and_terms_cannot_be_injected_by_keywords() {
    let index = Index::open_in_ram().unwrap();
    let mut value = doc("spoof", "a", &[], &[], &[]);
    value.address_version = 0;
    value.keywords = vec![
        "$mw:address:v1".into(),
        "$mw:address:from:fake@name.test".into(),
    ];
    index.upsert(&value).unwrap();
    assert_eq!(index.account_address_doc_count("a").unwrap(), 0);
    assert!(ids(&index, "from:*@*name*").is_empty());
}
#[test]
fn address_glob_compatibility_refuses_interleaved_or_reordered_extra_fields() {
    let (base, _) = build_schema();
    let mut interleaved = Schema::builder();
    interleaved.add_text_field("from_address_glob", STRING);
    for (_, entry) in base.fields() {
        interleaved.add_field(entry.clone());
    }
    interleaved.add_text_field("to_address_glob", STRING);
    interleaved.add_text_field("cc_address_glob", STRING);
    assert!(!compatible_address_schema(&interleaved.build(), &base));
}
