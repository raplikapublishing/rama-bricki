import { GoogleGenAI, Type, Schema, Modality } from "@google/genai";
import { SYSTEM_INSTRUCTION_SCRIPT } from "../constants";
import { GeneratedContent, ImageGenerationResult, VideoGenerationResult, CharacterProfile, CharacterImages, AspectRatio, Language, Scene } from "../types";

// --- Initialization ---

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found in environment.");
  }
  return new GoogleGenAI({ apiKey });
};

// --- Helper: PCM to WAV Converter ---
function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

function pcmToWav(pcmData: Uint8Array, sampleRate: number = 24000, numChannels: number = 1): Blob {
  const headerLength = 44;
  const dataLength = pcmData.length;
  const fileSize = headerLength + dataLength;
  const buffer = new ArrayBuffer(fileSize);
  const view = new DataView(buffer);

  // RIFF identifier
  writeString(view, 0, 'RIFF');
  // File size minus 8 bytes
  view.setUint32(4, 36 + dataLength, true);
  // RIFF type
  writeString(view, 8, 'WAVE');
  // Format chunk identifier
  writeString(view, 12, 'fmt ');
  // Format chunk length
  view.setUint32(16, 16, true);
  // Sample format (1 is PCM)
  view.setUint16(20, 1, true);
  // Channels
  view.setUint16(22, numChannels, true);
  // Sample rate
  view.setUint32(24, sampleRate, true);
  // Byte rate (SampleRate * BlockAlign)
  view.setUint32(28, sampleRate * numChannels * 2, true);
  // Block align (Channels * bytes per sample)
  view.setUint16(32, numChannels * 2, true);
  // Bits per sample
  view.setUint16(34, 16, true);
  // Data chunk identifier
  writeString(view, 36, 'data');
  // Data chunk length
  view.setUint32(40, dataLength, true);

  // Write PCM data
  new Uint8Array(buffer, headerLength).set(pcmData);

  return new Blob([buffer], { type: 'audio/wav' });
}


// --- Character Analysis (Reverse Engineering) ---

export const analyzeCharacterVisuals = async (name: string, images: {front?: string, side?: string, back?: string}): Promise<{front: string, side: string, back: string}> => {
  const ai = getClient();
  const parts: any[] = [];

  // STRICT TEMPLATE PROMPT
  parts.push({ 
    text: `You are a Technical LEGO Analyst. Your job is to generate a standardized prompt for an AI Image Generator based on the provided character images.

    CHARACTER NAME: ${name}

    RULES:
    1. Output a SINGLE, continuous paragraph for each view. No bullet points.
    2. You MUST follow this EXACT sentence structure:
       "A high-quality 3d render of lego minifigure [NAME], [HEAD DETAILS: hair, face, skin], wearing [TORSO DETAILS: color, pattern, arms, hands], with [LEGS DETAILS: color, length, hips]. [ACCESSORIES if any]. Style: cinematic lighting, octane render, 8k, toy photography."
    3. Be extremely specific about colors (e.g., "dark azure blue" instead of "blue").
    4. If a specific piece is recognized, describe it (e.g., "red hoodie piece", "short child legs").

    Return a JSON object with this schema:
    {
      "front": "string",
      "side": "string",
      "back": "string"
    }
    ` 
  });

  if (images.front) {
    parts.push({ text: "Reference Image (Front):" });
    parts.push({ inlineData: { mimeType: 'image/jpeg', data: images.front.split(',')[1] } });
  }
  if (images.side) {
    parts.push({ text: "Reference Image (Side):" });
    parts.push({ inlineData: { mimeType: 'image/jpeg', data: images.side.split(',')[1] } });
  }
  if (images.back) {
    parts.push({ text: "Reference Image (Back):" });
    parts.push({ inlineData: { mimeType: 'image/jpeg', data: images.back.split(',')[1] } });
  }

  if (parts.length === 1) {
    throw new Error("No images provided to analyze.");
  }

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash', 
    contents: { parts },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          front: { type: Type.STRING },
          side: { type: Type.STRING },
          back: { type: Type.STRING }
        },
        required: ["front", "side", "back"]
      }
    }
  });

  if (!response.text) return { front: "", side: "", back: "" };
  return JSON.parse(response.text);
};

