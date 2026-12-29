# Noirscope website

A static website: no server, no database, nothing to install.

    node build.mjs        # makes docs/ from src/ and checks every link inside the site

- `config.json`: version, image, chart and address of the install files. Change them here only.
- `src/pages/`: Home, Features and Credits. `src/features/`: one file for each feature; `src/features.json` has their order, names and icons for the menu. `src/guide/`: the guide, one file for each page.
- `src/try.js`: the part of each feature page that visitors can use, one function for each feature.
- `src/flow.html`: the architecture picture. `<flow></flow>` puts it in a page.
- `src/guide.json`: the folders and pages in the sidebar of the guide, in this order.
- Links start at the root (`/guide/docker.html`). `<sh>` holds commands, `<file name="...">` the contents of a file.
- `src/img/`: pictures of three invented apps. Never show a real one.
- `docs/`: the finished site. GitHub Pages can serve this folder.
- `Jenkinsfile`, `tools/site.sh`: check each change, and put the site live when a person chooses "Put it live" in Jenkins. `docs/` must be committed.

The fonts Instrument Sans and Geist Mono have their own licences, in `src/fonts/`.
