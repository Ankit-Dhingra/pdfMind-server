const fs = require("fs");
const pdf = require("pdf-parse");

const CHUNK_SIZE = 1000;
const CHUNK_OVERLAP = 200;

const parsePDF = async (filePath) => {
  const dataBuffer = fs.readFileSync(filePath);

  const options = {
    pagerender: async (pageData) => {
      const textContent = await pageData.getTextContent();
      return textContent.items.map((item) => item.str).join(" ");
    },
  };

  const pdfData = await pdf(dataBuffer, options);
  const text = pdfData.text;

  // Split into pages by double newline
  const pages = text.split("\n\n").filter((p) => p.trim().length > 0);

  const allChunks = [];

  pages.forEach((pageText, pageIndex) => {
    const chunks = chunkText(pageText, pageIndex + 1);
    allChunks.push(...chunks);
  });

  return allChunks;
};

const chunkText = (text, pageNumber) => {
  const chunks = [];
  const lines = text.split("\n").map((l) => l.trim()).filter((l) => l.length > 0);

  let currentChunk = "";
  let startLine = 1;
  let currentLine = 1;

  for (let i = 0; i < lines.length; i++) {
    currentChunk += (currentChunk ? " " : "") + lines[i];
    currentLine++;

    if (currentChunk.length >= CHUNK_SIZE) {
      chunks.push({
        text: currentChunk.trim(),
        pageNumber,
        startLine,
        endLine: currentLine - 1,
      });

      currentChunk = currentChunk.slice(-CHUNK_OVERLAP);
      startLine = currentLine - 1;
    }
  }

  if (currentChunk.trim()) {
    chunks.push({
      text: currentChunk.trim(),
      pageNumber,
      startLine,
      endLine: currentLine - 1,
    });
  }

  return chunks;
};

module.exports = { parsePDF };