// --- Script/Storyboard Generation ---

export const generateScript = async (
    topic: string, 
    topicDetail: string,
    duration: number,
    characters: CharacterProfile[], 
    characterImages: CharacterImages,
    language: Language
): Promise<GeneratedContent> => {
  const ai = getClient();
  
  const targetSceneCount = Math.ceil(duration / 6);

  const responseSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      duration: { type: Type.INTEGER },
      scenes: {
        type: Type.ARRAY,
        items: {
            type: Type.OBJECT,
            properties: {
                sceneNumber: { type: Type.INTEGER },
                scriptContent: { type: Type.STRING },
                visualDescription: { type: Type.STRING },
                imagePrompt: { type: Type.STRING },
                videoPrompt: { type: Type.STRING },
            },
            required: ["sceneNumber", "scriptContent", "visualDescription", "imagePrompt", "videoPrompt"]
        }
      }
    },
    required: ["title", "duration", "scenes"],
  };

  const parts: any[] = [];

  let promptText = `
    ${SYSTEM_INSTRUCTION_SCRIPT}
    
    *** PRODUCTION SPECS ***
    - TOPIC: ${topic}
    - SPECIFIC INSTRUCTIONS: ${topicDetail}
    - TOTAL DURATION: ${duration} seconds.
    - SCENE COUNT: Generate EXACTLY ${targetSceneCount} scenes.
    - LANGUAGE: ${language === 'ID' ? 'BAHASA INDONESIA' : 'ENGLISH'}.

    *** IMPORTANT: HOW TO WRITE THE DIALOGUE ***
    1. **Pick ONE sub-topic**. Do not cover the whole topic.
    2. **Conversation Flow**: 
       - Scene 1: Introduction/Hook.
       - Scene 2: Question or Problem.
       - Scene 3: The Answer to Scene 2 (Must be direct!).
       - ... (Continue Logic) ...
       - Final Scene: Conclusion/Goodbye.
    3. **No Non-Sequiturs**: Do not change the subject randomly.

    *** DETAILED OUTPUT INSTRUCTIONS PER FIELD ***

    1. **scriptContent**: 
       - Dialogue only. Start with "CharacterName:". Keep it short.

    2. **visualDescription** (HUMAN READABLE):
       - Concise summary. E.g., "Bricki laughs", "A running Cheetah", "The blue sky".

    3. **imagePrompt** AND **videoPrompt** (AI GENERATION):
       - **STEP 1: DECIDE SCENE TYPE**:
         - **TYPE A (HOST SHOT)**: Conversation. 
           - **CRITICAL**: You MUST COPY-PASTE the exact "Technical Prompt" provided below for the character. Do not summarize it. 
           - Environment: "Infinite Clean White Studio Background" + "Soft Studio Lighting".
         - **TYPE B (INSERT SHOT)**: Explaining a concept. 
            - **CRITICAL**: DO NOT INCLUDE CHARACTERS.
            - **SUBJECT**: Describe the object vividy (e.g., "A Lego Cheetah running").
            - **ENVIRONMENT**: Match the subject.
       
       - **LIGHTING**: ALWAYS prepend "Soft global illumination, neutral studio lighting, perfect exposure".

    *** TECHNICAL CHARACTER DESCRIPTIONS (USE THESE EXACTLY) ***
  `;

  characters.forEach(char => {
    promptText += `\n    - Character: ${char.name} \n      Technical Prompt: "${char.visuals.front}"`;
  });

  parts.push({ text: promptText });

  Object.entries(characterImages).forEach(([name, views]) => {
    if (views.front) {
        parts.push({ text: `[VISUAL REFERENCE - DO NOT HALLUCINATE] ${name} (Front View):` });
        parts.push({ inlineData: { mimeType: 'image/jpeg', data: views.front.split(',')[1] } });
    }
  });

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts },
    config: {
      responseMimeType: "application/json",
      responseSchema: responseSchema,
      temperature: 0.7, 
    },
  });

  if (!response.text) {
    throw new Error("No text returned from Gemini.");
  }

  return JSON.parse(response.text) as GeneratedContent;
};

