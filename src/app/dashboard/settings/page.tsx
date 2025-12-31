
'use client';

import { useState, useEffect } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuth, useUser, useFirestore } from '@/firebase';
import { updateProfile } from 'firebase/auth';
import { doc, serverTimestamp } from 'firebase/firestore';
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
  photoURL: z.string().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function SettingsPage() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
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

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        // In a real app, you would upload this file to Firebase Storage
        // and get a URL. For this demo, we'll use a data URL for preview,
        // but we'll save a placeholder DiceBear URL on submit.
        setPhotoPreview(dataUrl);
        toast({
          title: 'Photo Selected',
          description: 'Click Save Changes to apply. Note: Photo upload is a demo and will save a generated avatar.',
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePhoto = () => {
     if (!user || !user.displayName) return;
    const defaultAvatar = `https://api.dicebear.com/8.x/initials/svg?seed=${user.displayName}`;
    setPhotoPreview(defaultAvatar);
    form.setValue('photoURL', defaultAvatar);
    toast({
        title: 'Photo Removed',
        description: 'Your profile photo will be reset to the default avatar upon saving.',
    });
  };

  const onSubmit: SubmitHandler<ProfileFormValues> = async (data) => {
    setIsSaving(true);

    if (!user || !auth.currentUser) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'You must be logged in to update your profile.',
      });
      setIsSaving(false);
      return;
    }

    try {
      // In a real app, if a new photo was selected, you'd upload it to
      // Firebase Storage here and get the `downloadURL` to save.
      // For this demo, we'll just generate a new DiceBear avatar based on the name.
      const newPhotoURL = `https://api.dicebear.com/8.x/initials/svg?seed=${data.displayName}`;
       const finalPhotoURL = photoPreview && photoPreview.startsWith('data:') ? newPhotoURL : photoPreview || newPhotoURL;

      // Update Firebase Auth profile
      await updateProfile(auth.currentUser, {
        displayName: data.displayName,
        photoURL: finalPhotoURL,
      });

      // Update Firestore document
      const userDocRef = doc(firestore, 'users', user.uid);
      const userProfile = {
        displayName: data.displayName,
        photoURL: finalPhotoURL,
        updatedAt: serverTimestamp(),
      };
      setDocumentNonBlocking(userDocRef, userProfile, { merge: true });

      toast({
        title: 'Success!',
        description: 'Your profile has been updated.',
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Uh oh! Something went wrong.',
        description:
          error.message || 'There was a problem updating your profile.',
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
  }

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
                        <AvatarImage src={photoPreview} alt={form.getValues('displayName')} />
                     ) : null}
                    <AvatarFallback className="text-3xl">
                      {getInitials(user?.displayName)}
                    </AvatarFallback>
                  </Avatar>
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute -bottom-2 -right-2 h-8 w-8 rounded-full"
                    onClick={handleRemovePhoto}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <div>
                  <FormLabel>Profile Photo</FormLabel>
                   <p className="text-sm text-muted-foreground mb-2">Upload a new photo.</p>
                  <Button asChild variant="outline">
                     <label htmlFor="photo-upload">
                        <Upload className="mr-2 h-4 w-4" />
                        Upload
                        <input id="photo-upload" type="file" className="sr-only" accept="image/*" onChange={handlePhotoChange}/>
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

              <Button type="submit" disabled={isSaving}>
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
