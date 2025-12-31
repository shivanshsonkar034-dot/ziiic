'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import {
  Sparkles,
  Upload,
  Camera,
  FileUp,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import Image from 'next/image';

const formSchema = z.object({
  studyMaterial: z
    .string()
    .min(50, {
      message: 'Please provide at least 50 characters of study material.',
    }),
  numQuestions: z.string().transform(Number),
  questionType: z.enum(['multiple choice', 'true/false', 'short answer']),
  sourceType: z.enum(['text', 'url', 'file']),
});

type FormValues = z.infer<typeof formSchema>;

function FileUploadDialog({
  onFileReady,
}: {
  onFileReady: (file: File) => void;
}) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'camera' | 'upload'>('upload');
  const [hasCameraPermission, setHasCameraPermission] = useState<
    boolean | null
  >(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (activeTab === 'camera' && hasCameraPermission === null) {
      getCameraPermission();
    }

    return () => {
      // Stop camera stream when component unmounts or tab changes
      if (videoRef.current?.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [activeTab]);

  const getCameraPermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      setHasCameraPermission(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
      setHasCameraPermission(false);
      toast({
        variant: 'destructive',
        title: 'Camera Access Denied',
        description:
          'Please enable camera permissions in your browser settings.',
      });
    }
  };

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        const video = videoRef.current;
        canvasRef.current.width = video.videoWidth;
        canvasRef.current.height = video.videoHeight;
        context.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
        setCapturedImage(canvasRef.current.toDataURL('image/jpeg'));
      }
    }
  };

  const handleRetake = () => {
    setCapturedImage(null);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      // Optional: show preview for image files
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setCapturedImage(reader.result as string);
        };
        reader.readAsDataURL(file);
      } else {
        setCapturedImage(null); // No preview for non-image files
      }
    }
  };
  
  const handleSave = () => {
    let fileToSave: File | null = null;
    
    if (activeTab === 'camera' && capturedImage) {
        fetch(capturedImage)
            .then(res => res.blob())
            .then(blob => {
                fileToSave = new File([blob], "capture.jpg", { type: "image/jpeg" });
                onFileReady(fileToSave);
                toast({ title: "Image captured and ready!" });
            });
    } else if (activeTab === 'upload' && selectedFile) {
        fileToSave = selectedFile;
        onFileReady(fileToSave);
        toast({ title: "File selected and ready!" });
    }
  };


  return (
    <DialogContent className="sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle className="font-headline text-xl">
          Upload Study Material
        </DialogTitle>
        <DialogDescription>
          Capture a document with your camera or upload a file from your device.
        </DialogDescription>
      </DialogHeader>
      <Tabs
        value={activeTab}
        onValueChange={value =>
          setActiveTab(value as 'camera' | 'upload')
        }
        className="w-full"
      >
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="upload">
            <FileUp className="mr-2 h-4 w-4" />
            Upload from Device
          </TabsTrigger>
          <TabsTrigger value="camera">
            <Camera className="mr-2 h-4 w-4" />
            Use Camera
          </TabsTrigger>
        </TabsList>
        
        {/* Upload from Device Tab */}
        <TabsContent value="upload">
          <div className="mt-4 flex min-h-[300px] flex-col items-center justify-center rounded-md border-2 border-dashed p-8">
            {selectedFile && (
                <div className="text-center">
                    {capturedImage && <Image src={capturedImage} alt="Preview" width={200} height={150} className='mb-4 rounded-md object-contain'/>}
                    <p className="font-semibold">{selectedFile.name}</p>
                    <p className="text-sm text-muted-foreground">{(selectedFile.size / 1024).toFixed(2)} KB</p>
                </div>
            )}
            {!selectedFile && (
              <>
                <FileUp className="h-12 w-12 text-muted-foreground" />
                <p className="mt-4 text-muted-foreground">
                  Select a PDF, DOCX, or image file.
                </p>
              </>
            )}
             <Button asChild variant="outline" className="mt-4">
                <label htmlFor="file-upload" className="cursor-pointer">
                    {selectedFile ? 'Change File' : 'Choose File'}
                </label>
            </Button>
            <Input id="file-upload" type="file" className="sr-only" onChange={handleFileSelect} accept="image/*,.pdf,.doc,.docx" />
          </div>
        </TabsContent>
        
        {/* Use Camera Tab */}
        <TabsContent value="camera">
          <div className="mt-4 min-h-[300px] space-y-4">
            {hasCameraPermission === false && (
              <Alert variant="destructive">
                <AlertTitle>Camera Access Required</AlertTitle>
                <AlertDescription>
                  Please allow camera access in your browser to use this
                  feature.
                </AlertDescription>
              </Alert>
            )}

            {hasCameraPermission && (
              <div className="relative aspect-video w-full overflow-hidden rounded-md border bg-secondary">
                {capturedImage ? (
                  <Image
                    src={capturedImage}
                    alt="Captured preview"
                    fill
                    className="object-contain"
                  />
                ) : (
                  <video
                    ref={videoRef}
                    className="h-full w-full object-cover"
                    autoPlay
                    muted
                    playsInline
                  />
                )}
                {hasCameraPermission === null && (
                   <div className="absolute inset-0 flex items-center justify-center">
                       <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                   </div>
                )}
              </div>
            )}
            
            <div className="flex justify-center gap-4">
              {capturedImage ? (
                <>
                  <Button variant="outline" onClick={handleRetake}>
                    <RefreshCw className="mr-2 h-4 w-4" /> Retake
                  </Button>
                </>
              ) : (
                <Button onClick={handleCapture} disabled={!hasCameraPermission}>
                  <Camera className="mr-2 h-4 w-4" /> Capture
                </Button>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>
      <DialogFooter>
         <DialogClose asChild>
            <Button type="button" variant="secondary">
                Cancel
            </Button>
        </DialogClose>
        <DialogClose asChild>
          <Button onClick={handleSave} disabled={!capturedImage && !selectedFile}>
            Save and Use
          </Button>
        </DialogClose>
      </DialogFooter>
    </DialogContent>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      studyMaterial: '',
      numQuestions: 5,
      questionType: 'multiple choice',
      sourceType: 'text',
    },
  });

  const onSubmit: SubmitHandler<FormValues> = data => {
    setIsLoading(true);
    try {
      localStorage.setItem('ziiic-study-material', data.studyMaterial);

      const query = new URLSearchParams({
        numQuestions: String(data.numQuestions),
        questionType: data.questionType,
      }).toString();

      router.push(`/dashboard/quiz?${query}`);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not start quiz. Please try again.',
      });
      setIsLoading(false);
    }
  };

  const handleFileReady = (file: File) => {
    // This is a placeholder for actual file processing.
    // For now, we'll just put some placeholder text and the file name
    // into the text area to show it's been "processed".
    form.setValue('sourceType', 'text'); // Switch back to text tab to show content
    form.setValue(
      'studyMaterial',
      `--- File Content for: ${file.name} ---\n\nThis is placeholder text representing the content that would be extracted from the uploaded file. The actual text extraction from PDFs or images would happen in a real implementation. For now, you can generate a quiz based on this sample content.`
    );
    setUploadedFileName(file.name);
  };

  return (
    <div className="container mx-auto">
      <div className="mb-8">
        <h1 className="font-headline text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">
          Create a new quiz from your study materials.
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <Card>
            <CardHeader>
              <CardTitle className="font-headline text-xl">
                1. Add Your Study Material
              </CardTitle>
              <CardDescription>
                Paste text, enter a URL, or upload a document.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs
                defaultValue="text"
                className="w-full"
                value={form.getValues('sourceType')}
                onValueChange={value =>
                  form.setValue('sourceType', value as 'text' | 'url' | 'file')
                }
              >
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="text">Paste Text</TabsTrigger>
                  <TabsTrigger value="url">From URL</TabsTrigger>
                  <TabsTrigger value="file">Upload File</TabsTrigger>
                </TabsList>
                <FormField
                  control={form.control}
                  name="studyMaterial"
                  render={({ field }) => (
                    <FormItem>
                      <TabsContent value="text" className="mt-4">
                        <FormControl>
                          <Textarea
                            placeholder="Paste your study notes here..."
                            className="min-h-[200px] resize-y"
                            {...field}
                          />
                        </FormControl>
                      </TabsContent>
                      <TabsContent value="url" className="mt-4">
                        <FormControl>
                          <Input
                            type="url"
                            placeholder="https://example.com/article"
                            {...field}
                          />
                        </FormControl>
                      </TabsContent>
                      <TabsContent value="file" className="mt-4">
                        <Dialog>
                          <DialogTrigger asChild>
                            <div className="flex h-[200px] w-full cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed hover:border-primary">
                              <Upload className="mb-2 h-8 w-8 text-muted-foreground" />
                              {uploadedFileName ? (
                                <>
                                 <p className="font-semibold">{uploadedFileName}</p>
                                  <p className="text-sm text-muted-foreground">
                                    Click to upload a different file.
                                  </p>
                                </>
                              ): (
                                <>
                                  <p className="mb-2 text-sm text-muted-foreground">
                                    Click to upload or use camera
                                  </p>
                                  <Button type="button" variant="outline" size="sm">
                                    Select File or Capture
                                  </Button>
                                </>
                              )}
                            </div>
                          </DialogTrigger>
                          <FileUploadDialog onFileReady={handleFileReady} />
                        </Dialog>
                      </TabsContent>
                      <FormMessage className="mt-2" />
                    </FormItem>
                  )}
                />
              </Tabs>
            </CardContent>
          </Card>

          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="font-headline text-xl">
                2. Customize Your Quiz
              </CardTitle>
              <CardDescription>
                Tailor the quiz to your study needs.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-6 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="numQuestions"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Number of Questions</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={String(field.value)}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select number of questions" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {[5, 10, 15, 20].map(num => (
                          <SelectItem key={num} value={String(num)}>
                            {num} Questions
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="questionType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Question Type</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select question type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="multiple choice">
                          Multiple Choice
                        </SelectItem>
                        <SelectItem value="true/false">True/False</SelectItem>
                        <SelectItem value="short answer">Short Answer</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter>
              <Button
                type="submit"
                size="lg"
                className="w-full bg-accent text-accent-foreground hover:bg-accent/90 sm:w-auto"
                disabled={isLoading}
              >
                <Sparkles className="mr-2 h-5 w-5" />
                {isLoading ? 'Generating...' : 'Generate Quiz'}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </Form>
      <canvas ref={useRef<HTMLCanvasElement>(null)} className="hidden"></canvas>
    </div>
  );
}
