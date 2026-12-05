import { MAX_FILE_SIZE_BYTES, formatBytes } from "@/lib/files/validation";
import { MAX_CONVERT_FILES, MAX_CONVERT_TOTAL_BYTES } from "@/lib/image/convert-core";
import { MAX_OUTPUT_EDGE } from "@/lib/image/resize-core";
import { MAX_PDF_IMAGES, MAX_PDF_TOTAL_BYTES } from "@/lib/pdf/images-to-pdf-protocol";
import { MAX_SPLIT_FILES } from "@/lib/pdf/split-plan";
import {
  MAX_MERGE_FILE_BYTES,
  MAX_MERGE_FILES,
  MAX_MERGE_TOTAL_BYTES,
} from "@/lib/pdf/merge-protocol";
import { type FaqItem } from "@/types/content";

/** Page copy for a working tool: the H1, intro, how-to steps and FAQ. */
export interface ToolContent {
  /** Page <title> (before " | DocPicTools"). Unique per tool. */
  title: string;
  /** The page's H1. Unique per tool. */
  heading: string;
  /** One or two sentences under the H1. */
  intro: string;
  /** Ordered instructions, rendered as a numbered list. */
  steps: readonly { title: string; text: string }[];
  faq: readonly FaqItem[];
  /**
   * Other tools people often need next, with the reason, linked from the
   * page. Chosen by hand, across categories (checked by tools.test.ts).
   */
  related: readonly { slug: string; reason: string }[];
}

const maxImage = formatBytes(MAX_FILE_SIZE_BYTES.image);

