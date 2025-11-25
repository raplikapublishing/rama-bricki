export enum AppStep {
    SCRIPT = 'SCRIPT',
    STORYBOARD = 'STORYBOARD'
  }
  
  export type AspectRatio = '9:16' | '16:9';
  export type Language = 'ID' | 'EN';

  export interface CharacterProfile {
    name: string;
    role: string;
    // We now store detailed prompts for specific angles
    visuals: {
      front: string;
      side: string;
      back: string;
    };
    color: string;
    voiceName: string; // Puck, Charon, Kore, Fenrir, Zephyr
  }

  export interface CharacterImages {
    [characterName: string]: {
        front?: string; // Base64
        side?: string; // Base64
        back?: string; // Base64
    }
  }

  export interface Scene {
    sceneNumber: number;
    scriptContent: string; // Dialogue or Narration for this specific scene
    visualDescription: string; // Brief description for the user
    imagePrompt: string; // For Imagen
    videoPrompt: string; // For Veo
    grokPrompt: string; // For External Video Generators (Grok, Sora, Kling) - Natural Language
  }
  
  export interface GeneratedContent {
    title: string;
    duration: number;
    scenes: Scene[];
  }
  
  export interface ImageGenerationResult {
    imageData: string; // Base64 data URI
    mimeType: string;
  }
  
  export interface VideoGenerationResult {
    videoUri: string;
  }
  
  // Extend Window interface for AI Studio specific methods
  declare global {
    interface AIStudio {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    }
    interface Window {
      aistudio?: AIStudio;
    }
  }