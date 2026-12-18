# maddieandrob.com: Implementation Guide

This site is built for **GitHub Pages**, which uses **Jekyll** behind the scenes. You never run Jekyll yourself. Each time you commit a change, GitHub rebuilds the site, and it goes live in about 1–2 minutes.

- **Content** (text, schedule, menu, songs, vendors, wedding party) lives in plain-text files in `_data/`.
- **Photos** go into folders in `assets/photos/`. A gallery section shows up on its own once its folder has photos in it.
- **Blog posts** are Markdown files in `_posts/`. The **Updates** tab stays hidden until the first post exists.

---

## 1. What's in the folder

```
maddieandrob/
├── _config.yml            ← site settings (welcome line, photographer link, search privacy)
├── CNAME                  ← tells GitHub the domain is maddieandrob.com (leave as is)
├── index.html             ← Home page
├── the-day/index.html     ← The Day (schedule, ceremony, menu, music, venue, vendors)
├── photos/index.html      ← Photo gallery
├── wedding-party/index.html
├── updates/index.html     ← Blog list (tab only appears once there's a post)
├── 404.html
├── robots.txt
│
├── _data/                 ← ✏️  EDIT THESE for almost everything
│   ├── story.yml          ← Home page story sections (How We Met, etc.)
│   ├── schedule.yml       ← Order of the day
│   ├── ceremony.yml       ← Ceremony intro + readings
│   ├── menu.yml           ← Dinner menu
│   ├── music.yml          ← Key songs + Spotify links + playlist
│   ├── vendors.yml        ← Vendor credits
│   ├── wedding_party.yml  ← Names, roles, bios, photo file names
│   └── gallery.yml        ← Photo section titles + order
│
├── _posts/                ← published blog posts (empty for now)
├── _drafts/               ← unpublished drafts (Leelanau + Thank You are waiting here)
│
├── assets/
│   ├── photos/<section>/  ← 📷 wedding photos, one folder per section
│   ├── photos/updates/    ← photos for blog posts
│   ├── images/party/      ← wedding-party headshots
│   ├── flowers/           ← the two invitation florals used (top of Home + footer)
│   ├── fonts/             ← fonts, hosted with the site
│   ├── css/site.css       ← colors and styling
│   └── js/site.js         ← menu, photo viewer
│
├── _layouts/, _includes/  ← page templates (you shouldn't need to touch these)
└── tools/prepare_photos.py← shrinks photographer files for the web
```

---

## 2. First-time setup

### 2a. Create the repository
1. On GitHub, click **New repository**.
2. Name it something like `maddieandrob-site`. Make it **Public**, because GitHub Pages is free for public repos. Only the website code is visible, and that's the same as what visitors already see.
3. Don't add a README. You already have one.

### 2b. Upload the files
**Easiest option: GitHub Desktop** (recommended, because the photos are too many files for the web uploader)
1. Install GitHub Desktop, then choose **File → Clone repository** and pick the new repo.
2. Copy everything from inside the `maddieandrob` folder into the cloned folder. Hidden files like `.gitkeep` are fine to include.
3. In GitHub Desktop, type a summary such as "First version", then click **Commit to main** and **Push origin**.

**Or the browser:** on the repo page, click **Add file → Upload files** and drag in the contents of the folder. The web uploader takes about 100 files at a time, which is fine for this first upload but not for photos.

### 2c. Turn on GitHub Pages
1. Go to the repo's **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to *Deploy from a branch* and **Branch** to `main`, folder `/ (root)`. Click **Save**.
3. Open the **Actions** tab. A "pages build and deployment" run will appear, and a green check means the site is live at `https://<your-username>.github.io/maddieandrob-site/`.

> That temporary address will look a little broken (missing styles) until the custom domain is connected. This is expected, because the site is set up to live at the root of maddieandrob.com.

