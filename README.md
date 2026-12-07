# VIDRATA — GitHub Pages

Upload the contents of this archive to the root of your GitHub repository (not the enclosing folder).
In Settings → Pages, select Deploy from a branch, choose your branch (usually main), and select / (root). Save.
The site uses relative URLs and works both at a repository subpath and a custom domain.

Routes: /, /music/, /about/. Each has its own index.html.
No build or dependencies required. All assets are included; YouTube and Spotify embeds require an internet connection.

Shared files:
- assets/ — scripts, CSS, images, sound, font and license files
- components/header.js — navigation and logo
- components/footer.js — all footer variants, social links and copyright
- components/head.js — shared favicon, theme metadata and transition initialization

Page-specific SEO title and description are kept directly in each HTML document so search engines see them without JavaScript. Shared components load synchronously, with no fetch requests or build step.
