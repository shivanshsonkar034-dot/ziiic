'use client';

import { useMemo } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import type { ChartConfig } from '@/components/ui/chart';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';

type QuizResult = {
  id: string;
  quizId: string;
  score: number;
  completionDate: { seconds: number; nanoseconds: number };
  quizSettings?: string;
};

const chartConfig = {
  score: {
    label: 'Score',
    color: 'hsl(var(--primary))',
  },
} satisfies ChartConfig;

export default function HistoryPage() {
  const { user } = useUser();
  const firestore = useFirestore();

  const quizResultsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, `users/${user.uid}/quizResults`),
      orderBy('completionDate', 'desc')
    );
  }, [firestore, user]);

  const { data: results, isLoading } = useCollection<QuizResult>(quizResultsQuery);

  const chartData = useMemo(() => {
    if (!results) return [];
    // Get the last 7 results and format them for the chart
    return results
      .slice(0, 7)
      .reverse()
      .map(result => ({
        date: format(new Date(result.completionDate.seconds * 1000), 'MMM d'),
        score: result.score,
      }));
  }, [results]);

  return (
    <div className="container mx-auto space-y-8">
      <div>
        <h1 className="font-headline text-3xl font-bold">Study History</h1>
        <p className="text-muted-foreground">
          Review your past quizzes and track your progress.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Performance Over Time</CardTitle>
          <CardDescription>Your recent quiz scores.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-[250px] w-full" />
          ) : (
            <ChartContainer config={chartConfig} className="h-[250px] w-full">
              <BarChart accessibilityLayer data={chartData} margin={{ top: 20, right: 20, left: -10, bottom: 5 }}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  tickMargin={10}
                  axisLine={false}
                />
                <YAxis
                    tickLine={false}
                    axisLine={false}
                    tickMargin={10}
                    unit="%"
                />
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent indicator="dot" />}
                />
                <Bar dataKey="score" fill="var(--color-score)" radius={8} />
              </BarChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Recent Quizzes</CardTitle>
        </CardHeader>
        <CardContent>
            {isLoading ? (
                <div className="space-y-4">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                </div>
            ) : results && results.length > 0 ? (
                <Table>
                    <TableHeader>
                    <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Details</TableHead>
                        <TableHead className="text-right">Score</TableHead>
                    </TableRow>
                    </TableHeader>
                    <TableBody>
                    {results.map((item) => (
                        <TableRow key={item.id}>
                        <TableCell className="font-medium">{format(new Date(item.completionDate.seconds * 1000), 'PPp')}</TableCell>
                        <TableCell>
                            <Badge variant="secondary">{item.quizSettings || 'Quiz'}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                            <span className={`font-semibold ${
                            item.score >= 80 ? "text-green-600" : item.score >= 60 ? "text-yellow-600" : "text-red-600"
                            }`}>
                            {item.score.toFixed(0)}%
                            </span>
                        </TableCell>
                        </TableRow>
                    ))}
                    </TableBody>
                </Table>
            ) : (
                <p className="text-muted-foreground text-center py-8">You haven't completed any quizzes yet.</p>
            )}
        </CardContent>
      </Card>
    </div>
  );
}
