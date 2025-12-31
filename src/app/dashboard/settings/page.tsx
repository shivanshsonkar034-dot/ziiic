
'use client';

import { useState, useEffect } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuth, useUser, useFirestore } from '@/firebase';
import { updateProfile } from 'firebase/auth';
import { doc, serverTimestamp } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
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
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Loader2, Trash2, Upload } from 'lucide-react';
import Image from 'next/image';

const profileSchema = z.object({
  displayName: z
    .string()
    .min(2, { message: 'Name must be at least 2 characters.' }),
  photoURL: z.string().url().optional().or(z.literal('')),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function SettingsPage() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const storage = getStorage();
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      displayName: '',
      photoURL: '',
    },
  });

  useEffect(() => {
    if (user) {
      form.reset({
        displayName: user.displayName || '',
        photoURL: user.photoURL || '',
      });
      setPhotoPreview(user.photoURL || null);
    }
  }, [user, form]);

  const handlePhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    setIsUploading(true);
    const storageRef = ref(storage, `users/${user.uid}/profile-photo.jpg`);

    try {
      // Upload the file to Firebase Storage
      const snapshot = await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(snapshot.ref);

      setPhotoPreview(downloadURL);
      form.setValue('photoURL', downloadURL, { shouldDirty: true });

      toast({
        title: 'Photo Uploaded',
        description: 'Your new photo is ready. Click "Save Changes" to apply it.',
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Upload Failed',
        description: error.message || 'Could not upload your photo. Please try again.',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (!user) return;
    const name = form.getValues('displayName') || user.displayName;
    if (!name) return;
    
    const defaultAvatar = `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(name)}`;
    
    // Optimistically update UI
    setPhotoPreview(defaultAvatar);
    form.setValue('photoURL', defaultAvatar, { shouldDirty: true });

    toast({
      title: 'Photo Marked for Removal',
      description: 'Your photo will be permanently deleted when you save changes.',
    });
  };

  const onSubmit: SubmitHandler<ProfileFormValues> = async (data) => {
    setIsSaving(true);
    if (!user || !auth.currentUser) {
      toast({ variant: 'destructive', title: 'Error', description: 'You must be logged in.' });
      setIsSaving(false);
      return;
    }

    try {
      const oldPhotoURL = user.photoURL;
      const newPhotoURL = data.photoURL || `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(data.displayName)}`;
      const isRemovingOldPhoto = oldPhotoURL && oldPhotoURL.includes('firebasestorage') && newPhotoURL !== oldPhotoURL;

      // 1. Delete old photo if it's a Firebase Storage URL and it's being changed or removed.
      if (isRemovingOldPhoto) {
        try {
          const oldPhotoRef = ref(storage, oldPhotoURL);
          await deleteObject(oldPhotoRef);
        } catch (error: any) {
          // This is a non-critical error. We can still proceed with updating the profile.
          // For example, if the file doesn't exist for some reason.
          console.warn("Could not delete old profile photo:", error);
        }
      }
      
      // 2. Update Firebase Auth profile
      await updateProfile(auth.currentUser, {
        displayName: data.displayName,
        photoURL: newPhotoURL,
      });

      // 3. Update Firestore document
      const userDocRef = doc(firestore, 'users', user.uid);
      const userProfile = {
        displayName: data.displayName,
        photoURL: newPhotoURL,
        updatedAt: serverTimestamp(),
      };
      setDocumentNonBlocking(userDocRef, userProfile, { merge: true });

      toast({
        title: 'Success!',
        description: 'Your profile has been updated.',
      });
      form.reset(data); // Resets the dirty state
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Uh oh! Something went wrong.',
        description: error.message || 'There was a problem updating your profile.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const getInitials = (name: string | null | undefined) => {
    if (!name) return "U";
    const names = name.split(' ');
    if (names.length > 1) {
      return names[0][0] + names[names.length - 1][0];
    }
    return name.substring(0, 2);
  };

  if (isUserLoading) {
    return <div className="flex justify-center items-center h-full"><Loader2 className="h-8 w-8 animate-spin" /></div>
  }

  return (
    <div className="container mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="font-headline text-3xl font-bold">Profile Settings</h1>
        <p className="text-muted-foreground">
          Manage your account and personal information.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Edit Your Profile</CardTitle>
          <CardDescription>
            Make changes to your profile here. Click save when you're done.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <div className="flex items-center gap-6">
                <div className="relative">
                  <Avatar className="h-24 w-24">
                     {photoPreview ? (
                        <AvatarImage src={photoPreview} alt={form.getValues('displayName')} key={photoPreview} />
                     ) : null}
                    <AvatarFallback className="text-3xl">
                      {getInitials(form.getValues('displayName'))}
                    </AvatarFallback>
                  </Avatar>
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute -bottom-2 -right-2 h-8 w-8 rounded-full"
                    onClick={handleRemovePhoto}
                    aria-label="Remove photo"
                    disabled={!photoPreview || !photoPreview.includes('firebasestorage')}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <div>
                  <FormLabel>Profile Photo</FormLabel>
                   <p className="text-sm text-muted-foreground mb-2">Upload a new photo.</p>
                  <Button asChild variant="outline" disabled={isUploading}>
                     <label htmlFor="photo-upload">
                        {isUploading ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Upload className="mr-2 h-4 w-4" />
                        )}
                        {isUploading ? 'Uploading...' : 'Upload'}
                        <input id="photo-upload" type="file" className="sr-only" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handlePhotoChange} disabled={isUploading}/>
                    </label>
                  </Button>
                </div>
              </div>

              <FormField
                control={form.control}
                name="displayName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Display Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Your Name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button type="submit" disabled={isSaving || isUploading || !form.formState.isDirty}>
                {isSaving && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Save Changes
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
