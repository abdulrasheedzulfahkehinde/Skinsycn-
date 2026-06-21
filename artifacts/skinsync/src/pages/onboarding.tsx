import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@workspace/replit-auth-web";
import {
  useSendChatbotMessage,
  useGetChatHistory,
  getGetChatHistoryQueryKey,
  useRequestUploadUrl,
  useCreatePhotoAssessment,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Send, Camera, MessageCircle, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

type Path = "chat" | "photo" | null;

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const [path, setPath] = useState<Path>(null);
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const queryClient = useQueryClient();

  const { data: chatHistory } = useGetChatHistory({
    query: { queryKey: getGetChatHistoryQueryKey() },
  });

  const sendMessage = useSendChatbotMessage();
  const requestUpload = useRequestUploadUrl();
  const createPhotoAssessment = useCreatePhotoAssessment();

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

    const urlData = await requestUpload.mutateAsync({
      data: { filename: file.name, contentType: file.type },
    });

    await fetch(urlData.uploadUrl, {
      method: "PUT",
      body: file,
      headers: { "Content-Type": file.type },
    });

    createPhotoAssessment.mutate(
      { data: { photoUrl: urlData.publicUrl } },
      { onSuccess: () => setLocation("/dashboard") },
    );
  };

  if (!path) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full text-center space-y-8">
          <div>
            <h1 className="text-4xl font-serif mb-3">Know Your Skin</h1>
            <p className="text-muted-foreground text-lg">
              Start with a quick skin assessment so we can personalize your journey.
            </p>
          </div>
          <div className="grid gap-4">
            <button
              data-testid="button-chat-assessment"
              onClick={() => setPath("chat")}
              className="flex items-center gap-4 p-5 bg-card border border-border rounded-2xl hover:border-primary hover:shadow-md transition-all text-left"
            >
              <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center flex-none">
                <MessageCircle className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="font-semibold">Chat with Lola AI</p>
                <p className="text-sm text-muted-foreground">Answer a few questions about your skin</p>
              </div>
              <ArrowRight className="w-5 h-5 text-muted-foreground ml-auto" />
            </button>
            <button
              data-testid="button-photo-assessment"
              onClick={() => setPath("photo")}
              className="flex items-center gap-4 p-5 bg-card border border-border rounded-2xl hover:border-primary hover:shadow-md transition-all text-left"
            >
              <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center flex-none">
                <Camera className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="font-semibold">Upload a Photo</p>
                <p className="text-sm text-muted-foreground">Get an AI-powered skin analysis from a selfie</p>
              </div>
              <ArrowRight className="w-5 h-5 text-muted-foreground ml-auto" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (path === "photo") {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full text-center space-y-6">
          <h1 className="text-3xl font-serif">Upload Your Selfie</h1>
          <p className="text-muted-foreground">Take a clear, well-lit photo of your face for the best analysis.</p>
          {createPhotoAssessment.isPending || requestUpload.isPending ? (
            <div className="flex flex-col items-center gap-4 py-12">
              <Loader2 className="w-10 h-10 animate-spin text-primary" />
              <p className="text-muted-foreground">Analyzing your skin...</p>
            </div>
          ) : (
            <label
              data-testid="input-photo-upload"
              className="block w-full aspect-square rounded-2xl border-2 border-dashed border-primary/30 hover:border-primary cursor-pointer flex items-center justify-center bg-secondary/50"
            >
              <div className="text-center p-8">
                <Camera className="w-12 h-12 text-primary/50 mx-auto mb-3" />
                <p className="font-medium">Click to upload photo</p>
                <p className="text-sm text-muted-foreground mt-1">JPG, PNG, WEBP</p>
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
          <div
            key={idx}
            data-testid={`message-${msg.role}-${idx}`}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                msg.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border"
              }`}
            >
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
            data-testid="input-chat-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your skin concerns..."
            className="resize-none"
            rows={2}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
          />
          <Button
            data-testid="button-send-message"
            onClick={handleSend}
            disabled={!message.trim() || isSending}
            size="icon"
            className="self-end h-10 w-10"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
        {(chatHistory?.length ?? 0) >= 4 && (
          <button
            data-testid="button-continue-to-dashboard"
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
