import React, { useState, useEffect, useRef } from "react";
import { Send, Plus, Trash2, MessageSquare, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface Message {
  id: number;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

interface Conversation {
  id: number;
  title: string;
  createdAt: string;
  messages?: Message[];
}

export default function Chat() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingContent]);

  async function loadConversations() {
    const res = await fetch("/api/openai/conversations", { credentials: "include" });
    if (res.ok) {
      const data = await res.json();
      setConversations(data);
      if (data.length > 0 && !activeId) {
        selectConversation(data[data.length - 1].id);
      }
    }
  }

  async function selectConversation(id: number) {
    setActiveId(id);
    const res = await fetch(`/api/openai/conversations/${id}`, { credentials: "include" });
    if (res.ok) {
      const data = await res.json();
      setMessages(data.messages || []);
    }
  }

  async function newConversation() {
    const res = await fetch("/api/openai/conversations", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Skincare Chat" }),
    });
    if (res.ok) {
      const convo = await res.json();
      setConversations((prev) => [...prev, convo]);
      setActiveId(convo.id);
      setMessages([]);
    }
  }

  async function deleteConversation(id: number, e: React.MouseEvent) {
    e.stopPropagation();
    await fetch(`/api/openai/conversations/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeId === id) {
      setActiveId(null);
      setMessages([]);
    }
  }

  async function sendMessage() {
    if (!input.trim() || streaming) return;
    if (!activeId) {
      await newConversation();
      return;
    }

    const userMsg = input.trim();
    setInput("");
    setStreaming(true);
    setStreamingContent("");

    const tempUserMsg: Message = {
      id: Date.now(),
      role: "user",
      content: userMsg,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const res = await fetch(`/api/openai/conversations/${activeId}/messages`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: userMsg }),
      });

      if (!res.ok || !res.body) throw new Error("Failed to connect");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let assistantText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.content) {
              assistantText += data.content;
              setStreamingContent(assistantText);
            }
            if (data.done) {
              const assistantMsg: Message = {
                id: Date.now() + 1,
                role: "assistant",
                content: assistantText,
                createdAt: new Date().toISOString(),
              };
              setMessages((prev) => [...prev, assistantMsg]);
              setStreamingContent("");
            }
            if (data.error) {
              toast({ title: "AI Error", description: data.error, variant: "destructive" });
            }
          } catch {}
        }
      }
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setStreaming(false);
      setStreamingContent("");
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!activeId) {
        newConversation().then(sendMessage);
      } else {
        sendMessage();
      }
    }
  }

  const activeConvo = conversations.find((c) => c.id === activeId);

  return (
    <div className="flex h-[calc(100dvh-4rem)] overflow-hidden">
      {/* Sidebar */}
      <div className="hidden md:flex w-64 flex-col border-r bg-muted/30 p-3 gap-2">
        <Button onClick={newConversation} variant="outline" className="w-full gap-2 justify-start">
          <Plus className="h-4 w-4" />
          New Chat
        </Button>
        <ScrollArea className="flex-1">
          <div className="flex flex-col gap-1">
            {conversations.length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-4">No chats yet</p>
            )}
            {conversations.map((c) => (
              <button
                key={c.id}
                onClick={() => selectConversation(c.id)}
                className={cn(
                  "flex items-center gap-2 w-full text-left px-3 py-2 rounded-md text-sm hover:bg-muted transition-colors group",
                  activeId === c.id && "bg-muted font-medium"
                )}
              >
                <MessageSquare className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="flex-1 truncate">{c.title}</span>
                <Trash2
                  className="h-3.5 w-3.5 shrink-0 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive"
                  onClick={(e) => deleteConversation(c.id, e)}
                />
              </button>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Main chat area */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Header */}
        <div className="border-b px-4 py-3 flex items-center gap-2 bg-background">
          <Sparkles className="h-5 w-5 text-primary" />
          <div>
            <h1 className="font-semibold text-sm">Lola AI Skincare Assistant</h1>
            <p className="text-xs text-muted-foreground">
              {activeConvo ? activeConvo.title : "Ask me anything about skincare"}
            </p>
          </div>
          <div className="ml-auto md:hidden">
            <Button onClick={newConversation} variant="ghost" size="icon">
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 px-4 py-4">
          {messages.length === 0 && !streaming && (
            <div className="flex flex-col items-center justify-center h-full text-center py-12 gap-4">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                <Sparkles className="h-8 w-8 text-primary" />
              </div>
              <div>
                <h2 className="font-semibold text-lg">Hi! I'm Lola 🌿</h2>
                <p className="text-sm text-muted-foreground max-w-xs mt-1">
                  Your personal AI skincare guide. Ask me about routines, ingredients, skin concerns, or anything skincare-related!
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-md mt-2">
                {[
                  "What's a good routine for oily skin?",
                  "How do I fade dark spots naturally?",
                  "What ingredients fight acne?",
                  "Build me a morning routine",
                ].map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => { setInput(suggestion); }}
                    className="text-left text-xs border rounded-lg px-3 py-2 hover:bg-muted transition-colors"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-4 max-w-2xl mx-auto">
            {messages.map((m) => (
              <div key={m.id} className={cn("flex gap-3", m.role === "user" ? "justify-end" : "justify-start")}>
                {m.role === "assistant" && (
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Sparkles className="h-4 w-4 text-primary" />
                  </div>
                )}
                <div
                  className={cn(
                    "rounded-2xl px-4 py-2.5 text-sm max-w-[80%] whitespace-pre-wrap leading-relaxed",
                    m.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-sm"
                      : "bg-muted rounded-bl-sm"
                  )}
                >
                  {m.content}
                </div>
              </div>
            ))}

            {streaming && streamingContent && (
              <div className="flex gap-3 justify-start">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="h-4 w-4 text-primary" />
                </div>
                <div className="rounded-2xl rounded-bl-sm px-4 py-2.5 text-sm max-w-[80%] bg-muted whitespace-pre-wrap leading-relaxed">
                  {streamingContent}
                  <span className="inline-block w-1.5 h-4 bg-primary/60 ml-0.5 animate-pulse rounded-sm align-middle" />
                </div>
              </div>
            )}

            {streaming && !streamingContent && (
              <div className="flex gap-3 justify-start">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <Sparkles className="h-4 w-4 text-primary" />
                </div>
                <div className="rounded-2xl rounded-bl-sm px-4 py-2.5 bg-muted flex gap-1 items-center">
                  <span className="w-2 h-2 bg-primary/40 rounded-full animate-bounce [animation-delay:0ms]" />
                  <span className="w-2 h-2 bg-primary/40 rounded-full animate-bounce [animation-delay:150ms]" />
                  <span className="w-2 h-2 bg-primary/40 rounded-full animate-bounce [animation-delay:300ms]" />
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        </ScrollArea>

        {/* Input area */}
        <div className="border-t p-4 bg-background">
          <div className="max-w-2xl mx-auto flex gap-2 items-end">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask Lola about your skin…"
              className="resize-none min-h-[44px] max-h-32 flex-1"
              rows={1}
              disabled={streaming}
            />
            <Button
              onClick={activeId ? sendMessage : () => newConversation().then(sendMessage)}
              disabled={!input.trim() || streaming}
              size="icon"
              className="shrink-0 h-11 w-11"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground text-center mt-2">
            Lola gives general skincare advice — always consult a dermatologist for medical concerns.
          </p>
        </div>
      </div>
    </div>
  );
}
