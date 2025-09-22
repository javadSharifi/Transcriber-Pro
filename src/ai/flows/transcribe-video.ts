'use server';

/**
 * @fileOverview A media transcription AI agent.
 *
 * - transcribeVideo - A function that handles the media transcription process.
 * - TranscribeVideoInput - The input type for the transcribeVideo function.
 * - TranscribeVideoOutput - The return type for the transcribeVideo function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const TranscribeVideoInputSchema = z.object({
  mediaDataUri: z
    .string()
    .describe(
      'An audio or video file as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.'
    ),
  language: z.string().optional().describe('The language of the media, either Farsi or English. Defaults to Farsi.'),
});
export type TranscribeVideoInput = z.infer<typeof TranscribeVideoInputSchema>;

const TranscribeVideoOutputSchema = z.object({
  transcription: z.string().describe('The transcription of the media file.'),
});
export type TranscribeVideoOutput = z.infer<typeof TranscribeVideoOutputSchema>;

export async function transcribeVideo(input: TranscribeVideoInput): Promise<TranscribeVideoOutput> {
  return transcribeVideoFlow(input);
}

const prompt = ai.definePrompt({
  name: 'transcribeVideoPrompt',
  input: {schema: TranscribeVideoInputSchema},
  output: {schema: TranscribeVideoOutputSchema},
  prompt: `You are an expert transcriptionist.

You will transcribe the audio from the media provided, and return the transcription in the specified language.
If the language is Farsi and you encounter an English word, please write the English word itself in the Farsi transcription.

Language: {{{language}}}
Media: {{media url=mediaDataUri}}

Transcription:`,
});

const transcribeVideoFlow = ai.defineFlow(
  {
    name: 'transcribeVideoFlow',
    inputSchema: TranscribeVideoInputSchema,
    outputSchema: TranscribeVideoOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
