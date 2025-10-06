import React, { useState, useRef, useEffect } from 'react';
import { Invoice } from '../types.ts';
import { getChatResponse } from '../services/geminiService.ts';
import { LoaderIcon } from './icons.tsx';

interface ChatMessage {
    sender: 'user' | 'bot';
    text: string;
}

const ChatbotView: React.FC<{ invoices: Invoice[] }> = ({ invoices }) => {
    const [messages, setMessages] = useState<ChatMessage[]>([
        { sender: 'bot', text: '¡Hola! Soy tu asistente de facturas. Puedes preguntarme sobre tus gastos. Por ejemplo: "¿Cuánto gasté el mes pasado?" o "Muéstrame las facturas de [proveedor]".' }
    ]);
    const [input, setInput] = useState('');
    const [isThinking, setIsThinking] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(scrollToBottom, [messages]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isThinking) return;

        const userMessage: ChatMessage = { sender: 'user', text: input };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsThinking(true);
        
        try {
            const botResponseText = await getChatResponse(input, invoices);
            const botMessage: ChatMessage = { sender: 'bot', text: botResponseText };
            setMessages(prev => [...prev, botMessage]);
        } catch (error) {
            const errorMessage: ChatMessage = { sender: 'bot', text: "Lo siento, hubo un error al procesar tu pregunta." };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsThinking(false);
        }
    };

    return (
        <div className="h-full flex flex-col bg-white rounded-lg shadow-md">
            <div className="flex-1 p-6 overflow-y-auto space-y-4">
                {messages.map((msg, index) => (
                    msg.sender === 'bot' ? (
                        <div key={index} className="flex items-start gap-3">
                            <div className="w-10 h-10 flex-shrink-0 bg-indigo-500 rounded-full flex items-center justify-center text-white font-bold">IA</div>
                            <div className="bg-gray-100 p-3 rounded-lg max-w-lg prose prose-sm"><p>{msg.text}</p></div>
                        </div>
                    ) : (
                        <div key={index} className="flex items-start gap-3 justify-end">
                            <div className="bg-indigo-500 text-white p-3 rounded-lg max-w-lg"><p className="text-sm">{msg.text}</p></div>
                            <div className="w-10 h-10 flex-shrink-0 bg-gray-200 rounded-full flex items-center justify-center font-bold">TÚ</div>
                        </div>
                    )
                ))}
                {isThinking && (
                    <div className="flex items-start gap-3">
                        <div className="w-10 h-10 flex-shrink-0 bg-indigo-500 rounded-full flex items-center justify-center text-white font-bold">IA</div>
                        <div className="bg-gray-100 p-3 rounded-lg max-w-lg">
                            <div className="flex items-center space-x-1">
                                <span className="h-2 w-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                                <span className="h-2 w-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                                <span className="h-2 w-2 bg-gray-500 rounded-full animate-bounce"></span>
                            </div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>
            <div className="p-4 border-t">
                <form onSubmit={handleSubmit} className="flex items-center gap-3">
                    <input type="text" value={input} onChange={e => setInput(e.target.value)} placeholder="Escribe tu pregunta..." className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500" autoComplete="off" disabled={isThinking}/>
                    <button type="submit" className="bg-indigo-600 rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 disabled:bg-indigo-300" disabled={isThinking}>
                         {isThinking ? <LoaderIcon className="w-5 h-5 text-white animate-spin"/> : <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-white"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default ChatbotView;