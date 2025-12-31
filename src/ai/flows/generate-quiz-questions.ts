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
  numQuestions: z.number().optional().default(5).describe('The number of quiz questions to generate. Defaults to 5.'),
  questionType: z.enum(['multiple choice', 'true/false', 'short answer']).optional().describe('The type of questions to generate.'),
});
export type GenerateQuizQuestionsInput = z.infer<
  typeof GenerateQuizQuestionsInputSchema
>;

const GenerateQuizQuestionsOutputSchema = z.object({
  questions: z.array(z.string()).describe('The generated quiz questions.'),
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
  prompt: `You are an AI quiz generator. Generate {{{numQuestions}}} quiz questions from the following study material. The questions should assess the student's understanding of the subject.

Study Material: {{{studyMaterial}}}

{{#if questionType}}Question Type: {{{questionType}}}.{{/if}}

Output the questions as a JSON array of strings.

For example:

{
  "questions": [
    "Question 1",
    "Question 2",
    "Question 3"
  ]
}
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
