// src/ai/flows/personalized-study-recommendations.ts
'use server';

/**
 * @fileOverview Provides personalized study recommendations based on quiz performance.
 *
 * - generateStudyRecommendations - A function that generates study recommendations.
 * - StudyRecommendationsInput - The input type for the generateStudyRecommendations function.
 * - StudyRecommendationsOutput - The return type for the generateStudyRecommendations function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const StudyRecommendationsInputSchema = z.object({
  quizPerformanceData: z
    .string()
    .describe(
      'A string containing data about the user\u2019s quiz performance.  Include the subject, topics, scores, and any identified weaknesses.'
    ),
  studyMaterials: z.string().describe('The study material to focus on.'),
});
export type StudyRecommendationsInput = z.infer<typeof StudyRecommendationsInputSchema>;

const StudyRecommendationsOutputSchema = z.object({
  recommendations: z.string().describe('Personalized study recommendations.'),
});
export type StudyRecommendationsOutput = z.infer<typeof StudyRecommendationsOutputSchema>;

export async function generateStudyRecommendations(
  input: StudyRecommendationsInput
): Promise<StudyRecommendationsOutput> {
  return generateStudyRecommendationsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'studyRecommendationsPrompt',
  input: {schema: StudyRecommendationsInputSchema},
  output: {schema: StudyRecommendationsOutputSchema},
  prompt: `You are an AI study assistant. Analyze the student's quiz performance and study materials and provide personalized study recommendations.

Quiz Performance Data: {{{quizPerformanceData}}}
Study Materials: {{{studyMaterials}}}

Provide specific recommendations on what to study and how to improve understanding.
`,
});

const generateStudyRecommendationsFlow = ai.defineFlow(
  {
    name: 'generateStudyRecommendationsFlow',
    inputSchema: StudyRecommendationsInputSchema,
    outputSchema: StudyRecommendationsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
