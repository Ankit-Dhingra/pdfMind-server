const buildPrompt = (chunks, question, chatHistory) => {
  const context = chunks
    .map(
      (match) =>
        `[Page ${match.metadata.pageNumber}, Lines ${match.metadata.startLine}-${match.metadata.endLine}]: ${match.metadata.text}`
    )
    .join("\n\n");

  // Only pass clean previous messages — no context injection in history
  const historyMessages = chatHistory.map((msg) => ({
    role: msg.role,
    // For assistant messages keep full content
    // For user messages only keep the question, not the context prompt
    content: msg.role === "user" ? msg.content : msg.content,
  }));

  const systemPrompt = `You are a helpful assistant that answers questions strictly based on the provided PDF context.

Rules:
- Only use the provided context to answer
- If the answer is not found in context, say "Not found in the document"
- Always include source references at the end of your answer in this format:

Sources:
- Page X, Lines Y-Z: "relevant quoted snippet"

Be concise and clear.`;

  const userPrompt = `Context:
${context}

Question: ${question}`;

  return { systemPrompt, historyMessages, userPrompt };
};

module.exports = { buildPrompt };