import React, { useState, useEffect, useRef } from "react";
import { Send, Plus, Trash2, MessageSquare, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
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
}

export default function Chat() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingContent]);

  async function loadConversations() {
    try {
      const res = await fetch("/api/openai/conversations", { credentials: "include" });
      if (res.ok) {
        const data: Conversation[] = await res.json();
        setConversations(data);
        if (data.length > 0) {
          await selectConversation(data[data.length - 1].id);
        }
      }
    } catch {}
  }

  async function selectConversation(id: number) {
    setActiveId(id);
    try {
      const res = await fetch(`/api/openai/conversations/${id}`, { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    } catch {}
  }

  // Returns the new conversation id
  async function createConversation(title: string): Promise<number | null> {
    try {
      const res = await fetch("/api/openai/conversations", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });
      if (res.ok) {
        const convo: Conversation = await res.json();
        setConversations((prev) => [...prev, convo]);
        setActiveId(convo.id);
        setMessages([]);
        return convo.id;
      }
    } catch {}
    return null;
  }

  async function deleteConversation(id: number, e: React.MouseEvent) {
    e.stopPropagation();
    try {
      await fetch(`/api/openai/conversations/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
    } catch {}
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeId === id) {
      setActiveId(null);
      setMessages([]);
    }
  }

  async function sendMessage(conversationId?: number) {
    const content = input.trim();
    if (!content || streaming) return;

    // Determine which conversation to use — create one if needed
    let targetId = conversationId ?? activeId;
    if (!targetId) {
      const firstWords = content.split(" ").slice(0, 5).join(" ");
      targetId = await createConversation(firstWords || "Skincare Chat");
      if (!targetId) {
        toast({ title: "Error", description: "Could not start a conversation", variant: "destructive" });
        return;
      }
    }

    setInput("");
    setStreaming(true);
    setStreamingContent("");

    // Auto-resize textarea back
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    const tempUserMsg: Message = {
      id: Date.now(),
      role: "user",
      content,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const res = await fetch(`/api/openai/conversations/${targetId}/messages`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      if (!res.ok || !res.body) {
        throw new Error(`Server error: ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let assistantText = "";
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.content) {
              assistantText += data.content;
              setStreamingContent(assistantText);
            }
            if (data.done) {
              setMessages((prev) => [
                ...prev,
                {
                  id: Date.now() + 1,
                  role: "assistant",
                  content: assistantText,
                  createdAt: new Date().toISOString(),
                },
              ]);
              setStreamingContent("");
            }
            if (data.error) {
              toast({ title: "AI Error", description: data.error, variant: "destructive" });
            }
          } catch {}
        }
      }
    } catch (err: any) {
      toast({ title: "Connection Error", description: err.message, variant: "destructive" });
    } finally {
      setStreaming(false);
      setStreamingContent("");
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function handleInput(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setInput(e.target.value);
    // Auto-grow textarea
    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 128)}px`;
  }

  const suggestions = [
    "What's a good routine for oily skin?",
    "How do I fade dark spots naturally?",
    "Which ingredients help with acne?",
    "Build me a morning skincare routine",
  ];

  return (
    <div className="flex h-[calc(100dvh-4rem)] overflow-hidden">
      {/* Sidebar */}
      <div className="hidden md:flex w-64 flex-col border-r bg-muted/30 p-3 gap-2">
        <Button
          onClick={() => createConversation("New Chat")}
          variant="outline"
          className="w-full gap-2 justify-start"
        >
          <Plus className="h-4 w-4" />
          New Chat
        </Button>
        <ScrollArea className="flex-1">
          <div className="flex flex-col gap-1 pr-1">
            {conversations.length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-6">
                No chats yet — start typing!
              </p>
            )}
            {[...conversations].reverse().map((c) => (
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
                  className="h-3.5 w-3.5 shrink-0 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity"
                  onClick={(e) => deleteConversation(c.id, e)}
                />
              </button>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Main area */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Header */}
        <div className="border-b px-4 py-3 flex items-center gap-2 bg-background shrink-0">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h1 className="font-semibold text-sm">Lola — AI Skincare Assistant</h1>
            <p className="text-xs text-muted-foreground">Ask me anything about skincare</p>
          </div>
          <div className="ml-auto md:hidden">
            <Button
              onClick={() => createConversation("New Chat")}
              variant="ghost"
              size="icon"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 px-4 py-4">
          {messages.length === 0 && !streaming && (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center gap-4 py-8">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                <Sparkles className="h-8 w-8 text-primary" />
              </div>
              <div>
                <h2 className="font-semibold text-xl">Hi! I'm Lola 🌿</h2>
                <p className="text-sm text-muted-foreground max-w-xs mt-1">
                  Your personal AI skincare guide. Ask about routines, ingredients, skin concerns, and more!
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-md">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setInput(s);
                      textareaRef.current?.focus();
                    }}
                    className="text-left text-xs border rounded-xl px-3 py-2.5 hover:bg-muted transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-4 max-w-2xl mx-auto">
            {messages.map((m) => (
              <div
                key={m.id}
                className={cn("flex gap-3", m.role === "user" ? "justify-end" : "justify-start")}
              >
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

            {/* Streaming bubble */}
            {streaming && (
              <div className="flex gap-3 justify-start">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="h-4 w-4 text-primary" />
                </div>
                <div className="rounded-2xl rounded-bl-sm px-4 py-2.5 text-sm max-w-[80%] bg-muted whitespace-pre-wrap leading-relaxed">
                  {streamingContent ? (
                    <>
                      {streamingContent}
                      <span className="inline-block w-1.5 h-4 bg-primary/60 ml-0.5 animate-pulse rounded-sm align-middle" />
                    </>
                  ) : (
                    <span className="flex gap-1 items-center h-5">
                      <span className="w-2 h-2 bg-primary/40 rounded-full animate-bounce [animation-delay:0ms]" />
                      <span className="w-2 h-2 bg-primary/40 rounded-full animate-bounce [animation-delay:150ms]" />
                      <span className="w-2 h-2 bg-primary/40 rounded-full animate-bounce [animation-delay:300ms]" />
                    </span>
                  )}
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        </ScrollArea>

        {/* Input */}
        <div className="border-t p-4 bg-background shrink-0">
          <div className="max-w-2xl mx-auto flex gap-2 items-end">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInput}
              onKeyDown={handleKeyDown}
              placeholder="Ask Lola about your skin…"
              rows={1}
              disabled={streaming}
              className="flex-1 resize-none rounded-xl border border-input bg-background px-3 py-2.5 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 disabled:opacity-50 min-h-[44px] max-h-32 leading-relaxed"
              style={{ height: "44px" }}
            />
            <Button
              onClick={() => sendMessage()}
              disabled={!input.trim() || streaming}
              size="icon"
              className="shrink-0 h-11 w-11 rounded-xl"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground text-center mt-2">
            Lola gives general skincare advice — consult a dermatologist for medical concerns.
          </p>
        </div>
      </div>
    </div>
  );
}
