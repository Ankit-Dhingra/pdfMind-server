const Groq = require("groq-sdk");

const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

// "llama-3.1-8b-instant"
const chatStream = async (messages, onChunk, onDone) => {
  const stream = await client.chat.completions.create({
    model: "llama-3.1-8b-instant",
    messages,
    stream: true,
    temperature: 0.3,
  });

  let fullResponse = "";

  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content || "";
    if (content) {
      fullResponse += content;
      onChunk(content);
    }
  }

  onDone(fullResponse);
};

module.exports = { chatStream };