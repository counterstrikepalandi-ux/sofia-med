import React, { useState, useRef, useEffect } from 'react';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
import PageTransition from '@/components/PageTransition';

interface Message {
  id: string;
  content: string;
  sender: 'user' | 'ai';
  isAnimating?: boolean;
  displayedContent?: string;
}

const AdminIAPage: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      content: 'Olá! Como posso ajudar você hoje?',
      sender: 'ai',
      isAnimating: false,
      displayedContent: 'Olá! Como posso ajudar você hoje?'
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [sessionId] = useState<string>(() => {
    const savedSessionId = localStorage.getItem('chat_session_id');
    if (savedSessionId) return savedSessionId;
    
    const newSessionId = uuidv4();
    localStorage.setItem('chat_session_id', newSessionId);
    return newSessionId;
  });
  const [autoScroll, setAutoScroll] = useState(true);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (autoScroll) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Check if user has scrolled up
  useEffect(() => {
    const handleScroll = () => {
      if (!messagesContainerRef.current) return;
      
      const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
      // If the user scrolls up more than 100px from bottom, disable auto scroll
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 100;
      setAutoScroll(isAtBottom);
    };

    const messagesContainer = messagesContainerRef.current;
    if (messagesContainer) {
      messagesContainer.addEventListener('scroll', handleScroll);
    }

    return () => {
      if (messagesContainer) {
        messagesContainer.removeEventListener('scroll', handleScroll);
      }
    };
  }, []);

  const generateResponse = async (userMessage: string): Promise<string> => {
    setIsLoading(true);
    
    try {
      // API call to the endpoint
      const response = await axios.post('https://apisofia.croma.dev/perguntar', {
        question: userMessage,
        session_id: sessionId
      });
      
      // Check if we have a valid answer
      if (response.data && response.data.answer) {
        return response.data.answer;
      } else {
        toast.error('Não conseguimos processar sua solicitação');
        return 'Desculpe, não consegui processar sua solicitação.';
      }
    } catch (error) {
      console.error('Error generating response:', error);
      toast.error('Erro ao gerar resposta. Tente novamente.');
      return 'Desculpe, não foi possível processar sua solicitação no momento.';
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;
    
    const userMessage: Message = {
      id: Date.now().toString(),
      content: inputMessage,
      sender: 'user',
      displayedContent: inputMessage
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    
    try {
      const aiResponse = await generateResponse(inputMessage);
      
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: aiResponse,
        sender: 'ai',
        isAnimating: true,
        displayedContent: ''
      };
      
      setMessages(prev => [...prev, aiMessage]);
      
      let charIndex = 0;
      const animateText = () => {
        setMessages(prevMessages => {
          const updatedMessages = [...prevMessages];
          const aiMessageIndex = updatedMessages.findIndex(m => m.id === aiMessage.id);
          
          if (aiMessageIndex !== -1) {
            charIndex++;
            updatedMessages[aiMessageIndex] = {
              ...updatedMessages[aiMessageIndex],
              displayedContent: aiResponse.substring(0, charIndex),
              isAnimating: charIndex < aiResponse.length
            };
          }
          
          return updatedMessages;
        });
        
        if (charIndex < aiResponse.length) {
          setTimeout(animateText, 15); // Velocidade da animação - ajuste conforme necessário
        }
      };
      
      animateText();
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Erro ao enviar mensagem. Tente novamente.');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputMessage(e.target.value);
    
    // Auto-resize textarea
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  };

  const handleScrollToBottomClick = () => {
    setAutoScroll(true);
    scrollToBottom();
  };

  return (
    <PageTransition>
      <div className="max-w-5xl mx-auto py-6 h-[calc(100vh-120px)] flex flex-col">
        {/* Chat Header */}
        <div className="flex items-center justify-between bg-white shadow-sm p-4 rounded-t-lg mb-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10 bg-blue-100">
              <AvatarFallback className="text-blue-700">SOF</AvatarFallback>
            </Avatar>
            <h1 className="text-2xl font-bold text-gray-800">Sof-IA</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-green-600 rounded-full"></span>
            <span className="text-sm text-gray-600">Online</span>
          </div>
        </div>
        
        {/* Chat messages container */}
        <div 
          ref={messagesContainerRef}
          className="flex-1 overflow-y-auto mb-4 rounded-md border p-4 bg-white"
        >
          {messages.map((message) => (
            <div 
              key={message.id}
              className={`mb-4 ${message.sender === 'user' ? 'flex justify-end' : 'flex justify-start'}`}
            >
              <div className={`flex gap-3 max-w-[75%] ${message.sender === 'user' ? 'flex-row-reverse' : ''}`}>
                <Avatar className={`h-8 w-8 ${message.sender === 'user' ? 'bg-blue-600' : 'bg-gray-200'}`}>
                  <AvatarFallback className={message.sender === 'user' ? 'text-white' : 'text-gray-700'}>
                    {message.sender === 'user' ? 'U' : 'AI'}
                  </AvatarFallback>
                </Avatar>
                
                <Card className={`shadow-sm ${
                  message.sender === 'user' 
                    ? 'bg-blue-100 text-blue-800 animate-fade-in' 
                    : 'bg-gray-100 text-gray-700 animate-fade-in'
                }`}>
                  <CardContent className="p-3 whitespace-pre-wrap">
                    {message.displayedContent}
                    {message.isAnimating && <span className="animate-pulse">▌</span>}
                  </CardContent>
                </Card>
              </div>
            </div>
          ))}
          
          {isLoading && (
            <div className="flex gap-3 max-w-[75%]">
              <Avatar className="h-8 w-8 bg-gray-200">
                <AvatarFallback className="text-gray-700">AI</AvatarFallback>
              </Avatar>
              <Card className="shadow-sm bg-gray-100">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-4 w-4 rounded-full bg-blue-100 animate-pulse" />
                    <Skeleton className="h-4 w-4 rounded-full bg-blue-100 animate-pulse" />
                    <Skeleton className="h-4 w-4 rounded-full bg-blue-100 animate-pulse" />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
          
          {!autoScroll && (
            <Button 
              onClick={handleScrollToBottomClick}
              className="fixed bottom-24 right-8 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-md"
              size="icon"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </Button>
          )}
          
          <div ref={messagesEndRef} />
        </div>
        
        {/* Input area */}
        <div className="relative bg-white rounded-lg border shadow-sm">
          <Textarea
            ref={textareaRef}
            value={inputMessage}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            placeholder="Digite sua mensagem..."
            className="pr-12 resize-none min-h-[50px] max-h-[200px] rounded-lg bg-white placeholder:text-gray-500"
            disabled={isLoading}
          />
          <Button
            size="icon"
            className="absolute right-2 bottom-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-700 text-white rounded-md transition-colors"
            onClick={handleSendMessage}
            disabled={!inputMessage.trim() || isLoading}
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </PageTransition>
  );
};

export default AdminIAPage;