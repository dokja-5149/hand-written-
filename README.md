# Penroom
An offline handwriting editor for Windows and the web. Download this repository as a ZIP, extract the whole folder, and open index.html in Edge, Chrome, or Firefox. No installation, server, account, or build step is required.

## Install Penroom

**Windows 10 or 11** — The installer requires Microsoft Edge or Google Chrome. To use Firefox, keep the extracted folder and open `index.html` directly. Download the repository ZIP and extract it. Double-click **Install-Penroom.cmd** in the extracted folder. It copies the editor to `%LOCALAPPDATA%\Penroom`, creates Desktop and Start menu shortcuts and opens a dedicated Microsoft Edge or Google Chrome window. Run the installer again from a newer extracted copy to update. Remove the two shortcuts and the local Penroom folder to uninstall. Browser storage holds the draft for each location, so a local copy and the hosted app have separate drafts.

**Desktop and mobile browsers** — Open [the private Penroom app](https://penroom-handwriting-studio.redjasmine128.chatgpt.site) with your account. Choose **Install app**. On iPhone and iPad use Safari’s Share menu and Add to Home Screen. Open the app online first so the browser can cache the editor. Offline availability depends on browser storage and service worker support.

For static hosting, run `python build_web.py` and serve the resulting `dist` directory over HTTPS.

## Writing

Type or paste notes into the editor. Start a line with # for an underlined heading, or separate cells with | for a table. Consecutive table lines form one table and the first row repeats on continuation pages. The example uses fictional assignment content.

Use **Writing → Draw a character** to draw a character with a mouse, touchscreen, or stylus. Save multiple samples of the same character for more variation. My handwriting uses your samples first and notebook print for remaining letters. Personal samples stay in the local draft.

Choose a hand, pen color, writing size, and variation. Choose a paper stock and adjust its texture. The same seed reproduces your writing across preview and print. Drafts are saved in the browser when local storage is available.

Use Print / PDF for all pages. Select A4, 100% scale, and turn browser headers and footers off. For real ruled or textured stationery select Ink only. The SVG export contains the current page. Its ink-only version uses vector centerlines for supported characters and can be imported into pen-plotter software. Actual pen writing requires a plotter and its own driver. Unsupported characters use system text fallback.

The reference PDF and its personal details are excluded. Bundled lettering credits and licenses are in lettering.js.

To package a single portable HTML file, run **python package_app.py** from the repository. Open the resulting Penroom.html directly.

## Hurried writing and phone photos
Under **Writing**, move **Writing pace** toward **Hurried** for bowed strokes, compressed words, uneven letter heights and a drifting baseline. Reshuffle for another take. Captured characters also respond to this control.

Under **Paper**, choose **Assignment paper**, **Match reference pages**, and **Original PDF margins** to use the photographed, text-cleared surfaces at their original crop. Page one uses the first reference view, page two uses the more level second view, and subsequent pages alternate. The camera geometry follows the four measured corner marks in each photograph. **Paper crumple** runs from 0% (smooth) through 100% (reference texture) to 300% (strong fold highlights and shadows). **Fill frame with paper** removes the outer white margin. The camera setting applies to preview, JPG, SVG, and print/PDF. For an edge-to-edge sheet, select **Flat A4 sheet**. **Ink only** gives flat pen paths for physical stationery and plotters. **Save JPG** downloads the current page at 1588 × 2246 pixels.

To dismiss the handwriting pad, use the × button, press Escape, or click outside it. Saving a character keeps the pad open for another sample.

Choose **KIIT bordered assignment** for the printed border, emblem and page-number field. Clear the Text box to export an unused sheet. **Dot notebook** adds a dotted writing guide. In Writing, **CN assignment · looped** and **SE assignment · print** use characters traced from the respective references. Unavailable characters use the bundled cursive or print alphabet.

Compare **Lecture cursive**, **Margin print** and **Drafting notes** in Writing. The style cards use the page renderer. Lecture cursive shares entry and exit points across each lowercase run. The CN preset preserves short joins sampled from the photo, and the SE preset chooses among traced variants of recurring letters. Remaining Latin characters use companion alphabets. Fresh drafts start with Arpit’s notebook, and saved drafts keep their selected hand.

**Everyday semi-cursive** joins short lowercase groups and prints individual letters within the same word. Capitals, digits and punctuation stay distinct. The Writing pace slider influences join length and spacing, and Reshuffle produces a different repeatable take. **Letter cursive** and **Storybook hand** provide two further alphabets.

## Personal handwriting

**Writing → Arpit’s notebook** uses 52 traced uppercase and lowercase letters from the supplied page. Digits and punctuation use Notebook print. Existing drafts retain their chosen style.

The same alphabet powers three more styles in **Writing**. **Arpit · Compact** narrows the letters and straightens stems. **Arpit · Slanted** leans forward. **Arpit · Connected** joins lowercase letters within each word using curved strokes. Capitals, spaces, digits and punctuation interrupt the joins.

In **Writing**, choose **Draw alphabet A–Z and a–z** to enter each letter on the pad. Save each character to advance to the next missing one. Select a letter again to add a variant. Your progress is stored with the local draft.


## Assignment tools

**Random cross-outs** starts at 4%. Penroom picks eligible English words, swaps adjacent letters, strikes out each misspelling and writes the original word beside it. Short notes with eligible words get at least one correction when enabled. **Shuffle mistakes** changes the selection. Set the slider to zero for manual corrections only. The editor retains your original text.


- Select text and choose **Underline** or press **Ctrl+U** (**Cmd+U** on Mac). Repeat on the same selection to remove it. You can also type `<u>important</u>`. Lines follow the selected ink, size and page angle.
- In **Text**, select a word and choose **Insert correction**, then type its replacement. For example, `[[teh=>the]]` prints the first word with an uneven strike and writes the second beside it. Use corrections in paragraphs, headings or table cells.
- Pages fill automatically. Use **Insert page break** for a new section. **Save assignment PDF** downloads every page, in order, as one A4 PDF with the same appearance as the preview. Print / Save PDF is also available. In the updated Android app, choose a destination in the system file picker for JPG, SVG or PDF. Existing APK installations need an update.
- **Insert graph or diagram** turns dark linework in a PNG, JPG or WebP into ink. It preserves the uploaded shapes, including axis labels. For best results, crop closely and use a light, even background. Keep diagram line variation at zero for original geometry or raise it for curved pen strokes with varying pressure. Move the diagram marker to its own line anywhere in the text.
- **SE field notes** and **Assignment small caps** use the additional SE and CN reference tracings. Under **Paper**, raise crumple above 100% for soft fold ridges, adjust paper dirt for smudges near the edges, and adjust phone focus blur for a slightly out-of-focus photo. Zero dirt and blur preserve a clean, sharp page.
