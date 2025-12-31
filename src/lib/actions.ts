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

function parseMultipleChoice(questionBlock: { questionText: string, options: string[], correctAnswer: string }): Omit<Question, 'questionType'> {
  return { 
    questionText: questionBlock.questionText, 
    options: questionBlock.options, 
    correctAnswer: questionBlock.correctAnswer 
  };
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

    if (!result || !result.questions || result.questions.length === 0) {
      throw new Error("The AI couldn't generate questions from the provided material. The content might be too short, unclear, or not suitable for creating a quiz.");
    }

    // Since the AI now returns a structured object, we can map it directly.
    if (questionType === 'multiple choice') {
        return result.questions.map(q => ({
            ...parseMultipleChoice(q),
            questionType: 'multiple-choice',
        }));
    }

    // This part is now less likely to be used but kept for safety.
    return (result.questions as unknown as string[]).map(q_str => {
        switch (questionType) {
            case 'true/false':
                return { ...parseTrueFalse(q_str), questionType: 'true-false' };
            case 'short answer':
                return { ...parseShortAnswer(q_str), questionType: 'short-answer' };
            default:
                return { questionText: q_str, options: [], correctAnswer: '', questionType: 'short-answer' };
        }
    });
  } catch (error: any) {
    console.error('Error generating quiz questions:', error);
    // Re-throw the specific error from the flow or a generic one
    throw new Error(error.message || 'Failed to generate quiz. The AI may be experiencing issues. Please try again later.');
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
