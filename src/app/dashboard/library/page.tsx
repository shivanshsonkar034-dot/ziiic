
"use client";

import { useState } from "react";
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Upload, FileText, MoreVertical, Trash2, Eye } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from 'date-fns';

type StudyMaterial = {
  id: string;
  title: string;
  contentType: string;
  creationDate: { seconds: number, nanoseconds: number };
  storagePath: string;
};

function StudyLibraryPage() {
  const { user } = useUser();
  const firestore = useFirestore();

  const studyMaterialsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, `users/${user.uid}/studyMaterials`);
  }, [firestore, user]);

  const { data: studyMaterials, isLoading } = useCollection<StudyMaterial>(studyMaterialsQuery);

  const handleUploadClick = () => {
    // This would trigger a file input
    alert("File upload functionality to be implemented. This would connect to Firebase Storage.");
  };

  return (
    <div className="container mx-auto space-y-8">
      <div>
        <h1 className="font-headline text-3xl font-bold">Study Library</h1>
        <p className="text-muted-foreground">
          Manage and access all your study materials in one place.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="font-headline">Your Materials</CardTitle>
            <CardDescription>
              All uploaded documents, notes, and files.
            </CardDescription>
          </div>
          <Button onClick={handleUploadClick} className="bg-accent text-accent-foreground hover:bg-accent/90">
            <Upload className="mr-2 h-4 w-4" />
            Upload File
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Date Added</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : studyMaterials && studyMaterials.length > 0 ? (
                studyMaterials.map((material) => (
                  <TableRow key={material.id}>
                    <TableCell className="font-medium flex items-center gap-2">
                       <FileText className="h-4 w-4 text-muted-foreground" />
                      {material.title}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{material.contentType}</Badge>
                    </TableCell>
                    <TableCell>{material.creationDate ? format(new Date(material.creationDate.seconds * 1000), 'MMM d, yyyy') : 'N/A'}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem>
                            <Eye className="mr-2 h-4 w-4" /> View
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive">
                            <Trash2 className="mr-2 h-4 w-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center">
                    No study materials found. Upload your first file to get started.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

export default StudyLibraryPage;
