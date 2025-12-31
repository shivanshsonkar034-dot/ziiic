'use server';

import {
  generateQuizQuestions as generateQuizQuestionsFlow,
  GenerateQuizQuestionsInput,
} from '@/ai/flows/generate-quiz-questions';
import {
  generateStudyRecommendations,
  StudyRecommendationsInput,
} from '@/ai/flows/personalized-study-recommendations';
import {
  askAcademicQuestion as askAcademicQuestionFlow,
  AskAcademicQuestionInput,
  AskAcademicQuestionOutput,
} from '@/ai/flows/ask-academic-question-flow';
import type { Question } from '@/lib/types';

function parseMultipleChoice(questionBlock: string): Omit<Question, 'questionType'> {
  const lines = questionBlock.trim().split('\n');
  const questionText = lines[0];
  const options = lines
    .slice(1, -1)
    .map(line => line.replace(/^[A-D]\)\s*/, ''));
  const answerLine = lines[lines.length - 1];
  const correctAnswerLetter = answerLine.replace('Answer: ', '').trim();
  const correctIndex = correctAnswerLetter.charCodeAt(0) - 'A'.charCodeAt(0);
  const correctAnswer = options[correctIndex];
  
  return { questionText, options, correctAnswer };
}

function parseTrueFalse(questionBlock: string): Omit<Question, 'questionType'> {
  const [questionText, answerLine] = questionBlock.trim().split('\n');
  const correctAnswer = answerLine.replace('Answer: ', '').trim();
  return { questionText, options: ['True', 'False'], correctAnswer };
}

function parseShortAnswer(questionBlock: string): Omit<Question, 'questionType'> {
    const [questionText] = questionBlock.trim().split('\n');
    return { questionText, options: [], correctAnswer: '' }; // No predefined answer for short answer
}


export async function getQuizQuestions(
  input: GenerateQuizQuestionsInput
): Promise<Question[]> {
  try {
    const result = await generateQuizQuestionsFlow(input);
    const questionType = input.questionType || 'multiple choice';

    if (!result.questions || result.questions.length === 0) {
      throw new Error('AI failed to generate questions.');
    }

    return result.questions.map(q => {
        switch (questionType) {
            case 'true/false':
                return { ...parseTrueFalse(q), questionType: 'true-false' };
            case 'short answer':
                return { ...parseShortAnswer(q), questionType: 'short-answer' };
            case 'multiple choice':
            default:
                return { ...parseMultipleChoice(q), questionType: 'multiple-choice' };
        }
    });
  } catch (error) {
    console.error('Error generating quiz questions:', error);
    throw new Error('Failed to generate quiz. The AI may be experiencing issues. Please try again later.');
  }
}

export async function getStudyRecommendations(input: StudyRecommendationsInput) {
  try {
    const result = await generateStudyRecommendations(input);
    if (!result.recommendations) {
        throw new Error('AI failed to generate recommendations.');
    }
    return result.recommendations;
  } catch (error) {
    console.error('Error generating study recommendations:', error);
    throw new Error('Failed to generate recommendations. Please try again.');
  }
}


export async function askAcademicQuestion(
  input: AskAcademicQuestionInput
): Promise<AskAcademicQuestionOutput> {
  try {
    const result = await askAcademicQuestionFlow(input);
    if (!result || !result.answer) {
      throw new Error('AI failed to provide a valid answer.');
    }
    return result;
  } catch (error) {
    console.error('Error getting academic answer:', error);
    throw new Error('Sorry, there was a problem connecting to the AI. Please check your network and try again.');
  }
}
