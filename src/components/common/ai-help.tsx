'use client';

import { useState } from 'react';
import { Bot, Loader2, Send, Paperclip } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { askAcademicQuestion } from '@/lib/actions';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { useFirestore, useUser } from '@/firebase';
import { Switch } from '../ui/switch';
import { Label } from '../ui/label';
import { useToast } from '@/hooks/use-toast';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { collection } from 'firebase/firestore';

type Message = {
  role: 'user' | 'assistant';
  content: string;
};

const MOCK_DOCUMENT_TEXT = `Photosynthesis is a process used by plants, algae, and some bacteria to convert light energy into chemical energy, through a process that converts carbon dioxide and water into glucose (a sugar) and oxygen. The overall balanced equation for photosynthesis is 6CO2 + 6H2O -> C6H12O6 + 6O2. This process occurs in the chloroplasts, which contain the pigment chlorophyll. Chlorophyll is responsible for absorbing the light energy that drives the reactions. Photosynthesis consists of two main stages: the light-dependent reactions and the light-independent reactions (Calvin cycle). The light-dependent reactions take place in the thylakoid membranes and use light energy to make ATP and NADPH. The Calvin cycle takes place in the stroma and uses ATP and NADPH to convert carbon dioxide into glucose.`;

export function AiHelp() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [useDocumentContext, setUseDocumentContext] = useState(false);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !user) return;

    const userMessage: Message = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    setInput('');
    setIsLoading(true);

    try {
      const aiResponse = await askAcademicQuestion({ 
        question: currentInput,
        context: useDocumentContext ? MOCK_DOCUMENT_TEXT : undefined,
      });

      const assistantMessage: Message = {
        role: 'assistant',
        content: aiResponse.answer,
      };
      setMessages(prev => [...prev, assistantMessage]);

      // Save to Firestore
      const interaction = {
        userId: user.uid,
        question: currentInput,
        answer: aiResponse.answer,
        timestamp: new Date().toISOString(),
      };
      const interactionsColRef = collection(firestore, `users/${user.uid}/aiInteractions`);
      addDocumentNonBlocking(interactionsColRef, interaction);

    } catch (error) {
      const errorMessage: Message = {
        role: 'assistant',
        content:
          'Sorry, kuch gadbad ho gayi. Thodi der baad try karein. (Sorry, something went wrong. Please try again later.)',
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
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

  const handleToggleContext = (checked: boolean) => {
    setUseDocumentContext(checked);
    toast({
        title: checked ? "Document Context ON" : "Document Context OFF",
        description: checked 
            ? "AI will now answer based on the sample document." 
            : "AI will now answer general academic questions.",
        duration: 3000,
    });
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className="w-full justify-start gap-2 bg-accent text-accent-foreground hover:bg-accent/90">
          <Bot />
          <span className="truncate">Get AI Help</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg grid-rows-[auto,auto,1fr,auto] p-0 max-h-[90vh]">
        <DialogHeader className="p-6 pb-2">
          <DialogTitle className="flex items-center gap-2 font-headline text-xl">
            <Bot /> Ziiic AI Tutor
          </DialogTitle>
          <DialogDescription>
            Ask any academic question. Main aapki madat karunga! (I will help you!)
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center space-x-2 border-b px-6 pb-4">
            <Switch id="document-context" checked={useDocumentContext} onCheckedChange={handleToggleContext} />
            <Label htmlFor="document-context" className='flex items-center gap-2 text-sm'>
                <Paperclip className="h-4 w-4" />
                Chat with Document (Demo)
            </Label>
        </div>
        <ScrollArea className="h-full min-h-[400px]">
          <div className="p-6 space-y-4">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex items-start gap-3 ${
                  message.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {message.role === 'assistant' && (
                  <Avatar className="w-8 h-8">
                    <AvatarFallback>AI</AvatarFallback>
                  </Avatar>
                )}
                <div
                  className={`max-w-xs rounded-lg p-3 text-sm ${
                    message.role === 'user'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-secondary'
                  }`}
                >
                  {message.content}
                </div>
                {message.role === 'user' && (
                    <Avatar className="w-8 h-8">
                        <AvatarImage src={user?.photoURL || undefined} />
                        <AvatarFallback>{getInitials(user?.displayName)}</AvatarFallback>
                    </Avatar>
                )}
              </div>
            ))}
            {isLoading && (
                 <div className="flex items-start gap-3 justify-start">
                    <Avatar className="w-8 h-8">
                        <AvatarFallback>AI</AvatarFallback>
                    </Avatar>
                    <div className="max-w-xs rounded-lg p-3 text-sm bg-secondary">
                        <Loader2 className="h-4 w-4 animate-spin" />
                    </div>
                </div>
            )}
          </div>
        </ScrollArea>
        <form onSubmit={handleSendMessage} className="p-4 flex items-center gap-2 border-t bg-background">
          <Input
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Type your question here..."
            className="flex-1"
            disabled={isLoading}
          />
          <Button type="submit" size="icon" disabled={isLoading || !input.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

    