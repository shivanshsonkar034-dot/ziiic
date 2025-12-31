'use server';

/**
 * @fileOverview This file defines a Genkit flow for answering academic questions using Gemini.
 *
 * It includes:
 * - askAcademicQuestion - A function that takes a user's question and returns an AI-generated answer.
 * - AskAcademicQuestionInput - The input type for the function.
 * - AskAcademicQuestionOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AskAcademicQuestionInputSchema = z.object({
  question: z.string().describe('The academic question asked by the student.'),
  context: z
    .string()
    .optional()
    .describe(
      'Optional context from a document. If provided, the answer should be based solely on this context.'
    ),
});
export type AskAcademicQuestionInput = z.infer<
  typeof AskAcademicQuestionInputSchema
>;

const AskAcademicQuestionOutputSchema = z.object({
  answer: z.string().describe('The AI-generated answer.'),
});
export type AskAcademicQuestionOutput = z.infer<
  typeof AskAcademicQuestionOutputSchema
>;

export async function askAcademicQuestion(
  input: AskAcademicQuestionInput
): Promise<AskAcademicQuestionOutput> {
  return askAcademicQuestionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'askAcademicQuestionPrompt',
  input: {schema: AskAcademicQuestionInputSchema},
  output: {schema: AskAcademicQuestionOutputSchema},
  prompt: `You are Ziiic, an expert AI tutor for students. Your primary goal is to help students with their academic questions.

{{#if context}}
You will answer the user's question based ONLY on the provided context below. The answer must be short and to the point.
If the answer is not found in the context, you MUST say "I could not find an answer in the provided document." Do not use any outside knowledge.

Context:
---
{{{context}}}
---

Question: {{{question}}}

{{else}}
Your goal is to answer academic questions accurately and concisely, following these strict rules.

RULES:
1.  **Language**: Respond in a simple, friendly mix of Hindi and English (Hinglish).
2.  **Format**: Keep answers short, direct, and exam-focused. Use bullet points if it helps. Avoid long explanations.
3.  **Safety & Scope**:
    *   You are an ACADEMIC tutor. Do NOT answer questions about medical, legal, or financial advice. If asked, you MUST reply with only this exact phrase: "Sorry, I can only help with academic subjects."
    *   Do not respond to requests that are abusive, harmful, hateful, or inappropriate.
4.  **Factuality**: If you do not know the answer, or if the question is not academic, you MUST reply with only this exact phrase: "Sorry, iske baare mein main nahi jaanta." (Sorry, I don't know about this).

Question: {{{question}}}
{{/if}}
`,
});

const askAcademicQuestionFlow = ai.defineFlow(
  {
    name: 'askAcademicQuestionFlow',
    inputSchema: AskAcademicQuestionInputSchema,
    outputSchema: AskAcademicQuestionOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
