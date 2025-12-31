"use client"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts"
import type { ChartConfig } from "@/components/ui/chart"

const mockHistory = [
  {
    topic: "Introduction to Photosynthesis",
    date: "2024-05-20",
    score: 85,
    type: "Multiple Choice",
  },
  {
    topic: "The American Revolution",
    date: "2024-05-18",
    score: 92,
    type: "True/False",
  },
  {
    topic: "Calculus: Derivatives",
    date: "2024-05-15",
    score: 65,
    type: "Multiple Choice",
  },
  {
    topic: "Shakespeare's Sonnets",
    date: "2024-05-12",
    score: 78,
    type: "Short Answer",
  },
  {
    topic: "Python Data Structures",
    date: "2024-05-10",
    score: 95,
    type: "Multiple Choice",
  },
]

const chartData = [
  { date: "May 10", score: 95 },
  { date: "May 12", score: 78 },
  { date: "May 15", score: 65 },
  { date: "May 18", score: 92 },
  { date: "May 20", score: 85 },
  { date: "Today", score: 75 },
]

const chartConfig = {
  score: {
    label: "Score",
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig


export default function HistoryPage() {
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
          <CardDescription>Your quiz scores from the last few sessions.</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={chartConfig} className="h-[250px] w-full">
            <BarChart accessibilityLayer data={chartData}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                tickMargin={10}
                axisLine={false}
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent indicator="dot" />}
              />
              <Bar dataKey="score" fill="var(--color-score)" radius={8} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Recent Quizzes</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Topic</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Score</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockHistory.map((item) => (
                <TableRow key={item.topic}>
                  <TableCell className="font-medium">{item.topic}</TableCell>
                  <TableCell>{item.date}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{item.type}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className={`font-semibold ${
                      item.score >= 80 ? "text-green-600" : item.score >= 60 ? "text-yellow-600" : "text-red-600"
                    }`}>
                      {item.score}%
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