### 2d. Point maddieandrob.com at GitHub
Right now the domain probably forwards to Zola (your invite's QR code points to it). Go to the company where you bought the domain (GoDaddy, Namecheap, Squarespace Domains, etc.) and open its **DNS** settings:

1. **Remove** any URL forwarding to Zola, plus any existing `A` or `CNAME` records for `@` and `www` that point to Zola.
2. **Add** these four `A` records (host `@`):
   ```
   185.199.108.153
   185.199.109.153
   185.199.110.153
   185.199.111.153
   ```
3. **Add** one `CNAME` record: host `www`, value `<your-username>.github.io`
4. Back in **Settings → Pages**, enter `maddieandrob.com` under **Custom domain** and click **Save**. (The `CNAME` file in the repo usually fills this in for you.)
5. When the DNS check turns green, which can take anywhere from minutes to a few hours, tick **Enforce HTTPS**.

Optional but recommended: verify the domain under your GitHub account's **Settings → Pages → Verified domains**, so nobody else can claim it.

The invitation QR code points to maddieandrob.com, so anyone who scans it will land on the new site.

### 2e. Retire the Zola site
Before you unpublish it, save the wedding-party headshots from Zola into `assets/images/party/` (see §4). You can also add a note on Zola linking to maddieandrob.com for anyone who bookmarked the old address.

---

## 3. Editing text (the `_data` files)

You can edit any of these right on GitHub: open the file, click the ✏️ pencil, make the change, and click **Commit changes**. The site updates in about a minute.

These files use YAML, so there are a few rules to keep in mind:
- **Indentation matters.** Use spaces, never tabs, and line items up exactly like the lines around them.
- Wrap text in `"double quotes"` if it contains a colon (`:`) or starts with a symbol.
- A line starting with `#` is a comment and is ignored.
- The `>-` after `body:` or `bio:` means "a paragraph follows". Keep the paragraph indented underneath.

| What you want to change | File |
|---|---|
| Welcome line, photographer download link, Google visibility | `_config.yml` |
| Home page story sections | `_data/story.yml` |
| Schedule times and descriptions | `_data/schedule.yml` |
| Readings | `_data/ceremony.yml` |
| Menu | `_data/menu.yml` |
| Songs, Spotify links, playlist | `_data/music.yml` |
| Vendor credits | `_data/vendors.yml` |
| Wedding party bios | `_data/wedding_party.yml` |
| Photo section names and order | `_data/gallery.yml` |
| Colors | top of `assets/css/site.css` (the `:root` block) |

**Spotify links:** each dance's button opens a Spotify search for that song. To link straight to the song, click **⋯ → Share → Copy Song Link** in Spotify and paste it into `spotify: ""`. For a whole playlist, paste the playlist link into `playlist_url` and an embedded player appears.

---

## 4. Adding photos

### Shrink them first (important)
Photographer files are typically 10–25 MB each. GitHub blocks files over 100 MB and recommends keeping a repo under about 1 GB, and big files make the gallery slow on phones. The included script makes a ~2000px copy for the full-screen viewer and an ~800px thumbnail for the grid. It also rotates photos correctly and strips GPS location data.

One-time setup: install Python 3 (already on Macs), then run:
```bash
pip3 install pillow
```

Then, from inside the website folder, run it once per section:
```bash
python3 tools/prepare_photos.py ~/Downloads/Highlights    highlights
python3 tools/prepare_photos.py ~/Downloads/Ceremony      ceremony
python3 tools/prepare_photos.py ~/Downloads/Reception     dinner
```
The last word must match a `folder` in `_data/gallery.yml`:

`highlights`, `getting-ready`, `first-look`, `ceremony`, `portraits`, `wedding-party`, `family`, `cocktail-hour`, `dinner`, `dancing`, `details`

Then commit and push in GitHub Desktop. That's it.

- **Order:** photos are sorted by file name, and photographer numbering (IMG_0412…) keeps them in shooting order. To force one to the front, rename the original to start with `00-` before running the script.
- **Sections without photos are hidden**, so you can leave unused sections in `gallery.yml`.
- **New section:** add a block to `gallery.yml` with a new `folder:` name, then run the script with that name.
- **Rename or reorder sections:** edit `title:` or move the blocks in `gallery.yml`.
- **Size budget:** each processed photo is about 0.4–0.6 MB. Around 600–1,000 photos fits comfortably. The Photos page already links to the complete August Nyson gallery for full-resolution downloads (`photographer_gallery_url` in `_config.yml`).

### Wedding-party headshots
Save each photo (square crops look best) into `assets/images/party/` using the file names already listed in `_data/wedding_party.yml`: `joowoon.jpg`, `ac.jpg`, `emma.jpg`, `max.jpg`, `harris.jpg`. Until a file exists, that person's bio simply shows without a photo.

---

## 5. Blog posts ("Updates")

Two drafts are waiting in `_drafts/`: **Up to the Leelanau Peninsula** and **Thank You**. Drafts are never published.

**To publish the Leelanau post:**
1. Process the honeymoon photos into the post's folder:
   ```bash
   python3 tools/prepare_photos.py ~/Desktop/Leelanau updates/leelanau
   ```
2. Open `_drafts/up-to-the-leelanau-peninsula.md`, write the text, and set `cover:` to one of the photo file names. Every photo in that folder appears as a gallery under the post.
3. Move the file into `_posts/` and rename it with the date first:
   `_posts/2027-01-10-up-to-the-leelanau-peninsula.md`
4. Commit and push. The **Updates** tab appears in the menu.

**A brand-new post:** copy either draft, change the `title:`, and save it in `_posts/` as `YYYY-MM-DD-short-name.md`. Write the text in Markdown:

```markdown
A normal paragraph.

## A heading

*italics*, **bold**, [a link](https://example.com)

![A photo in the middle of the text](/assets/photos/updates/leelanau/img-1234.jpg)
```

---

## 6. Search engines and privacy

- The site is set up to be **found on Google**: `hide_from_search: false` in `_config.yml`, and GitHub automatically builds a `sitemap.xml` that `robots.txt` points to.
- To speed things up, add the site to **Google Search Console** (search.google.com/search-console). Add `maddieandrob.com` as a property and submit `https://maddieandrob.com/sitemap.xml`. Without this, Google usually finds the site on its own within a few weeks.
- To hide the site from search engines later, change that setting to `true`.
- The photo script removes GPS location data from every photo.
- GitHub Pages can't put a password on a site. Your complete set stays in August Nyson's Pixieset gallery, which the Photos page links to.

## 7. Fonts and colors

- The **headings** use *Cormorant Garamond*, a free font close to the invitation's *Coldiac*. The **body text** uses *Nanum Myeongjo*, the same font as the invitation. Both are hosted in `assets/fonts/` and their licenses allow this.
- If you own a web license for Coldiac, put its `.woff2` file in `assets/fonts/`, add an `@font-face` for it at the top of `site.css`, and change `--display` to `"Coldiac", serif`.
- The colors were sampled from your florals:

| | | |
|---|---|---|
| Cream `#F5F1EB` (background) | Sage `#7E7E60` | Burgundy `#964848` (buttons/links) |
| Rose `#C6A2A2` | Dusty blue `#78909C` | Terracotta `#B47254` |
| Deep teal `#2A4248` | Butter `#F2CE5E` | Ink `#45463A` (text) |

---

## 8. Troubleshooting

| Problem | Fix |
|---|---|
| Change isn't showing | Wait 2 minutes, then hard-refresh (Cmd/Ctrl + Shift + R). Check the **Actions** tab for a green check. |
| Red ✗ in Actions | Usually a YAML typo in `_data/`. Click the failed run to see the file and line number, then check indentation, a missing quote, or a tab character. |
| Photo section not appearing | The folder name must exactly match `folder:` in `gallery.yml` (lowercase, dashes). |
| Photos huge or slow | They weren't run through `prepare_photos.py`. Delete them and re-run the script. |
| Site looks unstyled at the github.io address | Expected. It's built for maddieandrob.com. Finish step 2d. |
| "Domain does not resolve" | DNS changes can take a few hours. Double-check the four A records and remove any old Zola records or forwarding. |

### Optional: preview on your own computer
This needs Ruby: `gem install bundler`, then run `bundle install` and `bundle exec jekyll serve` in this folder, and open http://localhost:4000. It isn't required, though. Committing and checking the live site works fine.