// --- Regenerate Prompts Only ---

export const regenerateScenePrompts = async (
    currentScenes: Scene[],
    characters: CharacterProfile[]
): Promise<Scene[]> => {
    const ai = getClient();

    const responseSchema: Schema = {
        type: Type.ARRAY,
        items: {
            type: Type.OBJECT,
            properties: {
                sceneNumber: { type: Type.INTEGER },
                imagePrompt: { type: Type.STRING },
                videoPrompt: { type: Type.STRING }
            },
            required: ["sceneNumber", "imagePrompt", "videoPrompt"]
        }
    };

    let promptText = `
    ${SYSTEM_INSTRUCTION_SCRIPT}

    *** TASK: REGENERATE VISUAL PROMPTS ***
    You are provided with an existing list of scenes. 
    Your goal is to REWRITE the 'imagePrompt' and 'videoPrompt' for each scene.
    
    *** VISUAL DIRECTIVE ***
    1. **DECIDE SCENE TYPE**:
       - **Narrative (Type A)**: Use the Characters + **Infinite Clean White Studio Background**.
         **IMPORTANT**: You MUST COPY the EXACT Technical Prompt for the character below.
       - **Illustrative / B-Roll (Type B)**: Explaining a concept? **DO NOT include the characters**.
    
    2. **LIGHTING**: Use "Soft global illumination, neutral studio lighting, perfect exposure".

    3. **UPDATE CHARACTER**: Use these NEW TECHNICAL PROMPTS EXACTLY:
    `;

    characters.forEach(char => {
        promptText += `\n    - Character: ${char.name} \n      Technical Prompt: "${char.visuals.front}"`;
    });

    promptText += `\n\n *** EXISTING SCENES TO UPDATE *** \n`;
    
    const sceneContext = currentScenes.map(s => ({
        sceneNumber: s.sceneNumber,
        visualDescription: s.visualDescription,
        scriptContent: s.scriptContent
    }));
    
    promptText += JSON.stringify(sceneContext, null, 2);

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [{ text: promptText }] },
        config: {
            responseMimeType: "application/json",
            responseSchema: responseSchema,
            temperature: 0.7,
        },
    });

    if (!response.text) throw new Error("Failed to regenerate prompts.");

    const newPrompts = JSON.parse(response.text) as {sceneNumber: number, imagePrompt: string, videoPrompt: string}[];

    return currentScenes.map(originalScene => {
        const update = newPrompts.find(p => p.sceneNumber === originalScene.sceneNumber);
        if (update) {
            return {
                ...originalScene,
                imagePrompt: update.imagePrompt,
                videoPrompt: update.videoPrompt
            };
        }
        return originalScene;
    });
};

// --- Voice Over Generation (TTS) ---

