'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { getQuizQuestions } from '@/lib/actions';
import type { Question } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Textarea } from '@/components/ui/textarea';
import { useUser, useFirestore } from '@/firebase';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { collection, serverTimestamp } from 'firebase/firestore';

function QuizComponent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useUser();
  const firestore = useFirestore();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quizId, setQuizId] = useState<string | null>(null);

  useEffect(() => {
    const fetchQuestions = async () => {
      if (!user || !firestore) {
        setError('You must be logged in to start a quiz.');
        setIsLoading(false);
        return;
      }
      
      const studyMaterial = localStorage.getItem('ziiic-study-material');
      const numQuestions = Number(searchParams.get('numQuestions')) || 5;
      const questionType = (searchParams.get('questionType') as 'multiple choice' | 'true/false' | 'short answer') || 'multiple choice';

      if (!studyMaterial) {
        setError('Study material not found. Please go back and try again.');
        setIsLoading(false);
        return;
      }

      try {
        const generatedQuestions = await getQuizQuestions({ studyMaterial, numQuestions, questionType });
        
        if (generatedQuestions.length === 0) {
            throw new Error("The AI couldn't generate questions from the provided material.");
        }

        const quizData = {
          userId: user.uid,
          questionIds: generatedQuestions.map((q, i) => `${Date.now()}-${i}`), // Dummy IDs
          creationDate: serverTimestamp(),
          quizSettings: `${numQuestions} questions, ${questionType}`,
        };

        const quizzesColRef = collection(firestore, 'users', user.uid, 'quizzes');
        const quizDocRef = await addDocumentNonBlocking(quizzesColRef, quizData);
        setQuizId(quizDocRef.id);

        const questionsWithAnswers = generatedQuestions.map(q => ({...q, userAnswer: ''}));
        setQuestions(questionsWithAnswers);

        if (questionsWithAnswers.length > 0) {
          setSelectedAnswer(questionsWithAnswers[0].userAnswer || '');
        }

      } catch (e: any) {
        setError(e.message || 'An unknown error occurred while generating the quiz.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchQuestions();
  }, [searchParams, user, firestore]);

  const handleNext = () => {
    const newQuestions = [...questions];
    newQuestions[currentQuestionIndex].userAnswer = selectedAnswer;
    setQuestions(newQuestions);

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setSelectedAnswer(questions[currentQuestionIndex + 1].userAnswer || '');
    } else {
      // Quiz finished
      localStorage.setItem('ziiic-quiz-results', JSON.stringify(newQuestions));
      router.push(`/dashboard/results?quizId=${quizId}`);
    }
  };
  
  const handlePrev = () => {
    const newQuestions = [...questions];
    newQuestions[currentQuestionIndex].userAnswer = selectedAnswer;
    setQuestions(newQuestions);
    
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
      setSelectedAnswer(questions[currentQuestionIndex - 1].userAnswer || '');
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full space-y-4 max-w-2xl mx-auto">
        <Card className='w-full'>
          <CardHeader>
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-10 w-full mt-2" />
          </CardHeader>
          <CardContent className="space-y-4">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
          </CardContent>
        </Card>
        <div className='text-center'>
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-2 mx-auto" />
            <p className="text-lg text-muted-foreground font-headline">Generating your quiz...</p>
            <p className="text-sm text-muted-foreground">This may take a moment.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
        <Button variant="outline" className="mt-4" onClick={() => router.push('/dashboard')}>Go to Dashboard</Button>
      </Alert>
    );
  }

  if (questions.length === 0) {
    return (
        <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>No Questions Generated</AlertTitle>
            <AlertDescription>The AI was unable to generate questions from the provided material. Please try again with a different text.</AlertDescription>
             <Button variant="outline" className="mt-4" onClick={() => router.push('/dashboard')}>Go to Dashboard</Button>
        </Alert>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex) / questions.length) * 100;

  return (
    <div className="max-w-2xl mx-auto">
      <Progress value={progress} className="mb-4" />
      <Card>
        <CardHeader>
          <CardTitle className="font-headline text-xl">
            Question {currentQuestionIndex + 1} of {questions.length}
          </CardTitle>
          <CardDescription className="text-lg pt-4 leading-relaxed">
            {currentQuestion.questionText}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {currentQuestion.questionType === 'multiple-choice' && (
             <RadioGroup value={selectedAnswer} onValueChange={setSelectedAnswer} className="space-y-4">
                {currentQuestion.options.map((option, index) => (
                  <Label key={index} className="flex items-center space-x-3 p-4 border rounded-md has-[:checked]:border-primary has-[:checked]:shadow-sm cursor-pointer transition-all">
                    <RadioGroupItem value={option} id={`option-${index}`} />
                    <span>{option}</span>
                  </Label>
                ))}
            </RadioGroup>
          )}
          {currentQuestion.questionType === 'true-false' && (
             <RadioGroup value={selectedAnswer} onValueChange={setSelectedAnswer} className="space-y-4">
              {['True', 'False'].map((option, index) => (
                  <Label key={index} className="flex items-center space-x-3 p-4 border rounded-md has-[:checked]:border-primary has-[:checked]:shadow-sm cursor-pointer transition-all">
                    <RadioGroupItem value={option} id={`option-${index}`} />
                    <span>{option}</span>
                  </Label>
                ))}
            </RadioGroup>
          )}
           {currentQuestion.questionType === 'short-answer' && (
             <Textarea 
                value={selectedAnswer} 
                onChange={(e) => setSelectedAnswer(e.target.value)} 
                placeholder="Type your answer here..."
                className="min-h-[100px]"
            />
          )}
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button variant="outline" onClick={handlePrev} disabled={currentQuestionIndex === 0}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Previous
          </Button>
          <Button onClick={handleNext} className="bg-accent hover:bg-accent/90 text-accent-foreground">
            {currentQuestionIndex < questions.length - 1 ? 'Next' : 'Finish Quiz'}
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

export default function QuizPage() {
    return (
        <Suspense fallback={<Loader2 className='h-8 w-8 animate-spin mx-auto' />}>
            <QuizComponent />
        </Suspense>
    )
}
