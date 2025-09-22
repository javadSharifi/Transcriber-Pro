"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  UploadCloud,
  Download,
  Loader2,
  Languages,
  FileText,
  Clapperboard,
  BookCheck,
  FileAudio,
  Trash2,
} from "lucide-react";
import { handleTranscribe, handleSummarize } from "./actions";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Home() {
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [mediaDuration, setMediaDuration] = useState(0);
  const [language, setLanguage] = useState<"fa" | "en">("fa");
  const [transcription, setTranscription] = useState("");
  const [summary, setSummary] = useState("");
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activeTab, setActiveTab] = useState("transcription");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTranscribing) {
      setProgress(0);
      let currentProgress = 0;
      interval = setInterval(() => {
        currentProgress += 5;
        if (currentProgress > 95) {
          if (interval) clearInterval(interval);
        } else {
          setProgress(currentProgress);
        }
      }, 500);
    } else {
      setProgress(100);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTranscribing]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 50 * 1024 * 1024) {
        // 50MB limit
        toast({
          variant: "destructive",
          title: "File too large",
          description: "Please upload a file smaller than 50MB.",
        });
        return;
      }
      setMediaFile(file);
      const url = URL.createObjectURL(file);
      setMediaUrl(url);
      setTranscription("");
      setSummary("");
    }
  };

  const handleReset = () => {
    setMediaFile(null);
    setMediaUrl(null);
    setTranscription("");
    setSummary("");
    setProgress(0);
    setActiveTab("transcription");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const onTranscribe = async () => {
    if (!mediaFile) return;

    setIsTranscribing(true);
    setTranscription("");
    setSummary("");

    const reader = new FileReader();
    reader.readAsDataURL(mediaFile);
    reader.onloadend = async () => {
      const base64data = reader.result as string;
      const result = await handleTranscribe(base64data, language);
      setIsTranscribing(false);
      setProgress(100);
      if (result.error) {
        toast({
          variant: "destructive",
          title: "Transcription Error",
          description: result.error,
        });
        setTranscription(`Error: ${result.error}`);
      } else if (result.transcription) {
        setTranscription(result.transcription);
        toast({
          title: "Success!",
          description: "Your file has been transcribed.",
        });
      }
    };
    reader.onerror = () => {
      setIsTranscribing(false);
      toast({
        variant: "destructive",
        title: "File Read Error",
        description: "Could not read the selected file.",
      });
    };
  };

  const onSummarize = async () => {
    if (!transcription) return;

    setIsSummarizing(true);
    setSummary("");

    const result = await handleSummarize(transcription);
    setIsSummarizing(false);

    if (result.error) {
      toast({
        variant: "destructive",
        title: "Summarization Error",
        description: result.error,
      });
      setSummary(`Error: ${result.error}`);
    } else if (result.summary) {
      setSummary(result.summary);
      toast({
        title: "Summary Ready!",
        description: "The transcription has been summarized.",
      });
    }
  };

  const formatTimeSrt = (time: number) => {
    const hours = Math.floor(time / 3600)
      .toString()
      .padStart(2, "0");
    const minutes = Math.floor((time % 3600) / 60)
      .toString()
      .padStart(2, "0");
    const seconds = Math.floor(time % 60)
      .toString()
      .padStart(3, "0");
    const milliseconds = Math.floor((time * 1000) % 1000)
      .toString()
      .padStart(3, "0");
    return `${hours}:${minutes}:${seconds},${milliseconds}`;
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const onDownloadTxt = () => {
    const content = activeTab === "summary" ? summary : transcription;
    const suffix = activeTab === "summary" ? "summary" : "transcription";
    const filename = `${
      mediaFile?.name.split(".").slice(0, -1).join(".") || suffix
    }.${suffix}.txt`;
    downloadFile(content, filename, "text/plain;charset=utf-8");
  };

  const onDownloadSrt = () => {
    if (activeTab === "transcription" && mediaFile?.type.startsWith("video/")) {
      const content = `1\n${formatTimeSrt(0)} --> ${formatTimeSrt(
        mediaDuration
      )}\n\n${transcription}`;
      const filename = `${
        mediaFile?.name.split(".").slice(0, -1).join(".") || "transcription"
      }.srt`;
      downloadFile(content, filename, "application/x-subrip;charset=utf-8");
    }
  };

  const onDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const files = event.dataTransfer.files;
    if (
      files &&
      files[0] &&
      (files[0].type.startsWith("video/") || files[0].type.startsWith("audio/"))
    ) {
      const mockEvent = {
        target: { files },
      } as unknown as React.ChangeEvent<HTMLInputElement>;
      handleFileChange(mockEvent);
    }
  }, []);

  const onDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const isProcessing = isTranscribing || isSummarizing;
  const isVideo = mediaFile?.type.startsWith("video/");

  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 sm:p-6 md:p-8">
      <Card className="w-full max-w-2xl shadow-2xl">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 p-2 rounded-lg">
              <Clapperboard className="h-6 w-6 text-primary" />
            </div>
            <CardTitle className="text-2xl font-headline">
              Transcriber Pro
            </CardTitle>
          </div>
          <CardDescription>
            Upload an audio or video file to transcribe, then get a professional
            summary.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {!mediaFile ? (
            <div
              className="flex flex-col items-center justify-center w-full h-56 border-2 border-dashed border-border rounded-lg cursor-pointer hover:bg-accent/50 transition-colors p-4 text-center"
              onClick={() => fileInputRef.current?.click()}
              onDrop={onDrop}
              onDragOver={onDragOver}
            >
              <UploadCloud className="h-10 w-10 text-muted-foreground mb-2" />
              <p className="text-muted-foreground">
                <span className="font-semibold text-primary">
                  Click to upload
                </span>{" "}
                or drag and drop
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                MP3, MP4, MOV, etc. (Max 50MB)
              </p>
              <div className="text-xs text-muted-foreground mt-4 border-t border-border pt-3 w-full max-w-md">
                <p>
                  Have a video file? To reduce upload size, you can convert it
                  to audio first using an online tool.
                </p>
                <a
                  href="https://www.notta.ai/en/tools/online-audio-converter"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  Try Notta Audio Converter
                </a>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*,audio/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="w-full overflow-hidden rounded-lg border">
                {isVideo ? (
                  <video
                    ref={mediaRef as React.Ref<HTMLVideoElement>}
                    src={mediaUrl || ""}
                    controls
                    className="w-full aspect-video"
                    onLoadedMetadata={() =>
                      setMediaDuration(
                        (mediaRef.current as HTMLVideoElement)?.duration || 0
                      )
                    }
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center p-8 bg-muted/50">
                    <FileAudio className="w-16 h-16 text-muted-foreground mb-4" />
                    <audio
                      ref={mediaRef as React.Ref<HTMLAudioElement>}
                      src={mediaUrl || ""}
                      controls
                      className="w-full"
                      onLoadedMetadata={() =>
                        setMediaDuration(
                          (mediaRef.current as HTMLAudioElement)?.duration || 0
                        )
                      }
                    />
                  </div>
                )}
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground truncate pr-4">
                  {mediaFile.name}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground flex-shrink-0">
                    {(mediaFile.size / 1024 / 1024).toFixed(2)} MB
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleReset}
                    disabled={isProcessing}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                    <span className="sr-only">New Transcription</span>
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <Label htmlFor="language">Language</Label>
              <Select
                value={language}
                onValueChange={(value: "fa" | "en") => setLanguage(value)}
                disabled={isProcessing}
              >
                <SelectTrigger id="language">
                  <SelectValue placeholder="Select language" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fa">Farsi (فارسی)</SelectItem>
                  <SelectItem value="en">English</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={onTranscribe}
              disabled={!mediaFile || isProcessing}
              className="w-full"
            >
              {isTranscribing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Languages className="mr-2 h-4 w-4" />
              )}
              {isTranscribing ? "Transcribing..." : "Transcribe"}
            </Button>
          </div>

          {(isTranscribing || transcription) && (
            <div className="space-y-2">
              <Label>Result</Label>
              {isTranscribing && (
                <Progress value={progress} className="w-full" />
              )}
              <Tabs
                value={activeTab}
                onValueChange={setActiveTab}
                className="w-full"
              >
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="transcription" disabled={isTranscribing}>
                    Transcription
                  </TabsTrigger>
                  <TabsTrigger
                    value="summary"
                    disabled={!transcription || isTranscribing || isSummarizing}
                  >
                    Summary
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="transcription">
                  <Textarea
                    id="transcription"
                    value={transcription}
                    onChange={(e) => setTranscription(e.target.value)}
                    rows={10}
                    className="bg-card"
                    placeholder={
                      isTranscribing
                        ? "Transcribing in progress..."
                        : "Your transcription will appear here..."
                    }
                    readOnly={isTranscribing}
                  />
                </TabsContent>
                <TabsContent value="summary">
                  {!summary && !isSummarizing && (
                    <div className="flex flex-col items-center justify-center h-48 border-2 border-dashed rounded-lg space-y-2">
                      <p className="text-muted-foreground">
                        Get a summary of the transcription.
                      </p>
                      <Button
                        onClick={onSummarize}
                        disabled={!transcription || isSummarizing}
                      >
                        <BookCheck className="mr-2 h-4 w-4" />
                        Generate Summary
                      </Button>
                    </div>
                  )}
                  {(summary || isSummarizing) && (
                    <Textarea
                      id="summary"
                      value={summary}
                      rows={10}
                      className="bg-card"
                      placeholder={
                        isSummarizing
                          ? "Summarizing in progress..."
                          : "Your summary will appear here..."
                      }
                      readOnly={true}
                    />
                  )}
                </TabsContent>
              </Tabs>
            </div>
          )}
        </CardContent>
        {((activeTab === "transcription" &&
          transcription &&
          !transcription.startsWith("Error:")) ||
          (activeTab === "summary" &&
            summary &&
            !summary.startsWith("Error:"))) && (
          <CardFooter className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={onDownloadTxt}
              disabled={isProcessing}
            >
              <FileText className="mr-2 h-4 w-4" />
              Download .txt
            </Button>
            {activeTab === "transcription" && isVideo && (
              <Button
                variant="outline"
                onClick={onDownloadSrt}
                disabled={isProcessing}
              >
                <Download className="mr-2 h-4 w-4" />
                Download .srt
              </Button>
            )}
          </CardFooter>
        )}
      </Card>
    </main>
  );
}