export const generateSpeech = async (text: string, characters: CharacterProfile[]): Promise<string> => {
    const ai = getClient();
    
    const getVoice = (name: string) => {
        const cleanName = name.trim().toLowerCase();
        const char = characters.find(c => c.name.toLowerCase() === cleanName);
        return char ? char.voiceName : characters[0].voiceName;
    };

    const names = characters.map(c => c.name);
    const namePattern = names.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    const regex = new RegExp(`(${namePattern}):\\s*(.*?)(?=\\s*(${namePattern}):|$)`, 'gis');

    interface DialogueSegment {
        speaker: string;
        content: string;
    }

    const segments: DialogueSegment[] = [];
    let match;
    let hasMatches = false;

    while ((match = regex.exec(text)) !== null) {
        hasMatches = true;
        segments.push({
            speaker: match[1],
            content: match[2].trim()
        });
    }

    if (!hasMatches) {
        const simpleSplit = text.split(/:\s(.+)/);
        if (simpleSplit.length >= 2) {
             segments.push({
                speaker: simpleSplit[0].trim(),
                content: simpleSplit[1].trim()
            });
        } else {
             segments.push({
                speaker: characters[0].name,
                content: text
            });
        }
    }

    const audioPromises = segments.map(async (seg) => {
        if (!seg.content) return null;
        const voiceName = getVoice(seg.speaker);
        try {
            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash-preview-tts",
                contents: [{ parts: [{ text: seg.content }] }],
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: {
                        voiceConfig: {
                            prebuiltVoiceConfig: { voiceName: voiceName },
                        },
                    },
                },
            });

            const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
            if (!base64Audio) return null;

            const binaryString = atob(base64Audio);
            const len = binaryString.length;
            const bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) {
                bytes[i] = binaryString.charCodeAt(i);
            }
            return bytes;
        } catch (e) {
            console.error(`Error generating speech for ${seg.speaker}:`, e);
            return null;
        }
    });

    const results = await Promise.all(audioPromises);
    const pcmChunks = results.filter((r): r is Uint8Array => r !== null);

    if (pcmChunks.length === 0) {
        throw new Error("No audio generated. Please check script format.");
    }

    const totalLength = pcmChunks.reduce((acc, chunk) => acc + chunk.length, 0);
    const combinedPCM = new Uint8Array(totalLength);
    let offset = 0;
    for (const chunk of pcmChunks) {
        combinedPCM.set(chunk, offset);
        offset += chunk.length;
    }

    const wavBlob = pcmToWav(combinedPCM, 24000, 1); 
    return URL.createObjectURL(wavBlob);
};


// --- Image Generation ---

