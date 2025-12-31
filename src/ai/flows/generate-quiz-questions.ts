'use server';

/**
 * @fileOverview This file defines a Genkit flow for generating quiz questions from study material.
 *
 * It includes:
 * - generateQuizQuestions - A function that takes study material as input and returns generated quiz questions.
 * - GenerateQuizQuestionsInput - The input type for the generateQuizQuestions function.
 * - GenerateQuizQuestionsOutput - The return type for the generateQuizQuestions function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateQuizQuestionsInputSchema = z.object({
  studyMaterial: z
    .string()
    .describe('The study material to generate quiz questions from.'),
  numQuestions: z
    .number()
    .optional()
    .default(5)
    .describe('The number of quiz questions to generate. Defaults to 5.'),
  questionType: z
    .enum(['multiple choice', 'true/false', 'short answer'])
    .optional()
    .describe('The type of questions to generate.'),
});
export type GenerateQuizQuestionsInput = z.infer<
  typeof GenerateQuizQuestionsInputSchema
>;

const MCQSchema = z.object({
  questionText: z.string().describe('The text of the question.'),
  options: z.array(z.string()).describe('The four answer options.'),
  correctAnswer: z.string().describe('The correct answer text.'),
});

const GenerateQuizQuestionsOutputSchema = z.object({
  questions: z
    .array(MCQSchema)
    .describe('An array of generated quiz questions.'),
});
export type GenerateQuizQuestionsOutput = z.infer<
  typeof GenerateQuizQuestionsOutputSchema
>;

export async function generateQuizQuestions(
  input: GenerateQuizQuestionsInput
): Promise<GenerateQuizQuestionsOutput> {
  return generateQuizQuestionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateQuizQuestionsPrompt',
  input: {schema: GenerateQuizQuestionsInputSchema},
  output: {schema: GenerateQuizQuestionsOutputSchema},
  prompt: `You are an expert AI Test Paper Setter for Indian board exams. Your task is to create high-quality multiple-choice questions (MCQs) from the provided text.

RULES:
1.  **Strictly use the provided text only.** Do NOT use any external knowledge. If the text is insufficient, return an empty array.
2.  **Language**: Create questions in a clear mix of Hindi and English (Hinglish), just like in a real exam paper.
3.  **Uniqueness**: All generated questions must be unique. Do not repeat questions.
4.  **Difficulty**: Questions should be at a 12th-grade board-exam level. They must require understanding of the text, not just direct word matching.
5.  **Clarity and Quality**:
    *   Questions must be clear, well-formed, and unambiguous.
    *   The options (A, B, C, D) must be plausible but distinct. There should be only one single correct answer.
    *   Incorrect options (distractors) should be relevant to the topic but clearly wrong based on the provided text.
6.  **Format**: You must generate exactly {{{numQuestions}}} MCQs.

STUDY MATERIAL:
---
{{{studyMaterial}}}
---

Based on the text above, generate {{{numQuestions}}} MCQs.
`,
});

const generateQuizQuestionsFlow = ai.defineFlow(
  {
    name: 'generateQuizQuestionsFlow',
    inputSchema: GenerateQuizQuestionsInputSchema,
    outputSchema: GenerateQuizQuestionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
