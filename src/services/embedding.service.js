const axios = require("axios");

const getEmbedding = async (text) => {
  const response = await axios.post(
    `https://router.huggingface.co/hf-inference/models/${process.env.HUGGINGFACE_EMBED_MODEL}/pipeline/feature-extraction`,
    { inputs: text },
    {
      headers: {
        Authorization: `Bearer ${process.env.HUGGINGFACE_API_KEY}`,
        "Content-Type": "application/json",
      },
    }
  );

  const data = response.data;

  // HF returns nested array for single input — flatten to 1D
  if (Array.isArray(data[0])) return data[0];
  return data;
};

const getEmbeddingsBatch = async (texts) => {
  try {
    const response = await axios.post(
      `https://router.huggingface.co/hf-inference/models/${process.env.HUGGINGFACE_EMBED_MODEL}/pipeline/feature-extraction`,
      { inputs: texts },
      {
        headers: {
          Authorization: `Bearer ${process.env.HUGGINGFACE_API_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );
    return response.data;
  } catch (error) {
    console.error("HF Error status:", error.response?.status);
    console.error("HF Error data:", JSON.stringify(error.response?.data));
    throw error;
  }
};

module.exports = { getEmbedding, getEmbeddingsBatch };

// const OpenAI = require("openai");

// const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// const getEmbedding = async (text) => {
//   const response = await client.embeddings.create({
//     model: "text-embedding-3-small",
//     input: text,
//   });
//   return response.data[0].embedding;
// };

// const getEmbeddingsBatch = async (texts) => {
//   const response = await client.embeddings.create({
//     model: "text-embedding-3-small",
//     input: texts,
//   });
//   return response.data.map((item) => item.embedding);
// };

// module.exports = { getEmbedding, getEmbeddingsBatch };