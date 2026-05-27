import OpenAI from 'openai';

let client;

export function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error('Please define OPENAI_API_KEY in your environment variables.');
  }

  if (!client) {
    client = new OpenAI({ apiKey });
  }

  return client;
}

export function getOpenAIModel(defaultModel = 'gpt-4.1-mini') {
  return process.env.OPENAI_MODEL || defaultModel;
}
