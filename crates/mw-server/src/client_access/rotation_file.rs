use std::{
    fs::{self, OpenOptions},
    io::{self, Write},
    path::{Path, PathBuf},
};

const PATH_ENV: &str = "MW_CLIENT_ACCESS_ROTATION_FILE";

fn absolute_file(path: &Path) -> bool {
    path.is_absolute() && path.file_name().is_some()
}

pub(super) fn configured_path() -> Option<PathBuf> {
    let path = PathBuf::from(std::env::var_os(PATH_ENV)?);
    absolute_file(&path).then_some(path)
}

pub(super) struct StagedFile {
    temporary: Option<PathBuf>,
    destination: PathBuf,
}

impl StagedFile {
    pub(super) fn publish(mut self) -> io::Result<()> {
        if let Some(temporary) = self.temporary.as_ref() {
            fs::rename(temporary, &self.destination)?;
            self.temporary = None;
        }
        #[cfg(unix)]
        if let Some(parent) = self.destination.parent() {
            fs::File::open(parent)?.sync_all()?;
        }
        Ok(())
    }
}

impl Drop for StagedFile {
    fn drop(&mut self) {
        if let Some(temporary) = self.temporary.take() {
            let _ = fs::remove_file(temporary);
        }
    }
}

pub(super) fn stage_url(path: &Path, url: &str) -> io::Result<StagedFile> {
    if !absolute_file(path) || url.is_empty() || url.contains(['\r', '\n', '\0']) {
        return Err(io::Error::new(
            io::ErrorKind::InvalidInput,
            "Invalid rotation file",
        ));
    }
    match fs::symlink_metadata(path) {
        Ok(metadata) if !metadata.file_type().is_file() => {
            return Err(io::Error::new(
                io::ErrorKind::InvalidInput,
                "Rotation destination must be a regular file",
            ));
        }
        Ok(_) => {}
        Err(error) if error.kind() == io::ErrorKind::NotFound => {}
        Err(error) => return Err(error),
    }
    let temporary = path.with_file_name(format!(".mailwoman-url-{}.tmp", uuid::Uuid::new_v4()));
    let mut options = OpenOptions::new();
    options.write(true).create_new(true);
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        options.mode(0o600);
    }
    let mut file = options.open(&temporary)?;
    let staged = StagedFile {
        temporary: Some(temporary),
        destination: path.to_owned(),
    };
    let result = writeln!(file, "{url}").and_then(|()| file.sync_all());
    drop(file);
    result?;
    Ok(staged)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn publishing_replaces_the_file_after_staging() {
        let directory = tempfile::tempdir().unwrap();
        let path = directory.path().join("client-url.txt");
        fs::write(&path, "old URL\n").unwrap();
        let staged = stage_url(&path, "https://mail.example.test/private").unwrap();
        assert_eq!(fs::read_to_string(&path).unwrap(), "old URL\n");
        staged.publish().unwrap();
        assert_eq!(
            fs::read_to_string(&path).unwrap(),
            "https://mail.example.test/private\n"
        );
        assert_eq!(fs::read_dir(directory.path()).unwrap().count(), 1);
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            assert_eq!(
                fs::metadata(path).unwrap().permissions().mode() & 0o777,
                0o600
            );
        }
    }

    #[test]
    fn dropping_the_stage_cleans_up_and_rejects_directory_or_relative_targets() {
        let directory = tempfile::tempdir().unwrap();
        let url = "https://mail.example.test/private";
        assert!(stage_url(Path::new("relative.txt"), url).is_err());
        assert!(stage_url(directory.path(), url).is_err());
        let target = directory.path().join("client-url.txt");
        drop(stage_url(&target, url).unwrap());
        assert_eq!(fs::read_dir(directory.path()).unwrap().count(), 0);
    }
}
