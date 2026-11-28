const { Pinecone } = require("@pinecone-database/pinecone");

let index = null;

const getPineconeIndex = async () => {
  if (index) return index;

  const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
  index = pc.index(process.env.PINECONE_INDEX, process.env.PINECONE_HOST);
  return index;
};

const upsertVectors = async (vectors) => {
  const index = await getPineconeIndex();
  const BATCH_SIZE = 100;

  for (let i = 0; i < vectors.length; i += BATCH_SIZE) {
    const batch = vectors.slice(i, i + BATCH_SIZE);
    await index.upsert(batch);
  }
};

const querySimilar = async (embedding, chatId, topK = 5) => {
  const index = await getPineconeIndex();

  const result = await index.query({
    vector: embedding,
    topK,
    filter: { chatId: { $eq: chatId } },
    includeMetadata: true,
  });

  return result.matches || [];
};

const deleteByChat = async (chatId) => {
  try {
    const index = await getPineconeIndex();
    await index.deleteMany({ filter: { chatId: { $eq: chatId } } });
  } catch (err) {
    console.warn("Pinecone deleteByChat warning:", err.message);
  }
};

module.exports = { upsertVectors, querySimilar, deleteByChat };
