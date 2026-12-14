# GitHub setup

This source copy is prepared for a repository but has not been pushed to GitHub. It contains no local virtual environment, dependency directory, personal interpreter path, or Git credentials in the distributable archive.

## Create and upload the repository

1. Create an empty repository on your GitHub account, for example `contract-probe`.
2. If using the commands below, do not initialize the remote with a README or license; both files are already supplied.
3. Extract the archive and open a terminal in the directory containing `package.json`.
4. Install dependencies and run the README checks before publishing your own changes.

```bash
git init
git add .
git commit -m "Add Contract Probe with cross-runtime validation tests"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/contract-probe.git
git push -u origin main
```

Replace `YOUR_USERNAME` with your GitHub username. The remote URL is a template, not an existing project URL. Authenticate using your normal GitHub tooling; do not put tokens in repository files or remote URLs.

If Git asks for your identity, configure your actual preferred commit name and email before committing. Do not use another person's identity or an invented author.

## Upload through the website

Upload the extracted project files, preserving directories. Uploading the ZIP as one file will not create the intended source tree. Make sure `.github/workflows/test.yml`, `.gitignore`, `.gitattributes`, and `.editorconfig` are included; hidden-file settings can hide them in a file picker. A Git client is more reliable for preserving those paths.

## Check the first hosted run

After the push, open the repository's Actions tab. Confirm that the Test workflow runs for every configured operating-system/Python combination. The supplied local verification does not substitute for this first hosted run.

Suggested description:

> Detect acceptance and normalized-output differences between Zod and Pydantic schemas using shared JSON regression cases.

Suggested topics: `typescript`, `python`, `zod`, `pydantic`, `validation`, `differential-testing`, `developer-tools`.

## Publishing boundaries

The repository package is intentionally `private: true`. GitHub publication does not publish an npm or PyPI package. Review package-name availability, packaging, versioning, and supported runtime policy before preparing a registry release.
