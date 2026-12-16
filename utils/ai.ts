import {
  ChatGoogleGenerativeAI,
  GoogleGenerativeAIEmbeddings,
} from '@langchain/google-genai'
import { ChatOllama, OllamaEmbeddings } from '@langchain/ollama'
import { Document } from '@langchain/core/documents'
import {
  StringOutputParser,
  StructuredOutputParser,
} from '@langchain/core/output_parsers'
import { PromptTemplate } from '@langchain/core/prompts'
import { MemoryVectorStore } from 'langchain/vectorstores/memory'
import z from 'zod'

type Entry = { id: string; content: string; createdAt: Date }

const useGemini = process.env.AI_PROVIDER === 'gemini'

const createModel = ({ json = false } = {}) =>
  useGemini
    ? new ChatGoogleGenerativeAI({
        model: 'gemini-3.5-flash-lite',
        temperature: 0,
        json,
      })
    : new ChatOllama({
        model: 'llama3.2',
        temperature: 0,
        format: json ? 'json' : undefined,
      })

const createEmbeddings = () =>
  useGemini
    ? new GoogleGenerativeAIEmbeddings({ model: 'gemini-embedding-2' })
    : new OllamaEmbeddings({ model: 'nomic-embed-text' })

const parser = StructuredOutputParser.fromZodSchema(
  z.object({
    mood: z
      .string()
      .describe('the mood of the person who wrote the journal entry.'),
    summary: z.string().describe('quick summary of the entire entry.'),
    subject: z
      .string()
      .describe('the subject of the journal entry in less than six words.'),
    negative: z
      .boolean()
      .describe(
        'is the journal entry negative? (i.e. does it contain negative emotions?).',
      ),
    color: z
      .string()
      .describe(
        'a hexadecimal color code that represents the mood of the entry. Example #0101fe for blue representing happiness.',
      ),
    sentimentScore: z
      .number()
      .describe(
        'sentiment of the text and rated on a scale from -10 to 10, where -10 is extremely negative, 0 is neutral, and 10 is extremely positive.',
      ),
  }),
)

const analysisPrompt = new PromptTemplate({
  template:
    'Analyze the following journal entry. Follow the instructions and format your response to match the format instructions, no matter what!\n{format_instructions}\n{entry}',
  inputVariables: ['entry'],
  partialVariables: { format_instructions: parser.getFormatInstructions() },
})

const qaPrompt = PromptTemplate.fromTemplate(
  'Answer the question using only the journal entries below. If they do not contain the answer, say so.\n\n{context}\n\nQuestion: {question}',
)

export const analyze = async (content: string) => {
  const chain = analysisPrompt
    .pipe(createModel({ json: true }))
    .pipe(new StringOutputParser())
  const result = await chain.invoke({ entry: content })

  try {
    return await parser.parse(result)
  } catch (error) {
    console.log(error)
  }
}

export const qa = async (question: string, entries: Entry[]) => {
  const docs = entries.map(
    (entry) =>
      new Document({
        pageContent: entry.content,
        metadata: { id: entry.id, date: entry.createdAt },
      }),
  )
  const store = await MemoryVectorStore.fromDocuments(docs, createEmbeddings())
  const relevantDocs = await store.similaritySearch(question)
  const context = relevantDocs
    .map((doc) => `Date: ${doc.metadata.date}\n${doc.pageContent}`)
    .join('\n\n')

  return qaPrompt
    .pipe(createModel())
    .pipe(new StringOutputParser())
    .invoke({ context, question })
}
