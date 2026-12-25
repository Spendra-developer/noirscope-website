# Noirscope website

A static website: no server, no database, nothing to install.

    node build.mjs        # makes docs/ from src/ and checks every link inside the site

- `config.json`: version, image, chart and address of the install files. Change them here only.
- `src/pages/`: Home and Features. `src/guide/`: the guide, one file for each page.
- `src/flow.html`: the architecture picture. `<flow></flow>` puts it in a page.
- `src/guide.json`: the folders and pages in the sidebar of the guide, in this order.
- Links start at the root (`/guide/docker.html`). `<sh>` holds commands, `<file name="...">` the contents of a file.
- `src/img/`: pictures of demo apps with made-up data. Never use real ones.
- `docs/`: the finished site. GitHub Pages can serve this folder.

The fonts Instrument Sans and Geist Mono have their own licences, in `src/fonts/`.
