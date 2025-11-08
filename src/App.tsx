import { generatePrompt, generateImage as generateOpenAIImage } from './services/openai';
import React, { useEffect, useState } from 'react';
import { AnimateImagePage } from './components/AnimateImagePage';
import { ErrorModal } from './components/ErrorModal';
import { GeneratedImageModal } from './components/GeneratedImageModal';
import { SavingProgressPage } from './components/SavingProgressPage';
import { VideoPlayer } from './components/VideoPlayer';
import { useAuth } from './contexts/AuthContext';
import {
  ExplainerInputs,
  KineticTypographyInputs,
  LogoInputs,
  PromptFormat,
  StoryboardInputs,
  Video,
  YouTubeIntroInputs
} from './types';
import { trackEvent } from './utils/analytics';
import { saveToHistory } from './utils/history';

// OpenAI is initialized in services/openai.ts

const NO_TEXT_INSTRUCTION = `
**CRITICAL NO-TEXT RULE:** The user has explicitly disabled text generation. You MUST NOT include any descriptions of on-screen text, text overlays, typography, letters, words, captions, or fonts in your JSON output. All concepts must be represented purely visually.`;

const DETAILED_CINEMATIC_SYSTEM_INSTRUCTION = `You are a master prompt engineer for a state-of-the-art video generation AI. Your task is to convert user specifications into a structured JSON array.

**CRITICAL INSTRUCTIONS:**
1. **JSON Array Output ONLY:** Your entire response MUST be a single, valid JSON array. Do not include markdown formatting.
2. Return detailed cinematic prompts with camera angles, lighting, and visual descriptions.
3. Follow the exact JSON schema requested.`;

async function generateImage(
  prompt: string,
  aspectRatio: '16:9' | '4:3' = '16:9',
  imageFile: File | null = null,
  includeTextOnImage = true
): Promise<string> {
  const finalPrompt = includeTextOnImage
    ? prompt
    : `${prompt}, photorealistic, high detail, text-free, no text`;

  try {
    return await generateOpenAIImage(finalPrompt);
  } catch (error: any) {
    console.error('Image generation error:', error);
    throw error;
  }
}

async function generateContent(systemInstruction: string, userPrompt: string): Promise<string> {
  try {
    return await generatePrompt(systemInstruction, userPrompt);
  } catch (error: any) {
    console.error('Content generation error:', error);
    throw error;
  }
}

