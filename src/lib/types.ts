export type Question = {
  questionText: string;
  options: string[];
  correctAnswer: string;
  questionType: 'multiple-choice' | 'true-false' | 'short-answer';
  userAnswer?: string;
  isCorrect?: boolean;
};