export const generateImage = async (
    prompt: string, 
    aspectRatio: AspectRatio, 
    referenceImageBase64?: string
): Promise<ImageGenerationResult> => {
  const ai = getClient();

  const enhancedPrompt = `${prompt} . professional soft studio lighting, soft global illumination, neutral white balance, perfectly exposed, soft shadows, macro photography, tilt-shift, depth of field, high quality, 8k, masterpiece, detailed plastic texture, full frame, no black bars`;

  // STRATEGY 1: IF REFERENCE IMAGE EXISTS, USE MULTIMODAL GENERATION (Gemini 2.5 Flash Image)
  // This ensures the model "sees" the colors and shapes of the character.
  if (referenceImageBase64) {
      try {
        const imagePart = {
            inlineData: {
                mimeType: 'image/jpeg',
                data: referenceImageBase64.split(',')[1]
            }
        };

        const multimodalPrompt = `
        REFERENCE IMAGE: This is the exact character design. Look at the colors of the clothes, the face print, and the hair style.
        TASK: Generate a NEW image of this character based on the following scene description.
        SCENE: ${enhancedPrompt}
        
        IMPORTANT:
        - Maintain the EXACT colors and visual style of the reference character.
        - Place them in the environment described in the scene.
        - Use the requested aspect ratio.
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image', // Supports image input for generation
            contents: {
                parts: [imagePart, { text: multimodalPrompt }],
            },
            config: {
                responseModalities: [Modality.IMAGE],
                imageConfig: {
                    aspectRatio: aspectRatio 
                }
            },
        });

        const part = response.candidates?.[0]?.content?.parts?.[0];
        if (!part || !part.inlineData || !part.inlineData.data) {
            throw new Error("Failed to generate consistent character image.");
        }

        return {
            imageData: part.inlineData.data,
            mimeType: 'image/jpeg',
        };

      } catch (e) {
          console.warn("Multimodal generation failed, falling back to Imagen text-only.", e);
          // Fall through to Imagen logic below
      }
  }

  // STRATEGY 2: IMAGEN 3 (High Quality Text-to-Image)
  // Used for B-Roll/Insert shots or if no reference image provided.
  try {
    const response = await ai.models.generateImages({
        model: 'imagen-3.0-generate-001',
        prompt: enhancedPrompt,
        config: {
            numberOfImages: 1,
            outputMimeType: 'image/jpeg',
            aspectRatio: aspectRatio, 
        },
    });

    const imageBytes = response.generatedImages?.[0]?.image?.imageBytes;
    if (!imageBytes) throw new Error("Imagen generated no data.");

    return {
        imageData: imageBytes,
        mimeType: 'image/jpeg',
    };

  } catch (e: any) {
      console.warn("Imagen 3.0 generation failed. Falling back to Gemini 2.5 Flash Image.", e);
      
      const flashPrompt = `${enhancedPrompt}, ${aspectRatio === '9:16' ? 'vertical, full body' : 'wide, cinematic'}`;
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
            parts: [{ text: flashPrompt }],
        },
        config: {
            responseModalities: [Modality.IMAGE],
            imageConfig: {
                aspectRatio: aspectRatio
            }
        },
      });

      const part = response.candidates?.[0]?.content?.parts?.[0];
      if (!part || !part.inlineData || !part.inlineData.data) {
        throw new Error("Failed to generate image (Fallback also failed).");
      }

      return {
        imageData: part.inlineData.data,
        mimeType: 'image/jpeg',
      };
  }
};

// --- Video Generation (Veo) ---

export const generateVideo = async (
  prompt: string, 
  aspectRatio: AspectRatio,
  imageBase64?: string
): Promise<VideoGenerationResult> => {
  
  if (window.aistudio && window.aistudio.hasSelectedApiKey) {
    const hasKey = await window.aistudio.hasSelectedApiKey();
    if (!hasKey) {
      throw new Error("PLEASE_SELECT_KEY");
    }
  }

  const ai = getClient();
  let operation;

  const videoConfig = {
    numberOfVideos: 1,
    resolution: '720p', 
    aspectRatio: aspectRatio,
  };

  const motionPrompt = `${prompt} . professional soft studio lighting, soft global illumination, perfectly exposed, neutral colors, macro video, cinematic movement, 24fps, smooth motion, high quality, full frame, no letterbox`;

  const triggerGeneration = async (modelName: string) => {
      if (imageBase64) {
        return await ai.models.generateVideos({
            model: modelName,
            prompt: motionPrompt,
            image: {
                imageBytes: imageBase64,
                mimeType: 'image/jpeg', 
            },
            config: videoConfig,
        });
      } else {
        return await ai.models.generateVideos({
            model: modelName,
            prompt: motionPrompt,
            config: videoConfig,
        });
      }
  };

  try {
    operation = await triggerGeneration('veo-3.1-fast-generate-preview');
  } catch (e: any) {
    const errMsg = e.toString().toLowerCase();
    if (errMsg.includes('429') || errMsg.includes('resource_exhausted') || errMsg.includes('quota')) {
        console.warn("Fast video model quota exceeded. Retrying with standard Veo model...");
        try {
            operation = await triggerGeneration('veo-3.1-generate-preview');
        } catch (fallbackError: any) {
            if (fallbackError.toString().toLowerCase().includes('quota')) {
                throw new Error("VIDEO_QUOTA_EXCEEDED");
            }
            throw fallbackError;
        }
    } else {
        throw e;
    }
  }

  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 5000)); 
    operation = await ai.operations.getVideosOperation({ operation: operation });
  }

  const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!videoUri) {
    throw new Error("Video generation failed or no URI returned.");
  }

  const finalUri = `${videoUri}&key=${process.env.API_KEY}`;
  return { videoUri: finalUri };
};