import { useState } from "react";
import { useLocation } from "wouter";
import {
  useSendChatbotMessage,
  useGetChatHistory,
  getGetChatHistoryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Send, Camera, MessageCircle, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

type Path = "chat" | "photo" | null;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const [path, setPath] = useState<Path>(null);
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: chatHistory } = useGetChatHistory({
    query: { queryKey: getGetChatHistoryQueryKey() },
  });

  const sendMessage = useSendChatbotMessage();

  const handleSend = async () => {
    if (!message.trim() || isSending) return;
    const text = message.trim();
    setMessage("");
    setIsSending(true);
    sendMessage.mutate(
      { data: { message: text } },
      {
        onSettled: () => {
          setIsSending(false);
          queryClient.invalidateQueries({ queryKey: getGetChatHistoryQueryKey() });
        },
      },
    );
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({ title: "Please select an image file", variant: "destructive" });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "Image must be under 10 MB", variant: "destructive" });
      return;
    }

    setIsAnalyzing(true);
    try {
      // Convert image to base64 client-side and send directly — no object storage needed
      const base64 = await fileToBase64(file);

      const res = await fetch(`${BASE}/api/assessment/photo`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ base64Data: base64, contentType: file.type }),
      });

      if (!res.ok) throw new Error("Analysis failed. Please try again.");
      setLocation("/dashboard");
    } catch (err: any) {
      toast({ title: err.message || "Upload failed", variant: "destructive" });
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (!path) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full text-center space-y-6 sm:space-y-8">
          <div>
            <h1 className="text-2xl sm:text-4xl font-serif mb-2 sm:mb-3 leading-tight">Know Your Skin</h1>
            <p className="text-muted-foreground text-base sm:text-lg">
              Start with a quick skin assessment so we can personalize your journey.
            </p>
          </div>
          <div className="grid gap-3 sm:gap-4">
            <button
              onClick={() => setPath("chat")}
              className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5 bg-card border border-border rounded-2xl hover:border-primary hover:shadow-md transition-all text-left"
            >
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-primary/10 rounded-xl flex items-center justify-center flex-none">
                <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm sm:text-base">Chat with Lola AI</p>
                <p className="text-xs sm:text-sm text-muted-foreground">Answer a few questions about your skin</p>
              </div>
              <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground flex-none" />
            </button>
            <button
              onClick={() => setPath("photo")}
              className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5 bg-card border border-border rounded-2xl hover:border-primary hover:shadow-md transition-all text-left"
            >
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-primary/10 rounded-xl flex items-center justify-center flex-none">
                <Camera className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm sm:text-base">Upload a Photo</p>
                <p className="text-xs sm:text-sm text-muted-foreground">Get an AI-powered skin analysis from a selfie</p>
              </div>
              <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground flex-none" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (path === "photo") {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full text-center space-y-4 sm:space-y-6">
          <h1 className="text-2xl sm:text-3xl font-serif leading-tight">Upload Your Selfie</h1>
          <p className="text-muted-foreground text-sm sm:text-base">Take a clear, well-lit photo of your face for the best analysis. Any size works!</p>
          {isAnalyzing ? (
            <div className="flex flex-col items-center gap-4 py-12">
              <Loader2 className="w-10 h-10 animate-spin text-primary" />
              <p className="text-muted-foreground">Analyzing your skin with AI…</p>
              <p className="text-xs text-muted-foreground">This may take a few seconds</p>
            </div>
          ) : (
            <label className="block w-full aspect-square rounded-2xl border-2 border-dashed border-primary/30 hover:border-primary cursor-pointer flex items-center justify-center bg-secondary/50">
              <div className="text-center p-8">
                <Camera className="w-12 h-12 text-primary/50 mx-auto mb-3" />
                <p className="font-medium">Click to upload photo</p>
                <p className="text-sm text-muted-foreground mt-1">JPG, PNG, WEBP — up to 10 MB</p>
              </div>
              <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
            </label>
          )}
          <button onClick={() => setPath(null)} className="text-sm text-muted-foreground hover:text-foreground">
            Go back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-80px)] max-w-2xl mx-auto">
      <div className="p-4 border-b border-border">
        <h1 className="text-xl font-serif">Lola AI Skincare Consultant</h1>
        <p className="text-sm text-muted-foreground">Tell me about your skin concerns</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {(!chatHistory || chatHistory.length === 0) && (
          <div className="text-center py-8 text-muted-foreground">
            <p>Start by telling me your main skin concern...</p>
          </div>
        )}
        {chatHistory?.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-card border border-border"}`}>
              <p className="text-sm">{msg.content}</p>
            </div>
          </div>
        ))}
        {isSending && (
          <div className="flex justify-start">
            <div className="bg-card border border-border rounded-2xl px-4 py-3">
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            </div>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-border">
        <div className="flex gap-2">
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your skin concerns..."
            className="resize-none"
            rows={2}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
          />
          <Button onClick={handleSend} disabled={!message.trim() || isSending} size="icon" className="self-end h-10 w-10">
            <Send className="w-4 h-4" />
          </Button>
        </div>
        {(chatHistory?.length ?? 0) >= 4 && (
          <button
            onClick={() => setLocation("/dashboard")}
            className="mt-3 w-full py-2.5 bg-primary text-primary-foreground rounded-xl font-medium text-sm"
          >
            Continue to Dashboard
          </button>
        )}
      </div>
    </div>
  );
}
