'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useUser, useFirestore } from '@/firebase';
import { collection, serverTimestamp } from 'firebase/firestore';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Upload, BookUp } from 'lucide-react';

const bookSchema = z.object({
  bookTitle: z.string().min(2, { message: 'Book title is required.' }),
  authorName: z.string().optional(),
  subject: z.string().optional(),
  classLevel: z.string().optional(),
});

type BookFormValues = z.infer<typeof bookSchema>;

export default function AddBookPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);

  const form = useForm<BookFormValues>({
    resolver: zodResolver(bookSchema),
    defaultValues: {
      bookTitle: '',
      authorName: '',
      subject: '',
      classLevel: '',
    },
  });

  const handleFileUpload = (fileType: 'cover' | 'pdf') => {
    // In a real app, this would trigger Firebase Storage upload
    const uploader =
      fileType === 'cover' ? setIsUploadingCover : setIsUploadingPdf;
    uploader(true);
    toast({
      title: `Uploading ${fileType}...`,
      description: 'This is a demo. File upload is not fully implemented.',
    });
    setTimeout(() => {
      uploader(false);
      toast({
        title: 'Upload "complete"!',
        description: 'You can now save the book details.',
      });
      // In a real app, you'd get a downloadURL here and set it in the form
    }, 2000);
  };

  const onSubmit: SubmitHandler<BookFormValues> = async (data) => {
    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Not authenticated',
        description: 'You must be logged in to add a book.',
      });
      return;
    }

    setIsSaving(true);
    try {
      if (!firestore) {
        throw new Error('Firestore is not initialized');
      }
      const booksCollection = collection(firestore, 'books');
      const bookData = {
        ...data,
        userId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        // These would be real URLs from Firebase Storage in a full implementation
        bookCoverUrl: 'https://picsum.photos/seed/book1/300/400',
        bookFileUrl: '',
      };
      
      addDocumentNonBlocking(booksCollection, bookData);

      toast({
        title: 'Book Added!',
        description: `"${data.bookTitle}" has been added to your library.`,
      });
      router.push('/dashboard/library');
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Failed to add book',
        description: error.message || 'An unknown error occurred.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="container mx-auto max-w-3xl">
      <div className="mb-8">
        <h1 className="font-headline text-3xl font-bold">Add a New Book</h1>
        <p className="text-muted-foreground">
          Fill in the details to add a new book to your study library.
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Book Details</CardTitle>
              <CardDescription>
                Provide information about the book.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <FormField
                control={form.control}
                name="bookTitle"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>Book Title *</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Concepts of Physics" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="authorName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Author Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., H.C. Verma" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="subject"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subject</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Physics" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="classLevel"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>Class / Level</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Class 12, IIT-JEE" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Upload Files</CardTitle>
              <CardDescription>
                Upload the book cover and the PDF file.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-6 md:grid-cols-2">
               <div className="space-y-2">
                 <Label>Book Cover</Label>
                 <Button type="button" variant="outline" className="w-full" onClick={() => handleFileUpload('cover')} disabled={isUploadingCover}>
                    {isUploadingCover ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                    {isUploadingCover ? 'Uploading...' : 'Upload Image'}
                 </Button>
                 <p className="text-xs text-muted-foreground">Recommended: .jpg, .png</p>
               </div>
               <div className="space-y-2">
                 <Label>Book PDF</Label>
                 <Button type="button" variant="outline" className="w-full" onClick={() => handleFileUpload('pdf')} disabled={isUploadingPdf}>
                    {isUploadingPdf ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                    {isUploadingPdf ? 'Uploading...' : 'Upload PDF'}
                 </Button>
                 <p className="text-xs text-muted-foreground">Required: .pdf file</p>
               </div>
            </CardContent>
             <CardFooter>
              <Button type="submit" size="lg" disabled={isSaving || isUploadingCover || isUploadingPdf}>
                <BookUp className="mr-2 h-5 w-5" />
                {isSaving ? 'Saving Book...' : 'Add Book to Library'}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </Form>
    </div>
  );
}
