import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, BarChart, Sparkles, MoveRight } from "lucide-react";
import { Logo } from "@/components/common/logo";
import { PlaceHolderImages } from "@/lib/placeholder-images";

const features = [
  {
    icon: <FileText className="h-8 w-8 text-primary" />,
    title: "AI Question Generation",
    description: "Turn any study material—notes, articles, or documents—into a comprehensive quiz in seconds.",
    image: PlaceHolderImages.find(img => img.id === "feature-quiz"),
  },
  {
    icon: <BarChart className="h-8 w-8 text-primary" />,
    title: "Performance Tracking",
    description: "Visualize your progress with detailed analytics. Identify strengths and pinpoint areas for improvement.",
    image: PlaceHolderImages.find(img => img.id === "feature-track"),
  },
  {
    icon: <Sparkles className="h-8 w-8 text-primary" />,
    title: "Personalized Feedback",
    description: "Receive AI-driven recommendations and tailored study plans based on your quiz performance.",
    image: PlaceHolderImages.find(img => img.id === "feature-recommend"),
  },
];

const heroImage = PlaceHolderImages.find(img => img.id === "landing-hero");

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <Logo />
      </header>

      <main className="flex-grow">
        <section className="relative py-20 md:py-32">
          {heroImage && (
            <Image
              src={heroImage.imageUrl}
              alt={heroImage.description}
              fill
              className="object-cover"
              priority
              data-ai-hint={heroImage.imageHint}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent"></div>
          <div className="container relative mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="font-headline text-4xl font-bold tracking-tight text-foreground sm:text-5xl md:text-6xl">
              Supercharge Your Studies with AI
            </h1>
            <p className="mt-6 max-w-2xl mx-auto text-lg text-muted-foreground sm:text-xl">
              Ziiic is your personal AI-powered study partner. Turn any
              material into interactive quizzes, track your progress, and get
              smart recommendations to learn faster.
            </p>
            <div className="mt-10 flex items-center justify-center gap-x-6">
              <Button asChild size="lg" className="bg-accent hover:bg-accent/90 text-accent-foreground">
                <Link href="/signup">
                  Get Started for Free <MoveRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/login">Login</Link>
              </Button>
            </div>
          </div>
        </section>

        <section id="features" className="py-20 md:py-28 bg-card">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h2 className="font-headline text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                A Smarter Way to Learn
              </h2>
              <p className="mt-4 max-w-2xl mx-auto text-lg text-muted-foreground">
                Everything you need to ace your exams, all in one place.
              </p>
            </div>
            <div className="mt-16 grid gap-8 md:grid-cols-3">
              {features.map((feature) => (
                <Card key={feature.title} className="flex flex-col overflow-hidden transition-transform hover:scale-105 hover:shadow-xl">
                  {feature.image && (
                    <div className="aspect-video relative">
                      <Image 
                        src={feature.image.imageUrl}
                        alt={feature.image.description}
                        fill
                        className="object-cover"
                        data-ai-hint={feature.image.imageHint}
                      />
                    </div>
                  )}
                  <CardHeader className="flex flex-row items-start gap-4">
                    <div className="mt-1">{feature.icon}</div>
                    <div>
                      <CardTitle className="font-headline text-xl">{feature.title}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-grow">
                    <p className="text-muted-foreground">{feature.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="py-8 bg-card">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} Ziiic. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
