'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { getStorage, ref, getDownloadURL } from 'firebase/storage';
import * as pdfjsLib from 'pdfjs-dist/build/pdf';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.mjs';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Loader2, ArrowLeft, Sparkles, AlertCircle } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { chunkText } from '@/lib/utils';

// Set up the worker for pdf.js
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;
}

type Book = {
  id: string;
  bookTitle: string;
  bookFileUrl: string;
};

function GenerateQuizComponent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();
  const storage = getStorage();
  
  const bookId = searchParams.get('bookId');

  const [status, setStatus] = useState<
    'idle' | 'loading-book' | 'extracting' | 'generating' | 'error'
  >('loading-book');
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  const bookRef = useMemoFirebase(() => {
    if (!firestore || !bookId) return null;
    return doc(firestore, 'books', bookId);
  }, [firestore, bookId]);

  const { data: book, isLoading: isBookLoading, error: bookError } = useDoc<Book>(bookRef);

  useEffect(() => {
    if (isBookLoading || !book || !user) {
      return;
    }

    const generate = async () => {
      try {
        // 1. Get Download URL
        const pdfUrl = book.bookFileUrl;
        
        // 2. Extract Text
        setStatus('extracting');
        const loadingTask = pdfjsLib.getDocument(pdfUrl);
        
        loadingTask.onProgress = ({ loaded, total }) => {
            if (total) {
                setProgress((loaded / total) * 100);
            }
        };

        const pdf = await loadingTask.promise;
        const numPages = pdf.numPages;
        let fullText = '';

        for (let i = 1; i <= numPages; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          const pageText = textContent.items.map(item => 'str' in item ? item.str : '').join(' ');
          fullText += pageText + '\n\n';
          setProgress(100 + (i / numPages) * 100); // Show progress for page processing
        }

        if (fullText.trim().length < 100) {
            throw new Error('Could not extract enough text from the PDF. It might be an image-only document.');
        }

        // 3. Chunk the text
        const textChunks = chunkText(fullText);
        const studyMaterialForQuiz = textChunks[0]; // For this demo, we'll use the first chunk.

        // 4. Generate Quiz
        setStatus('generating');
        
        // Use localStorage to pass the large text content to the quiz page
        localStorage.setItem("ziiic-study-material", studyMaterialForQuiz);
        
        // For this demo, we'll use a fixed number of questions and type
        const query = new URLSearchParams({
            numQuestions: '5',
            questionType: 'multiple choice',
            source: 'book', // Indicate the source
        }).toString();

        router.push(`/dashboard/quiz?${query}`);

      } catch (err: any) {
        console.error("Quiz generation failed:", err);
        setError(err.message || 'An unknown error occurred during quiz generation.');
        setStatus('error');
        toast({
          variant: 'destructive',
          title: 'Failed to Generate Quiz',
          description: err.message || 'Please try again.',
        });
      }
    };

    generate();
  }, [book, isBookLoading, user, router, toast]);

  if (isBookLoading) {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-8 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
            </CardHeader>
            <CardContent>
                <div className="flex flex-col items-center justify-center space-y-4 p-8">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                    <p className="text-muted-foreground">Loading book details...</p>
                </div>
            </CardContent>
        </Card>
    );
  }

  if (status === 'error' || bookError) {
    return (
        <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error || bookError?.message}</AlertDescription>
            <Button variant="outline" className="mt-4" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
            </Button>
        </Alert>
    )
  }

  const getStatusMessage = () => {
    switch (status) {
      case 'extracting':
        return 'Analyzing your book... This might take a moment for large documents.';
      case 'generating':
        return 'Creating your questions... Almost there!';
      default:
        return 'Preparing your book for the AI...';
    }
  };

  return (
    <Card className="max-w-lg mx-auto">
        <CardHeader>
            <CardTitle className="font-headline text-2xl">Generating Quiz</CardTitle>
            <CardDescription>
                Generating a quiz from your book: <span className="font-semibold">{book?.bookTitle || '...'}</span>
            </CardDescription>
        </CardHeader>
        <CardContent>
            <div className="flex flex-col items-center justify-center space-y-4 p-8">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="text-center text-muted-foreground">{getStatusMessage()}</p>
            </div>
        </CardContent>
    </Card>
  );
}

export default function GenerateQuizFromBookPage() {
    return (
        <Suspense fallback={<Loader2 className="h-8 w-8 animate-spin" />}>
            <GenerateQuizComponent />
        </Suspense>
    )
}
