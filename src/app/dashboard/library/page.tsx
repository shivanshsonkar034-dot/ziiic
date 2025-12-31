
'use client';

import { useMemo } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import {
  collection,
  query,
  where,
  doc,
  deleteDoc,
} from 'firebase/firestore';
import { getStorage, ref, deleteObject } from 'firebase/storage';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  BookUp,
  MoreVertical,
  Trash2,
  FileText,
  Loader2,
  Pencil,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';


type Book = {
  id: string;
  bookTitle: string;
  authorName: string;
  subject: string;
  bookCoverUrl: string;
  bookFileUrl: string;
  userId: string;
};

export default function LibraryPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const storage = getStorage();
  const { toast } = useToast();

  const booksQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'books'), where('userId', '==', user.uid));
  }, [firestore, user]);

  const { data: books, isLoading } = useCollection<Book>(booksQuery);

  const handleDelete = async (book: Book) => {
    if (!firestore || !user) return;

    toast({ title: "Deleting book..." });

    try {
      // 1. Delete Firestore document
      const bookDocRef = doc(firestore, 'books', book.id);
      await deleteDoc(bookDocRef);

      // 2. Delete PDF from Storage
      const pdfRef = ref(storage, `users/${user.uid}/books/${book.id}/book.pdf`);
      await deleteObject(pdfRef).catch((err) => console.warn("Could not delete PDF, it might not exist.", err));

      // 3. Delete Cover from Storage (if not a placeholder)
      if (book.bookCoverUrl && book.bookCoverUrl.includes('firebasestorage.googleapis.com')) {
        const coverRef = ref(storage, `users/${user.uid}/books/${book.id}/cover.jpg`);
        await deleteObject(coverRef).catch((err) => console.warn("Could not delete cover, it might not exist.", err));
      }
      
      toast({ title: "Success!", description: `"${book.bookTitle}" has been deleted.` });
    } catch (error: any) {
        toast({ variant: 'destructive', title: "Error deleting book", description: error.message });
    }
  };

  return (
    <div className="container mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-headline text-3xl font-bold">My Books</h1>
          <p className="text-muted-foreground">
            Your personal collection of study books.
          </p>
        </div>
        <Button asChild className="bg-accent text-accent-foreground hover:bg-accent/90">
            <Link href="/dashboard/books/add">
                <BookUp className="mr-2 h-4 w-4" />
                Add New Book
            </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
                <Card key={i}>
                    <CardContent className="p-0">
                        <Skeleton className="aspect-[3/4] w-full" />
                    </CardContent>
                    <CardFooter className="flex-col items-start p-4">
                        <Skeleton className="h-5 w-3/4" />
                        <Skeleton className="mt-2 h-4 w-1/2" />
                    </CardFooter>
                </Card>
            ))}
        </div>
      ) : books && books.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {books.map((book) => (
            <Card key={book.id} className="group flex flex-col overflow-hidden">
              <CardHeader className="relative h-full p-0">
                 <div className="relative aspect-[3/4] w-full">
                    <Image 
                        src={book.bookCoverUrl} 
                        alt={`Cover of ${book.bookTitle}`} 
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    />
                     <div className="absolute right-2 top-2">
                        <AlertDialog>
                            <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="secondary" size="icon" className="h-8 w-8 opacity-80 transition-opacity group-hover:opacity-100">
                                <MoreVertical className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem asChild>
                                    <a href={book.bookFileUrl} target="_blank" rel="noopener noreferrer" className="cursor-pointer">
                                        <FileText className="mr-2 h-4 w-4" />
                                        View PDF
                                    </a>
                                </DropdownMenuItem>
                                <DropdownMenuItem disabled>
                                    <Pencil className="mr-2 h-4 w-4" />
                                    Edit (soon)
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <AlertDialogTrigger asChild>
                                    <DropdownMenuItem className="cursor-pointer text-destructive focus:text-destructive">
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        Delete
                                    </DropdownMenuItem>
                                </AlertDialogTrigger>
                            </DropdownMenuContent>
                            </DropdownMenu>

                            <AlertDialogContent>
                                <AlertDialogHeader>
                                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This action cannot be undone. This will permanently delete the book
                                    <span className="font-semibold"> "{book.bookTitle}" </span>
                                    and all its associated files from the servers.
                                </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDelete(book)} className="bg-destructive hover:bg-destructive/90">
                                    Delete
                                </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                     </div>
                 </div>
              </CardHeader>
              <CardContent className="flex-grow p-4">
                <h3 className="font-semibold truncate leading-tight" title={book.bookTitle}>{book.bookTitle}</h3>
                <p className="text-sm text-muted-foreground truncate">{book.authorName}</p>
                {book.subject && <Badge variant="secondary" className="mt-2">{book.subject}</Badge>}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="flex h-64 w-full flex-col items-center justify-center text-center">
            <CardHeader>
                <CardTitle>No Books in Your Library</CardTitle>
                <CardDescription>
                    It looks like you haven't added any books yet.
                </CardDescription>
            </CardHeader>
            <CardContent>
                 <Button asChild className="bg-accent text-accent-foreground hover:bg-accent/90">
                    <Link href="/dashboard/books/add">
                        <BookUp className="mr-2 h-4 w-4" />
                        Add Your First Book
                    </Link>
                </Button>
            </CardContent>
        </Card>
      )}
    </div>
  );
}

