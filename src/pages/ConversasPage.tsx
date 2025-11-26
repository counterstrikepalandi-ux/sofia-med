
import React, { useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Search, Send, Phone, Video } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import PageTransition from '../components/PageTransition';

// Mock conversation data
const mockConversations = [
  {
    id: 1,
    patient: 'Maria Silva',
    lastMessage: 'Bom dia, doutor! Preciso remarcar minha consulta.',
    timestamp: new Date(Date.now() - 1000 * 60 * 5),
    unread: true,
    status: 'Consulta agendada',
    avatar: '',
    messages: [
      {
        id: 1,
        sender: 'patient',
        text: 'Bom dia, doutor! Preciso remarcar minha consulta de amanhã.',
        timestamp: new Date(Date.now() - 1000 * 60 * 30),
      },
      {
        id: 2,
        sender: 'doctor',
        text: 'Bom dia, Maria! Claro, para qual data você gostaria de remarcar?',
        timestamp: new Date(Date.now() - 1000 * 60 * 25),
      },
      {
        id: 3,
        sender: 'patient',
        text: 'Se possível, para a próxima semana, na quinta-feira.',
        timestamp: new Date(Date.now() - 1000 * 60 * 20),
      },
      {
        id: 4,
        sender: 'doctor',
        text: 'Deixe-me verificar na agenda...',
        timestamp: new Date(Date.now() - 1000 * 60 * 15),
      },
      {
        id: 5,
        sender: 'doctor',
        text: 'Tenho um horário disponível na quinta às 14h. Serve para você?',
        timestamp: new Date(Date.now() - 1000 * 60 * 10),
      },
      {
        id: 6,
        sender: 'patient',
        text: 'Bom dia, doutor! Preciso remarcar minha consulta.',
        timestamp: new Date(Date.now() - 1000 * 60 * 5),
      },
    ],
  },
  {
    id: 2,
    patient: 'João Ferreira',
    lastMessage: 'Obrigado pelas recomendações, doutor!',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
    unread: false,
    status: 'Última consulta: 10/04',
    avatar: '',
    messages: [
      {
        id: 1,
        sender: 'patient',
        text: 'Doutor, já comecei a tomar o remédio que o senhor receitou.',
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5),
      },
      {
        id: 2,
        sender: 'doctor',
        text: 'Ótimo, João! Continue conforme a prescrição e me informe se sentir qualquer efeito colateral.',
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4),
      },
      {
        id: 3,
        sender: 'patient',
        text: 'Obrigado pelas recomendações, doutor!',
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
      },
    ],
  },
  {
    id: 3,
    patient: 'Ana Beatriz',
    lastMessage: 'Os resultados dos exames já ficaram prontos?',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24),
    unread: false,
    status: 'Aguardando resultados',
    avatar: '',
    messages: [
      {
        id: 1,
        sender: 'patient',
        text: 'Olá doutor, realizei os exames ontem conforme solicitado.',
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 26),
      },
      {
        id: 2,
        sender: 'doctor',
        text: 'Olá Ana, muito bem! Agora é aguardar os resultados para nossa próxima consulta.',
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 25),
      },
      {
        id: 3,
        sender: 'patient',
        text: 'Os resultados dos exames já ficaram prontos?',
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24),
      },
    ],
  },
];

const ConversasPage = () => {
  const { user } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedConversation, setSelectedConversation] = useState(mockConversations[0]);
  const [newMessage, setNewMessage] = useState('');

  // Filter conversations based on search query
  const filteredConversations = mockConversations.filter(
    conv => conv.patient.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSendMessage = () => {
    if (newMessage.trim() === '') return;
    
    // In a real app, you would send the message to the API
    console.log('Sending message:', newMessage);
    
    // Clear the input
    setNewMessage('');
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part.charAt(0))
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  // Format timestamp
  const formatMessageTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatLastMessageTime = (date: Date) => {
    return formatDistanceToNow(date, { addSuffix: true, locale: ptBR });
  };

  return (
    <PageTransition>
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-800">Conversas</h1>
          <p className="text-gray-600">Mensagens com pacientes</p>
        </div>
        
        <div className="bg-white rounded-lg subtle-shadow border-0 grid md:grid-cols-[350px_1fr] h-[75vh]">
          {/* Conversations list */}
          <div className="border-r">
            <div className="p-4 border-b">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Buscar conversa..."
                  className="pl-9"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            
            <ScrollArea className="h-[calc(75vh-73px)]">
              {filteredConversations.map((conversation) => (
                <div 
                  key={conversation.id}
                  className={`p-4 border-b cursor-pointer transition-colors hover:bg-gray-50 ${
                    selectedConversation.id === conversation.id ? 'bg-gray-50' : ''
                  }`}
                  onClick={() => setSelectedConversation(conversation)}
                >
                  <div className="flex items-start gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={conversation.avatar} />
                      <AvatarFallback className="bg-sofia-100 text-sofia-800">
                        {getInitials(conversation.patient)}
                      </AvatarFallback>
                    </Avatar>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start">
                        <h3 className="font-medium text-gray-900 truncate">
                          {conversation.patient}
                        </h3>
                        <span className="text-xs text-gray-500 whitespace-nowrap ml-2">
                          {formatLastMessageTime(conversation.timestamp)}
                        </span>
                      </div>
                      
                      <p className="text-sm text-gray-600 truncate mt-1">
                        {conversation.lastMessage}
                      </p>
                      
                      <div className="flex justify-between items-center mt-2">
                        <Badge 
                          variant="outline" 
                          className="px-2 py-0 text-xs h-5 font-normal"
                        >
                          {conversation.status}
                        </Badge>
                        
                        {conversation.unread && (
                          <span className="h-2 w-2 rounded-full bg-sofia-600"></span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </ScrollArea>
          </div>
          
          {/* Conversation detail */}
          {selectedConversation ? (
            <div className="flex flex-col h-full">
              {/* Header */}
              <div className="p-4 border-b flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={selectedConversation.avatar} />
                    <AvatarFallback className="bg-sofia-100 text-sofia-800">
                      {getInitials(selectedConversation.patient)}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div>
                    <h3 className="font-medium text-gray-900">
                      {selectedConversation.patient}
                    </h3>
                    <p className="text-xs text-gray-500">
                      {selectedConversation.status}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="icon" className="rounded-full h-8 w-8">
                    <Phone className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="rounded-full h-8 w-8">
                    <Video className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              
              {/* Messages */}
              <ScrollArea className="flex-1 p-4">
                <div className="space-y-4">
                  {selectedConversation.messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${message.sender === 'doctor' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[70%] rounded-2xl px-4 py-2 ${
                          message.sender === 'doctor'
                            ? 'bg-sofia-600 text-white rounded-tr-none'
                            : 'bg-gray-100 text-gray-800 rounded-tl-none'
                        }`}
                      >
                        <p>{message.text}</p>
                        <div
                          className={`text-xs mt-1 text-right ${
                            message.sender === 'doctor' ? 'text-sofia-100' : 'text-gray-500'
                          }`}
                        >
                          {formatMessageTime(message.timestamp)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
              
              {/* Input */}
              <div className="p-4 border-t">
                <div className="flex gap-2">
                  <Input
                    placeholder="Digite uma mensagem..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    className="flex-1"
                  />
                  <Button
                    className="bg-sofia-600 hover:bg-sofia-700"
                    onClick={handleSendMessage}
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <p className="text-gray-500">Selecione uma conversa para começar</p>
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
};

export default ConversasPage;
