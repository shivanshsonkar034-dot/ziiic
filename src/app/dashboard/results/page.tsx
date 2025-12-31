'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getStudyRecommendations } from '@/lib/actions';
import type { Question } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { CheckCircle, XCircle, Bot, Loader2, Sparkles, Home } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';

export default function ResultsPage() {
  const router = useRouter();
  const [results, setResults] = useState<Question[]>([]);
  const [score, setScore] = useState(0);
  const [isClient, setIsClient] = useState(false);
  const [recommendations, setRecommendations] = useState('');
  const [isRecsLoading, setIsRecsLoading] = useState(false);

  useEffect(() => {
    setIsClient(true);
    const resultsData = localStorage.getItem('ziiic-quiz-results');
    if (resultsData) {
      const parsedResults: Question[] = JSON.parse(resultsData);
      let correctAnswers = 0;
      const evaluatedResults = parsedResults.map(q => {
        // Simple evaluation for multiple choice and true/false
        const isCorrect = q.questionType !== 'short-answer' && q.userAnswer === q.correctAnswer;
        if(isCorrect) correctAnswers++;
        return {...q, isCorrect};
      });

      setResults(evaluatedResults);
      setScore((correctAnswers / parsedResults.filter(q => q.questionType !== 'short-answer').length) * 100);
    }
  }, []);

  const handleGetRecommendations = async () => {
    setIsRecsLoading(true);
    const performanceData = results.map(q => 
        `Question: "${q.questionText}" - Your Answer: "${q.userAnswer}" - Correct: ${q.isCorrect === undefined ? 'N/A (short answer)' : q.isCorrect}`
    ).join('\n');
    const studyMaterials = localStorage.getItem('ziiic-study-material') || 'No material found.';
    
    try {
      const recs = await getStudyRecommendations({
        quizPerformanceData: `Score: ${score.toFixed(0)}%. \nPerformance on questions:\n${performanceData}`,
        studyMaterials
      });
      setRecommendations(recs);
    } catch (error) {
      setRecommendations('Sorry, I was unable to generate recommendations. Please try again.');
    } finally {
      setIsRecsLoading(false);
    }
  };

  if (!isClient) {
    return null; // Render nothing on the server
  }

  if (results.length === 0) {
    return (
      <div className="text-center">
        <Alert>
          <AlertTitle>No results found</AlertTitle>
          <AlertDescription>It looks like you haven't completed a quiz yet.</AlertDescription>
        </Alert>
        <Button onClick={() => router.push('/dashboard')} className="mt-4">
          <Home className="mr-2 h-4 w-4" /> Back to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <Card className="mb-6 text-center">
        <CardHeader>
          <CardTitle className="font-headline text-3xl">Quiz Complete!</CardTitle>
          <CardDescription>Here's how you did.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative mx-auto h-48 w-48">
             <svg className="h-full w-full" viewBox="0 0 36 36">
                <path
                    className="stroke-current text-secondary"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    strokeWidth="3"
                    fill="none"
                />
                <path
                    className="stroke-current text-primary"
                    strokeDasharray={`${score}, 100`}
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    strokeWidth="3"
                    fill="none"
                    strokeLinecap="round"
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-bold font-headline">{score.toFixed(0)}%</span>
                <span className="text-muted-foreground">Score</span>
            </div>
          </div>
          <div className="mt-6">
            <Dialog>
              <DialogTrigger asChild>
                <Button onClick={handleGetRecommendations} size="lg" className="bg-accent hover:bg-accent/90 text-accent-foreground">
                  <Sparkles className="mr-2 h-5 w-5" />
                  Get AI Study Recommendations
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 font-headline text-xl">
                    <Bot /> AI Study Guide
                  </DialogTitle>
                  <DialogDescription>
                    Based on your performance, here are some areas to focus on.
                  </DialogDescription>
                </DialogHeader>
                <ScrollArea className="max-h-[60vh] p-1">
                    <div className="prose prose-sm dark:prose-invert whitespace-pre-wrap p-4">
                    {isRecsLoading ? (
                        <div className="flex items-center justify-center h-40">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        </div>
                    ) : (
                        recommendations
                    )}
                    </div>
                </ScrollArea>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>

      <h2 className="font-headline text-2xl font-bold mb-4">Review Your Answers</h2>
      <div className="space-y-4">
        {results.map((q, index) => (
          <Card key={index}>
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                {q.questionType !== 'short-answer' ? (
                  q.isCorrect ? (
                    <CheckCircle className="h-5 w-5 text-green-500 mt-1 flex-shrink-0" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-500 mt-1 flex-shrink-0" />
                  )
                ) : (
                    <div className="h-5 w-5 bg-muted rounded-full mt-1 flex-shrink-0" />
                )}
                <div>
                  <p className="font-medium">{q.questionText}</p>
                  <p className="text-sm mt-2">Your answer: <span className={q.isCorrect ? 'text-green-600' : 'text-red-600'}>{q.userAnswer || "No answer"}</span></p>
                  {!q.isCorrect && q.questionType !== 'short-answer' && (
                    <p className="text-sm mt-1">Correct answer: <span className="text-green-600">{q.correctAnswer}</span></p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="mt-8 text-center">
        <Button onClick={() => router.push('/dashboard')}>
            <Home className="mr-2 h-4 w-4" /> Create Another Quiz
        </Button>
      </div>
    </div>
  );
}
