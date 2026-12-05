import { MAX_FILE_SIZE_BYTES, formatBytes } from "@/lib/files/validation";
import { type FaqItem } from "@/types/content";

/** Home page copy that is plain data, kept apart from layout. */

export const homeFaq: readonly FaqItem[] = [
  {
    question: "Are DocPicTools tools free to use?",
    answer:
      "Yes. Every tool is free, with no account, no subscription and no watermark added to your files.",
  },
  {
    question: "Are my files uploaded to a server?",
    answer:
      "No. Your files are opened and processed by your own web browser, on your device. They are not uploaded to our servers, and we never see or store them.",
  },
  {
    question: "Do I need to install any software?",
    answer:
      "No. The tools run in any modern browser, such as Chrome, Edge, Firefox or Safari, on Windows, macOS, Linux, Android and iOS.",
  },
  {
    question: "Which file formats are supported?",
    answer:
      "Image tools accept JPG, PNG and WebP files. PDF tools accept standard PDF documents. Each tool page lists the exact formats it supports.",
  },
  {
    question: "Is there a file size limit?",
    answer: `Each image can be up to ${formatBytes(MAX_FILE_SIZE_BYTES.image)} and each PDF up to ${formatBytes(MAX_FILE_SIZE_BYTES.pdf)}. Because processing happens on your device, very large files can be slower on older phones and computers.`,
  },
  {
    question: "Can I use DocPicTools on my phone?",
    answer:
      "Yes. Every page is designed for phones and tablets as well as desktops. You can pick files from your gallery, camera roll or file manager.",
  },
  {
    question: "Why are some tools marked “Coming soon”?",
    answer:
      "We are building the tools one at a time and only switch a tool on once it works reliably. Until then, its page explains what it will do.",
  },
];
