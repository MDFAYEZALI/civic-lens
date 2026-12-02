# Civic Lens — Voting Assistant

An educational prototype based on MD Fayez Ali’s original voting assistant. It uses the original fictional candidate portraits and pledges to demonstrate how people can compare policy records and inspect evidence.

## Run it

Extract the ZIP and open `index.html` in a browser. No install, API key, server, or internet connection is required.

Try “What did John promise about taxes?”, “What has Sarah done about broadband?”, or the built-in comparison and progress examples. Use the topic filter to compare coverage across candidates. Each answer links to the relevant candidate record.

## Implementation

The original FastAPI prototype used fixed commands. This version runs entirely in the browser using HTML, CSS and JavaScript. The assistant uses deterministic candidate and topic matching, including aliases. It uses no language model and sends no queries to external services. Records are fictional and have no independent verification. The interface presents evidence without recommending candidates.

Progress is linked to individual pledges. A numeric comparison appears only for the hospital pledge, where both values count hospitals. The energy and broadband updates are displayed verbatim.

## Publish on GitHub

1. Create a repository named `civic-lens-voting-assistant`.
2. In the empty repository, choose **uploading an existing file**.
3. Upload the extracted contents, keeping `index.html`, `data.js`, `app.js`, `style.css`, and `README.md` at the root and both portraits inside `images/`.
4. Commit with `Publish Civic Lens voting assistant`.

Suggested description: “Interactive civic-tech prototype for comparing fictional candidate pledges and exploring evidence through a searchable voting assistant.”

## Explorer features

Compare the two candidates issue by issue. Filter by available evidence, inspect the hospital progress meter, or ask for pledges with missing updates. Save individual pledges and export them to CSV. The reading list uses browser storage when available and falls back to the current session.
