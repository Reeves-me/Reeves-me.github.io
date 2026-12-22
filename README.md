# Reeves's Website

A personal website with four pages: Home, Projects, Hobbies and Resume. It is plain HTML, CSS and JavaScript, so there is nothing to install or build to work on it.

**Everything in this folder becomes public** once it is on GitHub, and deleted files stay in the git history. Never put passwords, API keys, phone numbers or your address in any file here.

## Preview the site on your computer

1. Open a terminal in this folder.
2. Run `python -m http.server 8000`
3. Open http://localhost:8000 in your browser.
4. Press `Ctrl+C` in the terminal to stop.

Double-clicking `index.html` will not work properly: the browser blocks the pages from reading the project and hobby files unless they come from a server.

If a change doesn't show up, do a hard refresh (`Ctrl+F5`).

## Add a project

1. Make a folder for its pictures: `images/projects/my-new-project/`.
2. Put a cover image in it. A wide shape (16:9, for example 1600 x 900) works best.
3. Open `data/projects.json` and add an entry inside the square brackets. Put a comma between it and the entry before it.

```json
{
  "id": "my-new-project",
  "title": "My New Project",
  "image": "images/projects/my-new-project/cover.jpg",
  "summary": "One or two sentences shown on the card.",
  "description": "The longer text shown in the popup.\n\nThis is a second paragraph.",
  "tags": ["Skill A", "Skill B"],
  "images": ["images/projects/my-new-project/screenshot.jpg"],
  "github": "https://github.com/"
}
```

| Field | Required? | What it is |
|---|---|---|
| `id` | Yes | A short name used in links. Lowercase letters, numbers and hyphens, no spaces. Each `id` must be different: if two are the same, only the first entry is shown. |
| `title` | Yes | The project's name. |
| `image` | Yes | Path to the cover image. |
| `summary` | Yes | Short text on the card. |
| `description` | Yes | Long text in the popup. You can mention team size here. Use `\n\n` to start a new paragraph. |
| `tags` | No | List of skills, shown as small labels. |
| `images` | No | List of extra pictures shown in the popup. |
| `github` | No | Link to the code. Use the full address starting with `https://`, or the link won't be shown. |

Optional fields can be left out or left empty (`[]` or `""`). Their section is then hidden.

A project entry without an `id` or a `title` is left out, and the browser console (press `F12`) says which one.

The same list feeds the Projects page and the carousel on the Home page. You never need to edit HTML, CSS or JavaScript to add a project.

### Sharing a link to one project

The `id` goes at the end of the address: `projects.html#my-new-project` opens that project's popup. If you change an `id` later, links you have already shared stop opening it.

## Add or edit a hobby

Hobbies are in `data/hobbies.json`. To change what you are doing with a hobby, edit its `current` text.

To add one, create `images/hobbies/<id>/`, put a cover image in it, and add an entry:

```json
{
  "id": "cooking",
  "title": "Cooking",
  "image": "images/hobbies/cooking/cover.jpg",
  "current": "What I'm currently doing with this hobby.",
  "images": []
}
```

`images` is for optional extra photos. The page is laid out for six hobbies (3 across and 2 down on a computer), so a seventh will start a new row.

## Common mistakes in the .json files

One small typo stops the whole list from loading. If cards disappear, check for these:

- **A trailing comma.** No comma after the last field in an entry, or after the last entry in the list.
- **A missing comma** between two fields or two entries.
- **Curly quotes.** Use straight quotes `"`, not the ones word processors insert.
- **Quotes inside text** must be written as `\"`, for example `"I built a \"smart\" lamp."`
- **Pressing Enter inside text.** Keep each piece of text on one line and use `\n\n` for paragraphs.
- **Backslashes in paths.** Write `images/projects/...` with forward slashes.
- **Capital letters in file names.** `Cover.JPG` and `cover.jpg` are different files once the site is online.
- **Comments.** JSON does not allow them.

To check a file, run this. It prints the file if it is valid, or the line of the mistake if not.

```
python -m json.tool data/projects.json
```

## Change your LinkedIn, GitHub and email links

Open `js/main.js`. The **SETTINGS** block at the top holds all three, and a change there updates every page. The values below are only examples of the format.

```js
linkedinUrl: "https://www.linkedin.com/in/your-name/",
githubUrl: "https://github.com/your-username",
emailParts: ["name", "example", "com"]
```

The email address is split into three pieces (before the `@`, the domain, and the ending) so spam bots are less likely to collect it. For `name@example.com` that is `["name", "example", "com"]`. Keep the quotes and commas, and only use an address you are happy to make public.

## Swap in real photos

**Remove the hidden information from a photo before it goes into this folder.** Phone photos can record where and when they were taken and on what device, and anyone could read that from your site.

1. Keep the original photo **outside** this project folder.
2. Install the image tool once: `pip install pillow`
3. Run `python`, then paste these lines, changing the two paths (use forward slashes):

```python
from PIL import Image, ImageOps

original = ImageOps.exif_transpose(Image.open("C:/path/to/original.jpg")).convert("RGB")  # keeps it the right way up
clean = Image.new("RGB", original.size)  # a blank picture carries no hidden information
clean.paste(original)
clean.save("images/profile/photo.jpg", quality=90)
```

If your phone saves `.heic` files, export the photo as a JPG first.

4. Point the site at the new file (see the next section if you are replacing a placeholder):
   - **Project or hobby pictures:** change the path in the `.json` file.
   - **Your bio photo:** in `index.html`, replace `images/profile/placeholder.svg` with your file's path. A tall shape (3:4) fits best. Update its `alt` text (the description read aloud to blind visitors) too.

## Replace an "Add image here" placeholder

Every grey "Add image here" picture marks a spot for a real image.

1. Remove the hidden information from your photo (see above) and save the clean copy in that item's folder, for example `images/projects/word-par/cover.jpg`.
2. Change the path to match. In `data/projects.json` or `data/hobbies.json`, change `"image": "images/projects/word-par/cover.svg"` to end in your file's name. Extra pictures are listed under `"images"`.

The bio photo is the one exception: its path is in `index.html`, as described above.

The blue banners at the top of the Projects and Hobbies pages have no picture. They use the `--primary` color.

## Update your resume

*This works once the site is on GitHub with GitHub Pages turned on.*

1. Edit `resume/resume.tex`. It is the only resume file you need to touch.
2. Remove anything you don't want the public to see, such as a phone number or street address.
3. Commit and push to the `main` branch.

GitHub then builds `resume.pdf` and the preview picture and publishes them. You never build the PDF by hand. Because of this, your local preview may not show the latest resume.

## Publishing

*This works once the site is on GitHub with GitHub Pages turned on.*

Every push to the `main` branch publishes the site again (in the repository settings, under **Pages**, set the source to **GitHub Actions**). If a change does not appear after a few minutes, open the **Actions** tab on GitHub to see whether something failed.

No passwords or keys are needed in any file for this.

## Changing colors

All colors are defined at the top of `css/base.css`. Change them there and the whole site follows. The site looks the same for everyone, whatever their device setting.

The placeholder pictures in `images/` have their colors built in, so they do not change with the stylesheet.

If you change colors, check that text is still easy to read (a "contrast checker" website will tell you; aim for at least 4.5:1).

## Where things are

| Folder or file | What is in it |
|---|---|
| `index.html`, `projects.html`, `hobbies.html`, `resume.html` | The four pages |
| `css/` | Styling |
| `js/` | Behavior (menu, popups, carousel) |
| `data/` | Your projects and hobbies |
| `images/` | Pictures and icons |
| `resume/` | Your resume |