export const toolContent: Partial<Record<string, ToolContent>> = {
  "image-compressor": {
    title: "Image Compressor: Compress JPG, PNG and WebP Online",
    heading: "Compress Images Online",
    intro:
      "Make JPG, PNG and WebP images smaller by choosing a quality level or a target file size in KB. Your image is compressed in your browser and never uploaded.",
    steps: [
      {
        title: "Choose an image",
        text: `Drag a JPG, PNG or WebP file into the box or select it from your device. Files up to ${maxImage} are supported.`,
      },
      {
        title: "Pick quality or a target size",
        text: "Use the quality slider, or enter the size you need in KB, for example for an online form with an upload limit.",
      },
      {
        title: "Compress and compare",
        text: "Compress the image, then compare the original and compressed versions side by side, with both file sizes and the percentage saved.",
      },
      {
        title: "Download",
        text: "Save the compressed image to your device, or change the settings and try again.",
      },
    ],
    faq: [
      {
        question: "Is my image uploaded to a server?",
        answer:
          "No. The image is compressed by your own browser, on your device. It is never sent to our servers, and closing the tab clears it from memory.",
      },
      {
        question: "Which quality setting should I use?",
        answer:
          "For photos, 70 to 85% usually looks almost identical to the original while saving a lot of space. Lower values make smaller files but can show blur or blocky areas, especially around text and sharp edges.",
      },
      {
        question: "How does the target size option work?",
        answer:
          "The tool tries different quality levels to find the best-looking result at or below your target. If quality alone isn't enough, it can also reduce the width and height, unless you turn on “Keep original dimensions”. The final file is measured, and you are told clearly if the target couldn't be reached.",
      },
      {
        question: "Why didn't my PNG get much smaller?",
        answer:
          "PNG is a lossless format, so its quality can't be lowered. To make a PNG much smaller, convert it to WebP or JPEG in the output format option, or use a target size so the dimensions can be reduced. JPEG doesn't support transparency, so transparent areas become white.",
      },
      {
        question: "Why is the compressed image sometimes larger?",
        answer:
          "Images that are already heavily compressed can't always be made smaller at the same quality. When that happens the tool tells you, and you can lower the quality, set a target size or try WebP.",
      },
      {
        question: "Will my photo stay the right way up?",
        answer:
          "Yes. The rotation stored by your camera or phone is applied before compressing, so the image keeps the orientation you see in the preview.",
      },
      {
        question: "Is photo information such as location kept?",
        answer:
          "No. Compressing creates a new image file, so metadata such as camera details and GPS location is removed. This also makes the file safer to share.",
      },
      {
        question: "What are the size limits?",
        answer: `Each image can be up to ${maxImage} and 50 megapixels. Animated WebP files are saved as a still image of the first frame.`,
      },
    ],
    related: [
      {
        slug: "image-resizer",
        reason:
          "Make the image smaller in pixels too: fewer pixels is often the biggest size saving.",
      },
      {
        slug: "image-converter",
        reason: "Switch formats, for example a large PNG photo to JPG or WebP.",
      },
      {
        slug: "jpg-to-pdf",
        reason: "Put your compressed images into a single PDF to send or upload.",
      },
    ],
  },
  "image-resizer": {
    title: "Image Resizer: Resize JPG, PNG and WebP to Any Size",
    heading: "Resize Images Online",
    intro:
      "Change the width and height of JPG, PNG and WebP images in pixels, by percentage or with ready-made sizes for the web and social media. Your image is resized in your browser and never uploaded.",
    steps: [
      {
        title: "Choose an image",
        text: `Drag a JPG, PNG or WebP file into the box or select it from your device. Files up to ${maxImage} are supported.`,
      },
      {
        title: "Set the new size",
        text: "Pick a preset or type a width and height in pixels. Keep the aspect ratio on to avoid stretching the image.",
      },
      {
        title: "Choose format and quality",
        text: "Keep the original format or switch to JPEG, PNG or WebP. For JPEG and WebP, set the quality.",
      },
      {
        title: "Resize and download",
        text: "Check the resized preview, then download it, or change the size and try again.",
      },
    ],
    faq: [
      {
        question: "Is my image uploaded when I resize it?",
        answer:
          "No. Resizing happens in your browser using the Canvas API, on your own device. The image is never sent to our servers.",
      },
      {
        question: "What does “Maintain aspect ratio” do?",
        answer:
          "It keeps the image's proportions, so changing the width automatically updates the height (and the other way round). This stops faces and objects from looking stretched or squashed.",
      },
      {
        question: "What happens when the new size has a different shape?",
        answer:
          "If you turn off “Maintain aspect ratio” and choose a different shape, such as a square from a landscape photo, you can choose how the image fits: crop to fill (trims the edges), fit inside (shows the whole image with a border), or stretch (fills the size exactly but may distort).",
      },
      {
        question: "Are the social media presets the official sizes?",
        answer:
          "They are widely recommended sizes at the time of writing, such as 1080 × 1080 for a square post. Platforms change their recommendations from time to time, so check the current guidelines if an exact size matters.",
      },
      {
        question: "Can I make an image bigger?",
        answer:
          "Yes, but enlarging can't add detail that isn't in the original, so the result may look soft. The tool warns you when the new size is larger than the original.",
      },
      {
        question: "Will transparent PNG and WebP images stay transparent?",
        answer:
          "Yes. PNG and WebP keep transparency unless you choose a background colour. JPEG can't store transparency, so transparent areas are filled with the background colour you pick, white by default.",
      },
      {
        question: "What are the size limits?",
        answer: `The original can be up to ${maxImage} and 50 megapixels. The new size can be up to ${MAX_OUTPUT_EDGE.toLocaleString("en")} pixels on each side and about 16.7 megapixels in total (for example 4096 × 4096), so it works reliably on phones as well as computers.`,
      },
      {
        question: "Will my photo keep the right orientation?",
        answer:
          "Yes. The rotation saved by your camera or phone is applied first, so the resized image matches the preview. Metadata such as location is not copied to the new file.",
      },
    ],
    related: [
      {
        slug: "image-compressor",
        reason: "Reduce the file size after resizing, or aim for a size in KB.",
      },
      {
        slug: "passport-photo-resizer",
        reason: "Crop a photo to an exact print size such as 35 × 45 mm.",
      },
      {
        slug: "image-converter",
        reason: "Save the image as JPG, PNG or WebP without changing its size.",
      },
    ],
  },
  "image-converter": {
    title: "Image Converter: Convert to JPG, PNG or WebP Online",
    heading: "Convert Images to JPG, PNG or WebP",
    intro:
      "Change WebP, PNG, JPG, GIF, BMP and AVIF images into JPG, PNG or WebP, one at a time or many at once. Your images are converted in your browser and never uploaded.",
    steps: [
      {
        title: "Add your images",
        text: `Drag images into the box or select them, up to ${MAX_CONVERT_FILES} at a time and ${formatBytes(MAX_FILE_SIZE_BYTES.convertible)} each. Each file's real format is checked, so a renamed file is still read correctly.`,
      },
      {
        title: "Choose the new format",
        text: "Pick JPG for photos and the widest support, PNG for lossless images with transparency, or WebP for small files that keep transparency.",
      },
      {
        title: "Adjust quality and background",
        text: "For JPG and WebP, set the quality. For JPG, choose the colour that fills transparent areas, since JPG can't store transparency.",
      },
      {
        title: "Convert and download",
        text: "Convert the images, then download them one by one or all together in a ZIP file. You can change the format and convert again without adding the files again.",
      },
    ],
    faq: [
      {
        question: "Are my images uploaded to a server?",
        answer:
          "No. Your browser converts each image on your device with the Canvas API, in a background worker where possible. The files are never sent to our servers.",
      },
      {
        question: "Which formats can I convert?",
        answer:
          "You can open JPG, PNG, WebP, GIF, BMP and AVIF images and save them as JPG, PNG or WebP. AVIF needs a recent browser, and saving WebP needs a browser that can write it, such as Chrome, Edge or Firefox. If your browser can't do either, the tool tells you instead of producing a different format.",
      },
      {
        question: "Can I convert HEIC photos from an iPhone?",
        answer:
          "Not with this tool, because most browsers can't open HEIC files. On an iPhone you can choose Settings › Camera › Formats › Most Compatible to take JPG photos, and photos shared or emailed from the Photos app are often converted to JPG automatically.",
      },
      {
        question: "What happens to transparent backgrounds?",
        answer:
          "PNG and WebP keep transparency. JPG can't store it, so transparent areas are filled with a colour you choose, white by default. The tool marks images that may have transparent areas before you convert.",
      },
      {
        question: "Will converting reduce the quality?",
        answer:
          "Saving as PNG keeps every pixel exactly. JPG and WebP use lossy compression; at 85 to 92% quality the difference is hard to see. Converting a JPG to PNG doesn't restore detail the JPG already lost, and the PNG file is usually much larger.",
      },
      {
        question: "Why is my converted file larger than the original?",
        answer:
          "Formats compress differently. Photos saved as PNG are often several times larger than as JPG or WebP, and very high JPG quality settings also grow the file. For a smaller file, choose JPG or WebP at a lower quality, or use the Image Compressor.",
      },
      {
        question: "What happens to animated GIFs and WebP files?",
        answer:
          "Only the first frame is converted, so the result is a still image. Animated files are marked in the list before you convert.",
      },
      {
        question: "Is the image size or metadata changed?",
        answer:
          "The width and height in pixels stay the same, and photos taken sideways are saved the right way up. Metadata such as camera details, date and GPS location isn't copied into the new file, and colours are saved in the standard sRGB colour space.",
      },
      {
        question: "Are there any limits?",
        answer: `Up to ${MAX_CONVERT_FILES} images per batch, ${formatBytes(MAX_FILE_SIZE_BYTES.convertible)} each and ${formatBytes(MAX_CONVERT_TOTAL_BYTES)} in total. Very large images (over 16.7 megapixels) can be converted in Chrome, Edge and Firefox, but some browsers, such as Safari, may refuse them.`,
      },
    ],
    related: [
      {
        slug: "image-compressor",
        reason: "Make converted images smaller, or hit a target size in KB.",
      },
      { slug: "image-resizer", reason: "Change the width and height as well as the format." },
      { slug: "jpg-to-pdf", reason: "Turn your images into one PDF document instead." },
    ],
  },
  "jpg-to-pdf": {
    title: "JPG to PDF: Convert JPG, PNG and WebP Images to PDF",
    heading: "Convert Images to PDF",
    intro:
      "Combine JPG, PNG and WebP images into one PDF, in the order you choose, on A4, US Letter or pages that match each image. The PDF is created in your browser and your images are never uploaded.",
    steps: [
      {
        title: "Add your images",
        text: `Drag JPG, PNG or WebP files into the box or select them from your device. You can add up to ${MAX_PDF_IMAGES} images, and add more later.`,
      },
      {
        title: "Put them in order",
        text: "Each image becomes one page. Use the arrow buttons or drag the cards to reorder them, sort them by file name, or remove any you don't need.",
      },
      {
        title: "Choose the page layout",
        text: "Pick A4, US Letter or the same size as each image, then portrait, landscape or automatic orientation, and the margin around each image.",
      },
      {
        title: "Create and download",
        text: "Create the PDF, then download it or open it in a new tab to check it. You can change the order or settings and create it again.",
      },
    ],
    faq: [
      {
        question: "Are my images uploaded to create the PDF?",
        answer:
          "No. The PDF is built by your browser, on your device, using the open-source pdf-lib library. Your images are never sent to our servers, which makes the tool safe for scanned documents such as IDs, receipts and certificates.",
      },
      {
        question: "Will the images lose quality?",
        answer:
          "No. JPG and PNG files are placed in the PDF exactly as they are, without re-compressing them. WebP images can't be stored in a PDF directly, so they are converted first: to PNG if they have transparency, otherwise to JPEG at high quality.",
      },
      {
        question: "How do I change the order of the pages?",
        answer:
          "The images are shown in page order, numbered from 1. Use the left and right arrow buttons on each image to move it, or drag it with a mouse. “Sort by name” orders them by file name, which helps with numbered scans such as page-1, page-2 and page-10.",
      },
      {
        question: "Which page size should I choose?",
        answer:
          "A4 is the standard paper size in most countries; US Letter is used mainly in the United States and Canada. Both are good for printing and for forms that expect a document. “Same as image” makes every page exactly the shape of its image, with no empty space, which suits photos and screenshots.",
      },
      {
        question: "What do the orientation and margin options do?",
        answer:
          "On A4 and Letter, each image is scaled to fit the page inside the margins and centred, keeping its proportions. Automatic orientation makes wide images landscape and tall images portrait; choose portrait or landscape to use the same for every page. Margins add white space around each image, from none up to 50 mm.",
      },
      {
        question: "Will photos from my phone be the right way up?",
        answer:
          "Yes. Phones often store photos sideways with a note saying how to turn them. The tool reads that note and turns the image in the PDF, so pages appear the way you see them in the preview.",
      },
      {
        question: "How many images can I convert?",
        answer: `Up to ${MAX_PDF_IMAGES} images per PDF, each up to ${maxImage} and ${formatBytes(MAX_PDF_TOTAL_BYTES)} in total. The PDF is built in your device's memory, so these limits keep it reliable on phones as well as computers.`,
      },
      {
        question: "Why was one of my files rejected?",
        answer:
          "Only JPG, PNG and WebP images are supported. A file is rejected if it's another format, is damaged, has more than 50 megapixels, or would go over the size limits. The message names the file and the reason, and the other images are kept.",
      },
    ],
    related: [
      { slug: "pdf-merger", reason: "Add your new PDF to other PDF files." },
      {
        slug: "image-compressor",
        reason: "Compress large photos first for a smaller PDF: JPG images are added unchanged.",
      },
      { slug: "pdf-splitter", reason: "Take some pages out of the PDF again." },
    ],
  },
  "pdf-merger": {
    title: "PDF Merger: Combine PDF Files into One Document",
    heading: "Merge PDF Files",
    intro:
      "Join several PDFs into a single document, in the order you choose. Every page is copied exactly as it is, and the files are merged in your browser, so they are never uploaded.",
    steps: [
      {
        title: "Add your PDFs",
        text: `Drag PDF files into the box or select them from your device. Each file is checked straight away, and its page count and page size are shown. You can add up to ${MAX_MERGE_FILES} files.`,
      },
      {
        title: "Put them in order",
        text: "Files are joined from top to bottom. Use the up and down buttons or drag a file to move it, sort the list by name, or remove files you don't need.",
      },
      {
        title: "Merge",
        text: "Select Merge PDFs. A progress bar shows how far along it is, and you can cancel at any time.",
      },
      {
        title: "Download",
        text: "Download the merged PDF or open it in a new tab to check it. To fix the order, go back, change it and merge again.",
      },
    ],
    faq: [
      {
        question: "Are my PDFs uploaded to a server?",
        answer:
          "No. Your browser merges the files on your device using the open-source pdf-lib library. The PDFs are never sent to our servers, so the tool is safe for contracts, bank statements and other private documents.",
      },
      {
        question: "Will the pages look the same after merging?",
        answer:
          "Yes. Pages are copied as they are, not converted to images, so text stays sharp and selectable, and pictures keep their quality. Each page keeps its own size and rotation, and the pages of every file stay in their original order.",
      },
      {
        question: "Can I merge PDFs with different page sizes?",
        answer:
          "Yes. A4, US Letter, landscape and custom-sized pages can be combined in one file. Every page keeps its size, so nothing is stretched, cropped or scaled. The list shows each file's page size, or “mixed page sizes” when a file already contains several.",
      },
      {
        question: "How do I change the order of the files?",
        answer:
          "The list shows the files in merge order, numbered from 1. Use the up and down arrow buttons to move a file, or drag it with a mouse. “Sort by name” orders the list by file name, with numbers in the right order (part-2 before part-10).",
      },
      {
        question: "Why can't I add a password-protected PDF?",
        answer:
          "Protected PDFs are encrypted, and their pages can't be copied into a new file without unlocking them. Open the file in a PDF reader where you know the password, save or print it as a new PDF without protection, and add that copy.",
      },
      {
        question: "What happens if one of my PDFs is damaged?",
        answer:
          "Each file is checked when you add it. If one can't be read, you are told which file and why, and the others stay in the list. Downloading the file again, or opening it and saving a new copy, often fixes it.",
      },
      {
        question: "Is anything not carried over?",
        answer:
          "Page content, including text, images and links, is kept. Document-level extras such as bookmarks (the outline panel), fillable form fields and attachments may not be carried over into the merged file.",
      },
      {
        question: "How many files can I merge?",
        answer: `Up to ${MAX_MERGE_FILES} PDFs at once, each up to ${formatBytes(MAX_MERGE_FILE_BYTES)} and ${formatBytes(MAX_MERGE_TOTAL_BYTES)} in total. Merging happens in your device's memory, so these limits keep it reliable on phones as well as computers.`,
      },
    ],
    related: [
      { slug: "pdf-splitter", reason: "Extract only the pages you need before or after merging." },
      { slug: "jpg-to-pdf", reason: "Turn photos or scanned images into a PDF you can merge." },
    ],
  },
  "pdf-splitter": {
    title: "PDF Splitter: Split a PDF or Extract Pages",
    heading: "Split PDF Files",
    intro:
      "Take the pages you need out of a PDF, or break it into several smaller files: one per page, every few pages, or by ranges you choose. Your PDF is split in your browser and never uploaded.",
    steps: [
      {
        title: "Choose your PDF",
        text: `Drag a PDF into the box or select it from your device, up to ${formatBytes(MAX_FILE_SIZE_BYTES.pdf)}. The tool checks it and shows every page as a numbered tile.`,
      },
      {
        title: "Pick how to split it",
        text: "Extract chosen pages into one new PDF, save every page as its own file, split into parts of the same length, or type your own ranges.",
      },
      {
        title: "Choose the pages",
        text: "Click page tiles or type numbers and ranges such as 1-3, 5, 8- (page 8 to the end). The tiles and summary show exactly which pages go into each file.",
      },
      {
        title: "Split and download",
        text: "Create the files, then download them one by one or all together in a ZIP. You can go back and change the pages and split again.",
      },
    ],
    faq: [
      {
        question: "Is my PDF uploaded when I split it?",
        answer:
          "No. Your browser splits the file on your device with the open-source pdf-lib library. The PDF is never sent to our servers, so private documents stay private.",
      },
      {
        question: "What's the difference between extracting and splitting?",
        answer:
          "Extracting creates one new PDF with only the pages you choose, for example pages 2 and 5 from a long report. Splitting creates several PDFs that each hold part of the document, for example one file for every page or every 10 pages.",
      },
      {
        question: "How do I write page ranges?",
        answer:
          "Use single numbers and ranges separated by commas: “1-3, 5, 8-” means pages 1 to 3, page 5, and page 8 to the end. With custom ranges, each item becomes its own file, in the order you type them; the same page can appear in more than one file.",
      },
      {
        question: "Will the split pages lose quality?",
        answer:
          "No. Pages are copied exactly as they are, not converted to images, so text stays sharp and searchable, and each page keeps its size and rotation.",
      },
      {
        question: "How do I download many files at once?",
        answer:
          "When the split creates more than one file, “Download all as ZIP” saves them in a single ZIP file. File names include their page numbers, for example report-pages-01-10.pdf, so they sort in page order.",
      },
      {
        question: "Can I remove pages from a PDF with this tool?",
        answer:
          "Yes. Choose “Extract pages” and select every page except the ones you want to remove. The new PDF contains only the selected pages, in their original order.",
      },
      {
        question: "Why can't I open a password-protected PDF?",
        answer:
          "Protected PDFs are encrypted, so their pages can't be copied without unlocking them. Open the file in a PDF reader where you know the password, save or print it as a new PDF without protection, and split that copy.",
      },
      {
        question: "Are there any limits?",
        answer: `The PDF can be up to ${formatBytes(MAX_FILE_SIZE_BYTES.pdf)}, and one split can create up to ${MAX_SPLIT_FILES.toLocaleString("en")} files. Bookmarks and fillable form fields from the original may not be carried over into the new files.`,
      },
    ],
    related: [
      { slug: "pdf-merger", reason: "Combine the pages you extracted with other PDFs." },
      { slug: "jpg-to-pdf", reason: "Turn images into a PDF, for example to replace a page." },
    ],
  },
  "passport-photo-resizer": {
    title: "Passport Photo Resizer: Crop to 35×45 mm or 2×2 in",
    heading: "Resize and Crop Passport Photos",
    intro:
      "Frame your photo, pick a common size such as 35 × 45 mm or 2 × 2 inches or enter your own, and download a JPEG or PNG ready to print or upload. Your photo is edited in your browser and never uploaded.",
    steps: [
      {
        title: "Choose a photo",
        text: `Select or drag in a JPG, PNG or WebP photo, up to ${maxImage}. On a phone you can pick one from your gallery or take a new one. Photos taken sideways are turned the right way up automatically, and you can rotate them yourself.`,
      },
      {
        title: "Set the size you need",
        text: "Pick a preset or enter a custom width and height in millimetres, inches or pixels. For print sizes, the resolution (300 dpi by default) decides the pixel size and is saved in the file.",
      },
      {
        title: "Frame your face",
        text: "Drag the frame to move it and drag a corner, or use the slider, to resize it. The frame keeps the exact shape of your chosen size. The optional face guide helps you centre your head; with a keyboard, focus the frame and use the arrow keys and + or −.",
      },
      {
        title: "Create and download",
        text: "Choose JPEG or PNG and a colour for any empty space, then create the photo. Check it against your document's rules, download it, or go back to adjust the crop or size.",
      },
    ],
    faq: [
      {
        question: "Will my photo be accepted for a passport or visa?",
        answer:
          "This tool can't guarantee that. It produces a photo at the exact size you choose, but official rules also cover head size and position, background, lighting, expression, glasses and how recent the photo is, and they differ between countries and documents and change over time. Always check the current requirements published by the authority that issues your document, and follow them when taking and cropping the photo.",
      },
      {
        question: "Which size should I choose?",
        answer:
          "Use the size stated in the official instructions for your application. The presets are common sizes listed by their dimensions only, such as 35 × 45 mm or 2 × 2 inches, because the same size is used by many countries and documents. If your size isn't listed, choose Custom size and type it in millimetres, inches or pixels.",
      },
      {
        question: "Can this tool change the background to white?",
        answer:
          "No. It doesn't detect or remove the background behind you. The background colour you choose fills any space where the frame extends past the edge of your photo, and any transparent areas in a PNG. For a plain background, take the photo in front of a smooth, evenly lit, light-coloured wall.",
      },
      {
        question: "What does dpi mean, and how do I print the photo at the right size?",
        answer:
          "Dpi (dots per inch) links pixels to a printed size: 35 × 45 mm at 300 dpi is 413 × 531 pixels. The tool saves the dpi in the file, so most printing software prints it at the intended size. When printing, choose “actual size” or 100% rather than “fit to page”, and measure the first print with a ruler.",
      },
      {
        question: "Does an online application need a size in pixels?",
        answer:
          "Many online forms give a size in pixels and a maximum file size instead of millimetres. Choose Pixels as the unit and enter the width and height they ask for. If the file is too big, reduce it with our Image Compressor, which can aim for a target size, and check the result still looks sharp.",
      },
      {
        question: "Is my photo uploaded anywhere?",
        answer:
          "No. Your photo is opened, cropped and saved by your own browser using the Canvas API. It never leaves your device, which matters for a photo of your face that may be used for identity documents.",
      },
      {
        question: "Does it work on my phone?",
        answer:
          "Yes. The page works in modern mobile browsers: drag the frame with one finger, drag a corner to resize it, or use the Frame size slider for finer control. The finished photo downloads to your phone's Downloads folder or Files app.",
      },
      {
        question: "Why does it warn that my photo will be enlarged?",
        answer:
          "The warning appears when the part of the photo inside the frame has fewer pixels than the output size, so the tool has to stretch it and it may look soft. Make the frame larger, use a lower resolution, or take a sharper photo from closer.",
      },
      {
        question: "Any tips for taking a good ID photo?",
        answer:
          "Stand about a metre in front of a plain, light wall, with soft, even light on your face and no shadows behind you. Ask someone else to take the photo at eye level, look straight at the camera with a neutral expression, and keep the camera's zoom at its normal setting. Leave space around your head so you can crop it to the right size here.",
      },
    ],
    related: [
      {
        slug: "image-compressor",
        reason: "Meet an online form's file size limit, such as 100 KB.",
      },
      {
        slug: "image-resizer",
        reason: "Resize a photo to exact pixels without cropping it to a set shape.",
      },
      {
        slug: "jpg-to-pdf",
        reason: "Put your photo and documents into one PDF for an application.",
      },
    ],
  },
};
