"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Sparkles, Upload } from "lucide-react";
import { useToast } from "@/hooks/use-toast";


const formSchema = z.object({
    studyMaterial: z.string().min(50, { message: "Please provide at least 50 characters of study material." }),
    numQuestions: z.string().transform(Number),
    questionType: z.enum(['multiple choice', 'true/false', 'short answer']),
    sourceType: z.enum(['text', 'url', 'file']),
});

type FormValues = z.infer<typeof formSchema>;

export default function DashboardPage() {
    const router = useRouter();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            studyMaterial: "",
            numQuestions: 5,
            questionType: "multiple choice",
            sourceType: "text",
        },
    });

    const onSubmit: SubmitHandler<FormValues> = (data) => {
        setIsLoading(true);
        try {
            // In a real app, this might be handled differently, but for simplicity
            // we use localStorage to pass the large text content.
            localStorage.setItem("ziiic-study-material", data.studyMaterial);
            
            const query = new URLSearchParams({
                numQuestions: String(data.numQuestions),
                questionType: data.questionType,
            }).toString();

            router.push(`/dashboard/quiz?${query}`);
        } catch (error) {
            toast({
                variant: "destructive",
                title: "Error",
                description: "Could not start quiz. Please try again.",
            });
            setIsLoading(false);
        }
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
                        <CardTitle className="font-headline text-xl">1. Add Your Study Material</CardTitle>
                        <CardDescription>
                            Paste text, enter a URL, or upload a document.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Tabs defaultValue="text" className="w-full" onValueChange={(value) => form.setValue('sourceType', value as 'text' | 'url' | 'file')}>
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
                                            <div className="flex h-[200px] w-full flex-col items-center justify-center rounded-md border-2 border-dashed">
                                                <Upload className="mb-2 h-8 w-8 text-muted-foreground" />
                                                <p className="mb-2 text-sm text-muted-foreground">
                                                Click to upload or drag and drop
                                                </p>
                                                <Button type="button" variant="outline" size="sm" onClick={() => form.setValue('studyMaterial', 'File upload is a demo feature.')}>
                                                    Select File
                                                </Button>
                                            </div>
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
                        <CardTitle className="font-headline text-xl">2. Customize Your Quiz</CardTitle>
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
                                    <Select onValueChange={field.onChange} defaultValue={String(field.value)}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select number of questions" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {[5, 10, 15, 20].map(num => (
                                                <SelectItem key={num} value={String(num)}>{num} Questions</SelectItem>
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
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select question type" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="multiple choice">Multiple Choice</SelectItem>
                                            <SelectItem value="true/false">True/False</SelectItem>
                                            <SelectItem value="short answer">Short Answer</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </FormItem>
                            )}
                        />
                    </CardContent>
                    <CardFooter>
                         <Button type="submit" size="lg" className="w-full sm:w-auto bg-accent hover:bg-accent/90 text-accent-foreground" disabled={isLoading}>
                            <Sparkles className="mr-2 h-5 w-5" />
                            {isLoading ? 'Generating...' : 'Generate Quiz'}
                        </Button>
                    </CardFooter>
                </Card>
            </form>
        </Form>
    </div>
  );
}