export default function App() {
  const { user } = useAuth();
  const [currentPage, setCurrentPage] = useState<'home' | 'animate' | 'saving'>('home');
  const [playingVideo, setPlayingVideo] = useState<Video | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleGenerateStoryboard = async (inputs: StoryboardInputs) => {
    try {
      trackEvent('generate_storyboard', { format: inputs.format });
      
      const systemPrompt = inputs.includeText 
        ? DETAILED_CINEMATIC_SYSTEM_INSTRUCTION
        : DETAILED_CINEMATIC_SYSTEM_INSTRUCTION + NO_TEXT_INSTRUCTION;

      const userPrompt = `Create a video storyboard with ${inputs.sceneCount} scenes for: ${inputs.description}. 
      Format: ${inputs.format}. Duration: ${inputs.duration} seconds per scene.`;

      const result = await generateContent(systemPrompt, userPrompt);
      
      // Save to history if user is logged in
      if (user) {
        await saveToHistory({
          type: 'storyboard',
          title: inputs.description.substring(0, 50),
          prompt: result,
          inputs: inputs as any,
          userId: user.id
        });
      }

      return result;
    } catch (error: any) {
      setGenerationError(error.message);
      throw error;
    }
  };

  const handleGenerateLogoPrompt = async (inputs: LogoInputs) => {
    try {
      trackEvent('generate_logo', { style: inputs.style });
      
      const systemPrompt = `You are an expert at creating logo animation prompts. Generate detailed instructions for animating a logo.`;
      const userPrompt = `Create a logo animation for: ${inputs.brandName}. 
      Style: ${inputs.style}. Duration: ${inputs.duration}s. Description: ${inputs.description}`;

      const result = await generateContent(systemPrompt, userPrompt);
      
      if (user) {
        await saveToHistory({
          type: 'logo',
          title: inputs.brandName,
          prompt: result,
          inputs: inputs as any,
          userId: user.id
        });
      }

      return result;
    } catch (error: any) {
      setGenerationError(error.message);
      throw error;
    }
  };

  const handleGenerateYouTubeIntroPrompt = async (inputs: YouTubeIntroInputs) => {
    try {
      trackEvent('generate_youtube_intro');
      
      const systemPrompt = `You are an expert at creating YouTube intro video prompts.`;
      const userPrompt = `Create a YouTube intro for channel: ${inputs.channelName}. 
      Theme: ${inputs.theme}. Duration: ${inputs.duration}s. Style: ${inputs.style}`;

      const result = await generateContent(systemPrompt, userPrompt);
      
      if (user) {
        await saveToHistory({
          type: 'intro',
          title: inputs.channelName,
          prompt: result,
          inputs: inputs as any,
          userId: user.id
        });
      }

      return result;
    } catch (error: any) {
      setGenerationError(error.message);
      throw error;
    }
  };

  const handleGenerateExplainerVideoPrompt = async (inputs: ExplainerInputs) => {
    try {
      trackEvent('generate_explainer');
      
      const systemPrompt = `You are an expert at creating explainer video prompts.`;
      const userPrompt = `Create an explainer video for: ${inputs.topic}. 
      Target audience: ${inputs.targetAudience}. Duration: ${inputs.duration}s.`;

      const result = await generateContent(systemPrompt, userPrompt);
      
      if (user) {
        await saveToHistory({
          type: 'explainer',
          title: inputs.topic,
          prompt: result,
          inputs: inputs as any,
          userId: user.id
        });
      }

      return result;
    } catch (error: any) {
      setGenerationError(error.message);
      throw error;
    }
  };

  const handleGenerateKineticTypographyPrompt = async (inputs: KineticTypographyInputs) => {
    try {
      trackEvent('generate_kinetic');
      
      const systemPrompt = `You are an expert at creating kinetic typography animation prompts.`;
      const userPrompt = `Create kinetic typography for text: "${inputs.text}". 
      Style: ${inputs.style}. Duration: ${inputs.duration}s. Music style: ${inputs.musicStyle}`;

      const result = await generateContent(systemPrompt, userPrompt);
      
      if (user) {
        await saveToHistory({
          type: 'kinetic',
          title: inputs.text.substring(0, 50),
          prompt: result,
          inputs: inputs as any,
          userId: user.id
        });
      }

      return result;
    } catch (error: any) {
      setGenerationError(error.message);
      throw error;
    }
  };

  const handleGenerateImageForCard = async (description: string) => {
    try {
      return await generateImage(description);
    } catch (error: any) {
      setGenerationError(error.message);
      throw error;
    }
  };

  const handleGenerateSceneDescriptions = async (inputs: any) => {
    // Placeholder for scene generation
    return [];
  };

  const handleGenerateNextScene = async (inputs: any) => {
    // Placeholder for next scene generation
    return null;
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {currentPage === 'home' && (
        <div>
          {/* Your home page content with all generators */}
          <h1 className="text-4xl font-bold text-center py-8">CineGen AI</h1>
          <p className="text-center text-gray-400 mb-8">
            AI-powered video prompt generation
          </p>
          {/* Add your generator components here */}
        </div>
      )}

      {currentPage === 'animate' && (
        <AnimateImagePage
          onBack={() => setCurrentPage('home')}
          onPlayVideo={setPlayingVideo}
          onGenerateStoryboard={handleGenerateStoryboard}
          onGenerateLogoPrompt={handleGenerateLogoPrompt}
          onGenerateYouTubeIntroPrompt={handleGenerateYouTubeIntroPrompt}
          onGenerateExplainerVideoPrompt={handleGenerateExplainerVideoPrompt}
          onGenerateKineticTypographyPrompt={handleGenerateKineticTypographyPrompt}
          onGenerateImageForCard={handleGenerateImageForCard}
          onGenerateSceneDescriptions={handleGenerateSceneDescriptions}
          onGenerateNextScene={handleGenerateNextScene}
        />
      )}

      {generationError && (
        <ErrorModal
          message={generationError}
          onClose={() => setGenerationError(null)}
        />
      )}
    </div>
  );
}
