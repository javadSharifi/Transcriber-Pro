'use server';

import { transcribeVideo } from '@/ai/flows/transcribe-video';
import type { TranscribeVideoInput } from '@/ai/flows/transcribe-video';
import { summarizeText } from '@/ai/flows/summarize-text';

export async function handleTranscribe(
  mediaDataUri: string,
  language: 'fa' | 'en'
): Promise<{ transcription?: string; error?: string }> {
  try {
    const input: TranscribeVideoInput = { 
      mediaDataUri, 
      language: language === 'fa' ? 'Farsi' : 'English' 
    };
    const result = await transcribeVideo(input);
    
    if (!result || !result.transcription) {
      return { error: 'Transcription failed: No output from AI model.' };
    }
    
    return { transcription: result.transcription };

  } catch (e) {
    console.error('Transcription error:', e);
    const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred during transcription.';
    return { error: `Transcription failed: ${errorMessage}` };
  }
}


export async function handleSummarize(
  text: string
): Promise<{ summary?: string; error?: string }> {
  try {
    const result = await summarizeText({ textToSummarize: text });
    
    if (!result || !result.summary) {
      return { error: 'Summarization failed: No output from AI model.' };
    }
    
    return { summary: result.summary };

  } catch (e) {
    console.error('Summarization error:', e);
    const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred during summarization.';
    return { error: `Summarization failed: ${errorMessage}` };
  }
}
