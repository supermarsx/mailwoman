use super::*;
fn doc(id: &str, account: &str, from: &[&str], to: &[&str], cc: &[&str]) -> IndexDoc {
    IndexDoc {
        stable_id: id.into(),
        account_id: account.into(),
        mailbox_id: "inbox".into(),
        from: "Pretend name@display.test".into(),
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
fn address_glob_schema_upgrade_clears_old_plain_and_sealed_indexes_then_backfills() {
    for sealed in [false, true] {
        let dir = std::env::temp_dir().join(format!(
            "mw-address-glob-{}",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        std::fs::create_dir_all(&dir).unwrap();
        let (schema, _) = build_schema();
        let mut old = Schema::builder();
        for (_, field) in schema.fields() {
            if !field.name().ends_with("_address_glob") {
                old.add_field(field.clone());
            }
        }
        {
            let index = TantivyIndex::create_in_dir(&dir, old.build()).unwrap();
            let mut writer: IndexWriter = index.writer(15_000_000).unwrap();
            let mut row = TantivyDocument::default();
            row.add_text(index.schema().get_field("stable_id").unwrap(), "old");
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
        assert_eq!(index.num_docs(), 0);
        index
            .upsert(&doc("rebuilt", "a", &["person@name.test"], &[], &[]))
            .unwrap();
        assert_eq!(ids(&index, "from:*@*name*"), ["rebuilt"]);
        drop(index);
        let index = if sealed {
            Index::open_sealed(&dir, key)
        } else {
            Index::open(&dir)
        }
        .unwrap();
        assert_eq!(ids(&index, "*@*name*"), ["rebuilt"]);
        drop(index);
        std::fs::remove_dir_all(dir).unwrap();
    }
}
