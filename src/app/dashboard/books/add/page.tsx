'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useUser, useFirestore } from '@/firebase';
import { collection, doc, serverTimestamp } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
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
import { Loader2, Upload, BookUp, FileUp, ImageUp } from 'lucide-react';
import Image from 'next/image';

const bookSchema = z.object({
  bookTitle: z.string().min(2, { message: 'Book title is required.' }),
  authorName: z.string().optional(),
  subject: z.string().optional(),
  classLevel: z.string().optional(),
});

type BookFormValues = z.infer<typeof bookSchema>;

type UploadState = {
  file: File | null;
  progress: number;
  url: string | null;
  error: string | null;
  isUploading: boolean;
};

const initialUploadState: UploadState = {
  file: null,
  progress: 0,
  url: null,
  error: null,
  isUploading: false,
};

export default function AddBookPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();
  const storage = getStorage();
  const [isSaving, setIsSaving] = useState(false);
  const [coverState, setCoverState] = useState<UploadState>(initialUploadState);
  const [pdfState, setPdfState] = useState<UploadState>(initialUploadState);

  const form = useForm<BookFormValues>({
    resolver: zodResolver(bookSchema),
    defaultValues: {
      bookTitle: '',
      authorName: '',
      subject: '',
      classLevel: '',
    },
  });

  const handleFileSelect = (
    e: React.ChangeEvent<HTMLInputElement>,
    fileType: 'cover' | 'pdf'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const updater = fileType === 'cover' ? setCoverState : setPdfState;
    updater({
      file,
      progress: 0,
      url: file.type.startsWith('image/') ? URL.createObjectURL(file) : null, // Create preview URL for images
      error: null,
      isUploading: false,
    });
  };

  const uploadFile = async (
    file: File,
    path: string,
    stateUpdater: React.Dispatch<React.SetStateAction<UploadState>>
  ): Promise<string> => {
    return new Promise(async (resolve, reject) => {
      stateUpdater(s => ({ ...s, isUploading: true, progress: 0, error: null }));
      
      const storageRef = ref(storage, path);

      try {
        const snapshot = await uploadBytes(storageRef, file);
        const downloadURL = await getDownloadURL(snapshot.ref);
        
        stateUpdater(s => ({ ...s, isUploading: false, progress: 100, url: downloadURL }));
        resolve(downloadURL);
      } catch (error: any) {
        const errorMessage = error.message || `Failed to upload ${file.name}.`;
        stateUpdater(s => ({ ...s, isUploading: false, error: errorMessage }));
        toast({
            variant: 'destructive',
            title: 'Upload Failed',
            description: errorMessage,
        });
        reject(new Error(errorMessage));
      }
    });
  };


  const onSubmit: SubmitHandler<BookFormValues> = async (data) => {
    if (!user || !firestore) {
      toast({
        variant: 'destructive',
        title: 'Not authenticated',
        description: 'You must be logged in to add a book.',
      });
      return;
    }
    
    if (!pdfState.file) {
      toast({
          variant: 'destructive',
          title: 'Missing PDF',
          description: 'Please select a PDF file for the book.',
      });
      return;
    }

    setIsSaving(true);
    try {
      const booksCollection = collection(firestore, 'books');
      const newBookRef = doc(booksCollection); // Create a new doc ref to get the ID
      const bookId = newBookRef.id;

      let bookCoverUrl = 'https://picsum.photos/seed/book1/300/400'; // Default placeholder
      let bookFileUrl = '';

      // Upload Cover Image if selected
      if (coverState.file) {
        const coverPath = `users/${user.uid}/books/${bookId}/cover.jpg`;
        bookCoverUrl = await uploadFile(coverState.file, coverPath, setCoverState);
      }
      
      // Upload PDF File
      const pdfPath = `users/${user.uid}/books/${bookId}/book.pdf`;
      bookFileUrl = await uploadFile(pdfState.file, pdfPath, setPdfState);


      const bookData = {
        ...data,
        id: bookId,
        userId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        bookCoverUrl,
        bookFileUrl,
      };
      
      // Use the existing ref with the generated ID to set the document
      addDocumentNonBlocking(newBookRef, bookData);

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
                 <Label htmlFor="cover-upload">Book Cover (Optional)</Label>
                 {coverState.url && coverState.file?.type.startsWith('image/') && (
                     <div className='relative aspect-video w-full overflow-hidden rounded-md'>
                        <Image src={coverState.url} alt="Cover preview" fill className='object-cover' />
                     </div>
                 )}
                 <Button type="button" variant="outline" className="w-full" asChild>
                    <label htmlFor='cover-upload' className='cursor-pointer'>
                        {coverState.isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ImageUp className="mr-2 h-4 w-4" />}
                        {coverState.isUploading ? 'Uploading...' : coverState.file ? 'Change Image' : 'Upload Image'}
                    </label>
                 </Button>
                 <Input id="cover-upload" type="file" className="sr-only" onChange={(e) => handleFileSelect(e, 'cover')} accept="image/png, image/jpeg, image/webp" disabled={coverState.isUploading || isSaving} />
                 <p className="text-xs text-muted-foreground">Recommended: .jpg, .png, .webp</p>
               </div>
               <div className="space-y-2">
                 <Label htmlFor="pdf-upload">Book PDF *</Label>
                  {pdfState.file && (
                      <div className='flex items-center gap-2 rounded-md border p-2 text-sm text-muted-foreground'>
                          <FileUp className='h-4 w-4' />
                          <span className='truncate'>{pdfState.file.name}</span>
                      </div>
                  )}
                 <Button type="button" variant="outline" className="w-full" asChild>
                    <label htmlFor='pdf-upload' className='cursor-pointer'>
                        {pdfState.isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                        {pdfState.isUploading ? 'Uploading...' : pdfState.file ? 'Change PDF' : 'Upload PDF'}
                    </label>
                 </Button>
                 <Input id="pdf-upload" type="file" className="sr-only" onChange={(e) => handleFileSelect(e, 'pdf')} accept=".pdf" disabled={pdfState.isUploading || isSaving} />
                 <p className="text-xs text-muted-foreground">Required: .pdf file</p>
               </div>
            </CardContent>
             <CardFooter>
              <Button type="submit" size="lg" disabled={isSaving || coverState.isUploading || pdfState.isUploading}>
                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <BookUp className="mr-2 h-5 w-5" />}
                {isSaving ? 'Saving Book...' : 'Add Book to Library'}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </Form>
    </div>
  );
}
