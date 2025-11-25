import React, { useState } from 'react';
import { Header } from './components/Header';
import { CharacterEditor } from './components/CharacterEditor';
import { TOPICS, DURATIONS, ASPECT_RATIOS, LANGUAGES, CHARACTERS as INITIAL_CHARACTERS } from './constants';
import { generateScript, generateImage, generateVideo, generateSpeech, regenerateScenePrompts } from './services/geminiService';
import { GeneratedContent, AppStep, CharacterProfile, CharacterImages, AspectRatio, Language, Scene } from './types';
import { Loader2, Image as ImageIcon, Video, Wand2, AlertCircle, Key, Clock, Film, Download, Monitor, Smartphone, Save, Edit2, Mic, Music, RefreshCcw, Copy, Check, Archive, FileText, Upload, RefreshCw, Zap } from 'lucide-react';
import JSZip from 'jszip';

const App: React.FC = () => {
  // Configuration State
  const [activeStep, setActiveStep] = useState<AppStep>(AppStep.SCRIPT);
  const [topic, setTopic] = useState(TOPICS[0]);
  const [topicDetail, setTopicDetail] = useState(""); // New state for additional detail
  const [duration, setDuration] = useState<number>(60);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
  const [language, setLanguage] = useState<Language>('ID');
  
  // UI State
  const [isLoading, setIsLoading] = useState(false);
  const [loadingSceneId, setLoadingSceneId] = useState<{type: 'image'|'video'|'audio', index: number} | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedSceneIdx, setCopiedSceneIdx] = useState<number | null>(null);
  const [copiedGrokIdx, setCopiedGrokIdx] = useState<number | null>(null);
  const [isRegeneratingPrompts, setIsRegeneratingPrompts] = useState(false);

  // Character State
  const [characters, setCharacters] = useState<CharacterProfile[]>(INITIAL_CHARACTERS);
  const [characterImages, setCharacterImages] = useState<CharacterImages>({});

  // Data State
  const [scriptData, setScriptData] = useState<GeneratedContent | null>(null);
  
  // Store generated assets by scene index
  const [sceneAssets, setSceneAssets] = useState<{ [key: number]: { image?: string, video?: string, audio?: string } }>({});
  const [requiresVeoKey, setRequiresVeoKey] = useState(false);

  // Handlers
  const handleUpdateCharacter = (index: number, updatedChar: CharacterProfile) => {
    const newChars = [...characters];
    newChars[index] = updatedChar;
    setCharacters(newChars);
  };

  const handleUpdateImages = (charName: string, view: 'front' | 'side' | 'back', base64: string | undefined) => {
    setCharacterImages(prev => ({
        ...prev,
        [charName]: {
            ...prev[charName],
            [view]: base64
        }
    }));
  };

  const handleLoadCharacters = (newChars: CharacterProfile[], newImages: CharacterImages) => {
      setCharacters(newChars);
      setCharacterImages(newImages);
  };

  // --- Save & Load Project ---
  const handleSaveProject = () => {
    const projectData = {
        _readme: "LegoTube Project File. Contains configuration, characters, scripts, and generated media assets.",
        timestamp: new Date().toISOString(),
        config: { 
            topic, 
            topicDetail, 
            duration, 
            aspectRatio, 
            language 
        },
        characters, // Text profiles
        characterImages, // Input reference images
        scriptData, // The text script and prompts
        sceneAssets // Now included: generated images/videos/audio
    };
    
    const blob = new Blob([JSON.stringify(projectData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `legotube-project-${new Date().getTime()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleLoadProject = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const data = JSON.parse(event.target?.result as string);
            if (data.config) {
                setTopic(data.config.topic);
                if (data.config.topicDetail) setTopicDetail(data.config.topicDetail);
                setDuration(data.config.duration);
                setAspectRatio(data.config.aspectRatio);
                if (data.config.language) setLanguage(data.config.language);
            }
            if (data.characters) setCharacters(data.characters);
            if (data.characterImages) setCharacterImages(data.characterImages);
            if (data.scriptData) setScriptData(data.scriptData);
            
            // Load assets if present
            if (data.sceneAssets) {
                setSceneAssets(data.sceneAssets);
            } else {
                setSceneAssets({});
            }
            
            if (data.scriptData) setActiveStep(AppStep.STORYBOARD);
        } catch (err) {
            setError("Failed to load project file. Invalid JSON.");
        }
    };
    reader.readAsText(file);
  };

  const handleDownloadImage = (base64Data: string, sceneNum: number) => {
    const link = document.createElement('a');
    link.href = base64Data;
    link.download = `scene_${sceneNum}_image.png`; 
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- Download All Images as ZIP ---
  const handleDownloadAllImagesZip = async () => {
    if (!scriptData) return;
    
    const zip = new JSZip();
    let imageCount = 0;

    Object.entries(sceneAssets).forEach(([idxStr, assets]) => {
        const typedAssets = assets as { image?: string };
        
        if (typedAssets.image) {
            const idx = parseInt(idxStr);
            const base64Data = typedAssets.image.split(',')[1];
            const sceneNum = scriptData.scenes[idx]?.sceneNumber || (idx + 1);
            zip.file(`scene_${sceneNum}.png`, base64Data, { base64: true });
            imageCount++;
        }
    });

    if (imageCount === 0) {
        alert("No images generated yet to download.");
        return;
    }

    try {
        const content = await zip.generateAsync({ type: "blob" });
        const url = URL.createObjectURL(content);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${scriptData.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_images.zip`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    } catch (e) {
        console.error("Failed to zip images", e);
        setError("Failed to create zip file.");
    }
  };

  // --- Download All Scenes as Text ---
  const handleDownloadAllText = () => {
    if (!scriptData) return;

    let textContent = `Title: ${scriptData.title}\n`;
    textContent += `Topic: ${topic}\n`;
    textContent += `Generated by LegoTube Studio\n`;
    textContent += `==================================================\n\n`;

    scriptData.scenes.forEach(scene => {
        textContent += `Scene ${scene.sceneNumber}:\n`;
        textContent += `Script / Dialogue: ${scene.scriptContent}\n`;
        textContent += `Visual Description: ${scene.visualDescription}\n`;
        textContent += `Image Prompt: ${scene.imagePrompt}\n`;
        textContent += `Video Prompt: ${scene.videoPrompt}\n`;
        if (scene.grokPrompt) {
            textContent += `Grok/External Prompt: ${scene.grokPrompt}\n`;
        }
        textContent += `\n--------------------------------------------------\n\n`;
    });

    const blob = new Blob([textContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${scriptData.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_scripts.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // --- Import Text to Update Scenes ---
  const handleImportText = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !scriptData) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        const text = event.target?.result as string;
        if (!text) return;

        const newScenes = [...scriptData.scenes];
        const sceneChunks = text.split(/Scene \d+:/).slice(1);

        let updatedCount = 0;

        sceneChunks.forEach((chunk, index) => {
            if (index >= newScenes.length) return;

            const scriptMatch = chunk.match(/Script \/ Dialogue:\s*([\s\S]*?)(?=Visual Description:)/i);
            const visualMatch = chunk.match(/Visual Description:\s*([\s\S]*?)(?=Image Prompt:)/i);
            const imageMatch = chunk.match(/Image Prompt:\s*([\s\S]*?)(?=Video Prompt:)/i);
            const videoMatch = chunk.match(/Video Prompt:\s*([\s\S]*?)(?=(Grok\/External Prompt:|-{10,}|$|Scene \d+:))/i);
            const grokMatch = chunk.match(/Grok\/External Prompt:\s*([\s\S]*?)(?=(-{10,}|$|Scene \d+:))/i);

            if (scriptMatch) newScenes[index].scriptContent = scriptMatch[1].trim();
            if (visualMatch) newScenes[index].visualDescription = visualMatch[1].trim();
            if (imageMatch) newScenes[index].imagePrompt = imageMatch[1].trim();
            if (videoMatch) newScenes[index].videoPrompt = videoMatch[1].trim();
            if (grokMatch) newScenes[index].grokPrompt = grokMatch[1].trim();
            
            updatedCount++;
        });

        setScriptData({ ...scriptData, scenes: newScenes });
        alert(`Successfully updated ${updatedCount} scenes from text file.`);
    };
    reader.readAsText(file);
    e.target.value = ''; 
  };

  const handleGenerateScript = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await generateScript(topic, topicDetail, duration, characters, characterImages, language);
      setScriptData(data);
      setSceneAssets({}); 
      setActiveStep(AppStep.STORYBOARD);
    } catch (err: any) {
      setError(err.message || "Failed to generate script");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegeneratePrompts = async () => {
    if (!scriptData) return;
    
    setIsRegeneratingPrompts(true);
    setError(null);
    try {
        const updatedScenes = await regenerateScenePrompts(scriptData.scenes, characters);
        setScriptData({
            ...scriptData,
            scenes: updatedScenes
        });
    } catch (err: any) {
        setError(err.message || "Failed to regenerate prompts.");
    } finally {
        setIsRegeneratingPrompts(false);
    }
  };

  const handleUpdateScenePrompt = (index: number, type: 'imagePrompt' | 'videoPrompt' | 'scriptContent' | 'grokPrompt', value: string) => {
    if (!scriptData) return;
    const newScenes = [...scriptData.scenes];
    newScenes[index] = {
        ...newScenes[index],
        [type]: value
    };
    setScriptData({ ...scriptData, scenes: newScenes });
  };

  const handleCopySceneData = (scene: Scene, index: number) => {
    const voiceInstructions = `
Use ultra-clean, studio-quality character voices with no raspiness, no static, and no grainy texture. 
Voices must sound smooth, bright, and perfectly clear with natural articulation and consistent volume.

Character Voices:
• Bricki: bright young-boy tone, soft and cheerful, zero harshness.
• Brixo: warm, calm adult tone, smooth and polished, no rough edges.
• Brika: lively, friendly girl tone with crystal clarity and soft transitions.

Audio Rules:
• No hiss, no crackling, no robotic noise, no metallic resonance.
• No whispery edges or dry throat-like textures.
• Natural breathing, clean pauses, kid-friendly expressiveness.
• Output must be pure, high-detail, studio-grade audio.`;

    // Added Grok Prompt to the copy data
    const textToCopy = `External Video Prompt (Grok): ${scene.grokPrompt}\n\nVideo Prompt (Veo) : ${scene.videoPrompt}\n\nVisual Description : ${scene.visualDescription}\n\nscript/dialogue : ${scene.scriptContent}\n\n${voiceInstructions}`;
    
    navigator.clipboard.writeText(textToCopy).then(() => {
        setCopiedSceneIdx(index);
        setTimeout(() => setCopiedSceneIdx(null), 2000); 
    }).catch(err => {
        console.error('Failed to copy text: ', err);
    });
  };

  const handleCopyGrokPrompt = (text: string, index: number) => {
    navigator.clipboard.writeText(text).then(() => {
        setCopiedGrokIdx(index);
        setTimeout(() => setCopiedGrokIdx(null), 2000); 
    });
  };

  // Helper to find relevant character reference image for a scene
  const getReferenceImageForScene = (scene: Scene): string | undefined => {
      // Look for character names in the visual description
      const description = (scene.visualDescription + " " + scene.scriptContent).toLowerCase();
      
      // We prioritize the characters in order.
      for (const char of characters) {
          if (description.includes(char.name.toLowerCase())) {
              const images = characterImages[char.name];
              // Use Front view as the canonical reference for appearance
              if (images && images.front) {
                  return images.front;
              }
          }
      }
      return undefined;
  };

  const handleGenerateSceneImage = async (index: number, prompt: string) => {
    if (!scriptData) return;
    setLoadingSceneId({ type: 'image', index });
    setError(null);
    
    // Find if there is a character in this scene to use as visual anchor
    const referenceImage = getReferenceImageForScene(scriptData.scenes[index]);
    
    try {
      // Pass reference image if found (enables Multimodal generation)
      const res = await generateImage(prompt, aspectRatio, referenceImage);
      const base64Img = `data:${res.mimeType};base64,${res.imageData}`;
      
      setSceneAssets(prev => ({
        ...prev,
        [index]: { ...prev[index], image: base64Img }
      }));
    } catch (err: any) {
      setError(err.message || "Failed to generate image");
    } finally {
      setLoadingSceneId(null);
    }
  };

  const handleGenerateSceneVideo = async (index: number, prompt: string) => {
    const sceneImage = sceneAssets[index]?.image;
    if (!sceneImage) return;

    setLoadingSceneId({ type: 'video', index });
    setError(null);
    setRequiresVeoKey(false);
    
    try {
      const imagePayload = sceneImage.split(',')[1];
      const res = await generateVideo(prompt, aspectRatio, imagePayload);
      
      const videoResponse = await fetch(res.videoUri);
      if (!videoResponse.ok) throw new Error("Failed to download generated video file.");
      
      const videoBlob = await videoResponse.blob();
      const localVideoUrl = URL.createObjectURL(videoBlob);
      
      setSceneAssets(prev => ({
        ...prev,
        [index]: { ...prev[index], video: localVideoUrl }
      }));
    } catch (err: any) {
        console.error("Video generation error:", err);
        if (err.message === "PLEASE_SELECT_KEY") {
            setRequiresVeoKey(true);
            setError("Veo requires an API key selection.");
        } else if (err.message === "VIDEO_QUOTA_EXCEEDED") {
            setError("Daily quota for video generation has been reached (Error 429). Please try again later.");
        } else {
            let msg = err.message || "Failed to generate video";
            if (msg.includes('{')) {
                try {
                    const jsonPart = msg.substring(msg.indexOf('{'));
                    const parsed = JSON.parse(jsonPart);
                    if (parsed.error && parsed.error.message) {
                        msg = parsed.error.message;
                    }
                } catch(e) {}
            }
            setError(msg);
        }
    } finally {
      setLoadingSceneId(null);
    }
  };

  const handleGenerateSceneAudio = async (index: number, text: string) => {
    setLoadingSceneId({ type: 'audio', index });
    setError(null);
    try {
        const audioUrl = await generateSpeech(text, characters);
        setSceneAssets(prev => ({
            ...prev,
            [index]: { ...prev[index], audio: audioUrl }
        }));
    } catch (err: any) {
        console.error(err);
        setError(err.message || "Failed to generate audio");
    } finally {
        setLoadingSceneId(null);
    }
  };

  const handleSelectKey = async () => {
    try {
        if (window.aistudio?.openSelectKey) {
            await window.aistudio.openSelectKey();
            setRequiresVeoKey(false);
        }
    } catch (e) {
        console.error(e);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header onSave={scriptData ? handleSaveProject : undefined} onLoad={handleLoadProject} />

      <main className="flex-grow container max-w-6xl mx-auto px-4 py-8">
        
        {/* Character Editor Section */}
        <div className="mb-10">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-extrabold text-slate-800">Character Studio</h2>
                <span className="text-xs text-slate-500 font-medium px-3 py-1 bg-slate-100 rounded-full">
                    Step 1: Setup Characters
                </span>
            </div>
            <CharacterEditor 
                characters={characters}
                characterImages={characterImages}
                onUpdateCharacter={handleUpdateCharacter}
                onUpdateImages={handleUpdateImages}
                onLoadCharacters={handleLoadCharacters}
            />
        </div>

        <hr className="border-slate-200 mb-10" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* LEFT PANEL: Configuration */}
          <div className="lg:col-span-4 space-y-6">
            <div className="sticky top-24 space-y-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                    <h3 className="text-lg font-bold text-slate-800 mb-4">Video Configuration</h3>
                    
                    {/* Topic Selector */}
                    <div className="mb-4">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Topic</label>
                        <select 
                            value={topic} 
                            onChange={(e) => setTopic(e.target.value)}
                            className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-yellow-400 transition-all font-medium text-sm mb-2"
                        >
                            {TOPICS.map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                        
                        {/* Topic Detail Text Area */}
                        <textarea 
                            value={topicDetail}
                            onChange={(e) => setTopicDetail(e.target.value)}
                            placeholder="Optional: Add specific instructions (e.g. 'Focus on recycling plastic bottles', 'Make Bricki slip on a banana peel')..."
                            className="w-full p-3 rounded-xl border border-slate-200 bg-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-yellow-400 transition-all resize-none min-h-[80px]"
                        />
                    </div>

                    {/* Language Selector */}
                    <div className="mb-4">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Script Language</label>
                        <div className="flex p-1 bg-slate-100 rounded-lg">
                            {LANGUAGES.map(lang => (
                                <button
                                    key={lang.value}
                                    onClick={() => setLanguage(lang.value as Language)}
                                    className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${
                                        language === lang.value 
                                        ? 'bg-white text-slate-900 shadow-sm' 
                                        : 'text-slate-500 hover:text-slate-700'
                                    }`}
                                >
                                    {lang.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Aspect Ratio Selector */}
                    <div className="mb-4">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Format</label>
                        <div className="grid grid-cols-2 gap-2">
                             {ASPECT_RATIOS.map((ratio) => (
                                <button
                                    key={ratio.value}
                                    onClick={() => setAspectRatio(ratio.value as AspectRatio)}
                                    className={`flex flex-col items-center justify-center gap-1 py-3 rounded-xl border transition-all ${
                                        aspectRatio === ratio.value
                                        ? 'bg-yellow-400 border-yellow-500 text-yellow-900 ring-2 ring-yellow-200'
                                        : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                                    }`}
                                >
                                    {ratio.value === '9:16' ? <Smartphone size={18} /> : <Monitor size={18} />}
                                    <span className="text-xs font-bold">{ratio.label}</span>
                                </button>
                             ))}
                        </div>
                    </div>

                    {/* Duration Selector */}
                    <div className="mb-6">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Duration</label>
                        <div className="grid grid-cols-4 gap-1.5">
                            {DURATIONS.map(d => (
                                <button
                                    key={d}
                                    onClick={() => setDuration(d)}
                                    className={`py-2 px-1 rounded-lg text-xs font-bold border transition-all ${
                                        duration === d 
                                        ? 'bg-slate-800 border-slate-900 text-white' 
                                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                    }`}
                                >
                                    {d}s
                                </button>
                            ))}
                        </div>
                        <p className="text-xs text-slate-400 mt-2">
                            Approx. {Math.ceil(duration / 6)} scenes will be generated.
                        </p>
                    </div>

                    {/* Generate Button */}
                    <button
                        onClick={handleGenerateScript}
                        disabled={isLoading}
                        className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold shadow-lg hover:bg-slate-800 active:scale-95 transition-all flex items-center justify-center gap-2"
                    >
                        {isLoading && !scriptData ? <Loader2 className="animate-spin" /> : <Wand2 size={20} />}
                        Generate Script
                    </button>
                </div>

                {requiresVeoKey && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex flex-col items-center gap-2">
                        <p className="text-sm text-red-600 text-center font-medium">Veo requires an API Key selection.</p>
                        <button 
                            onClick={handleSelectKey}
                            className="px-4 py-2 bg-red-600 text-white text-sm font-bold rounded-lg flex items-center gap-2 hover:bg-red-700"
                        >
                            <Key size={16} /> Select API Key
                        </button>
                        <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="text-xs text-red-500 underline">Billing Info</a>
                    </div>
                )}

                {error && (
                    <div className="p-4 bg-red-50 text-red-600 rounded-xl border border-red-100 text-sm flex items-start gap-2">
                        <AlertCircle className="shrink-0 mt-0.5" size={16} />
                        <span className="break-words">{error}</span>
                    </div>
                )}
            </div>
          </div>

          {/* RIGHT PANEL: Storyboard Output */}
          <div className="lg:col-span-8 space-y-6">
            
            {!scriptData && !isLoading && (
              <div className="bg-white border-2 border-dashed border-slate-200 rounded-3xl h-96 flex flex-col items-center justify-center text-slate-400 p-8 text-center">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                    <Film size={32} className="opacity-50"/>
                </div>
                <h3 className="text-lg font-bold text-slate-500">Ready to Create</h3>
                <p className="max-w-xs mx-auto mt-2">Select your topic, format, and duration, then hit Generate to create your storyboard.</p>
              </div>
            )}

            {scriptData && (
                <div className="space-y-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-2xl font-bold text-slate-900">{scriptData.title}</h2>
                            <p className="text-slate-500 text-sm">{scriptData.duration} seconds • {scriptData.scenes.length} Scenes • {aspectRatio}</p>
                        </div>
                        <div className="flex items-center gap-2">
                            {/* REGENERATE PROMPTS BUTTON */}
                            <button 
                                onClick={handleRegeneratePrompts}
                                disabled={isRegeneratingPrompts}
                                className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-bold hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm"
                                title="Regenerate all image/video prompts using the latest Character Studio settings."
                            >
                                {isRegeneratingPrompts ? <Loader2 size={16} className="animate-spin text-purple-600"/> : <RefreshCw size={16} className="text-purple-600" />}
                                Regen Prompts
                            </button>

                            {/* IMPORT BUTTON */}
                            <div className="relative">
                                <input 
                                    type="file" 
                                    accept=".txt" 
                                    onChange={handleImportText}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                    title="Import text file to update prompts"
                                />
                                <button 
                                    className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-bold hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm"
                                >
                                    <Upload size={16} className="text-emerald-600" />
                                    Import Text
                                </button>
                            </div>

                            <button 
                                onClick={handleDownloadAllText}
                                className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-bold hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm"
                            >
                                <FileText size={16} className="text-blue-600" />
                                Save All Text
                            </button>
                            <button 
                                onClick={handleDownloadAllImagesZip}
                                className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-bold hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm"
                            >
                                <Archive size={16} className="text-purple-600" />
                                Download All Images (ZIP)
                            </button>
                        </div>
                    </div>

                    <div className="space-y-8">
                        {scriptData.scenes.map((scene, idx) => {
                            const assets = sceneAssets[idx] || {};
                            const isSceneLoading = loadingSceneId?.index === idx;
                            
                            return (
                                <div key={idx} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                                    {/* Scene Header */}
                                    <div className="bg-slate-50 px-6 py-3 border-b border-slate-100 flex justify-between items-center">
                                        <div className="flex items-center">
                                            <span className="font-bold text-slate-700">Scene {scene.sceneNumber}</span>
                                            <button
                                                onClick={() => handleCopySceneData(scene, idx)}
                                                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors ml-2"
                                                title="Copy Scene Prompts"
                                            >
                                                {copiedSceneIdx === idx ? <Check size={16} className="text-green-500"/> : <Copy size={16} />}
                                            </button>
                                        </div>
                                        <div className="flex gap-2">
                                            {assets.video && <span className="text-[10px] uppercase font-bold bg-orange-100 text-orange-700 px-2 py-1 rounded">Video</span>}
                                            {assets.image && !assets.video && <span className="text-[10px] uppercase font-bold bg-purple-100 text-purple-700 px-2 py-1 rounded">Image</span>}
                                            {assets.audio && <span className="text-[10px] uppercase font-bold bg-blue-100 text-blue-700 px-2 py-1 rounded">Audio</span>}
                                        </div>
                                    </div>

                                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {/* Script Column */}
                                        <div className="space-y-4">
                                            <div>
                                                <label className="text-xs font-bold text-slate-400 uppercase block mb-1 flex justify-between">
                                                    <span>Script / Dialogue</span>
                                                    <Edit2 size={12} className="text-slate-400"/>
                                                </label>
                                                <textarea
                                                    value={scene.scriptContent}
                                                    onChange={(e) => handleUpdateScenePrompt(idx, 'scriptContent', e.target.value)}
                                                    className="w-full text-slate-800 font-medium font-serif text-lg leading-relaxed bg-transparent border border-transparent hover:border-slate-200 rounded p-1 focus:ring-2 focus:ring-yellow-400 focus:outline-none resize-none overflow-hidden h-auto"
                                                    rows={Math.max(2, Math.ceil(scene.scriptContent.length / 40))}
                                                />
                                            </div>
                                            
                                            {/* Audio Generation Controls */}
                                            <div className="p-3 bg-blue-50 rounded-xl border border-blue-100 flex items-center justify-between gap-3">
                                                {assets.audio ? (
                                                    <div className="w-full">
                                                        <audio controls src={assets.audio} className="w-full h-8" />
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-blue-600 font-medium">Generate voice over?</span>
                                                )}
                                                
                                                <button
                                                    onClick={() => handleGenerateSceneAudio(idx, scene.scriptContent)}
                                                    disabled={isSceneLoading}
                                                    className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                                                        assets.audio 
                                                        ? 'bg-blue-100 text-blue-600 hover:bg-blue-200 border border-blue-200' 
                                                        : 'bg-blue-500 text-white hover:bg-blue-600 shadow-md'
                                                    }`}
                                                    title={assets.audio ? "Regenerate Audio" : "Generate Audio"}
                                                >
                                                    {loadingSceneId?.type === 'audio' && isSceneLoading ? (
                                                        <Loader2 size={14} className="animate-spin" />
                                                    ) : assets.audio ? (
                                                        <RefreshCcw size={14} />
                                                    ) : (
                                                        <Mic size={14} />
                                                    )}
                                                </button>
                                            </div>

                                            <div>
                                                <label className="text-xs font-bold text-slate-400 uppercase block mb-1">Visual Description (Human Reader)</label>
                                                <p className="text-slate-600 text-sm">
                                                    {scene.visualDescription}
                                                </p>
                                            </div>
                                            <div className="pt-4 border-t border-slate-100">
                                                 <div className="mb-4">
                                                    <label className="text-xs font-bold text-slate-500 mb-1 flex justify-between">
                                                        <span>Image Prompt (AI - Detailed)</span>
                                                        <Edit2 size={12} className="text-slate-400"/>
                                                    </label>
                                                    <textarea
                                                        value={scene.imagePrompt}
                                                        onChange={(e) => handleUpdateScenePrompt(idx, 'imagePrompt', e.target.value)}
                                                        className="w-full text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-purple-400 focus:outline-none min-h-[80px]"
                                                    />
                                                 </div>
                                                 <div className="mb-4">
                                                    <label className="text-xs font-bold text-slate-500 mb-1 flex justify-between">
                                                        <span>Video Prompt (AI - Motion)</span>
                                                        <Edit2 size={12} className="text-slate-400"/>
                                                    </label>
                                                    <textarea
                                                        value={scene.videoPrompt}
                                                        onChange={(e) => handleUpdateScenePrompt(idx, 'videoPrompt', e.target.value)}
                                                        className="w-full text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-orange-400 focus:outline-none min-h-[60px]"
                                                    />
                                                 </div>
                                                 <div>
                                                    <label className="text-xs font-bold text-slate-500 mb-1 flex justify-between items-center">
                                                        <span className="flex items-center gap-1">
                                                            <Zap size={10} className="text-slate-400" />
                                                            Grok / External Video Prompt
                                                        </span>
                                                        <button 
                                                            onClick={() => handleCopyGrokPrompt(scene.grokPrompt, idx)}
                                                            className="text-[10px] flex items-center gap-1 text-slate-400 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded transition-colors"
                                                        >
                                                           {copiedGrokIdx === idx ? <Check size={10} className="text-green-500" /> : <Copy size={10} />}
                                                           Copy
                                                        </button>
                                                    </label>
                                                    <textarea
                                                        value={scene.grokPrompt}
                                                        onChange={(e) => handleUpdateScenePrompt(idx, 'grokPrompt', e.target.value)}
                                                        className="w-full text-xs text-slate-600 bg-slate-100 border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-slate-400 focus:outline-none min-h-[60px]"
                                                        placeholder="Detailed natural language prompt for external generators..."
                                                    />
                                                 </div>
                                            </div>
                                        </div>

                                        {/* Media Column */}
                                        <div className="flex flex-col gap-3">
                                            {/* Media Display Area - Dynamic Aspect Ratio */}
                                            <div className={`w-full relative bg-slate-100 rounded-xl border border-slate-200 overflow-hidden group flex items-center justify-center ${aspectRatio === '16:9' ? 'aspect-video' : 'aspect-[9/16]'}`}>
                                                {assets.video ? (
                                                    <video src={assets.video} controls className="w-full h-full object-cover" />
                                                ) : assets.image ? (
                                                    <img src={assets.image} alt={`Scene ${idx}`} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="text-center p-6">
                                                        <ImageIcon className="mx-auto text-slate-300 mb-2" size={32} />
                                                        <p className="text-xs text-slate-400">No visual generated yet</p>
                                                    </div>
                                                )}

                                                {/* Loading Overlay */}
                                                {isSceneLoading && (
                                                    <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center z-10">
                                                        <Loader2 className="animate-spin text-slate-800 mb-2" />
                                                        <span className="text-xs font-bold text-slate-600">
                                                            {loadingSceneId?.type === 'image' ? 'Generating Image...' : loadingSceneId?.type === 'video' ? 'Generating Video...' : 'Generating Audio...'}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Actions */}
                                            <div className="grid grid-cols-2 gap-2">
                                                {assets.image ? (
                                                     <button
                                                        onClick={() => handleDownloadImage(assets.image!, scene.sceneNumber)}
                                                        className="py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
                                                        title="Download Full Resolution PNG"
                                                     >
                                                        <Download size={14} />
                                                        PNG
                                                     </button>
                                                ) : (
                                                    <button
                                                        onClick={() => handleGenerateSceneImage(idx, scene.imagePrompt)}
                                                        disabled={isSceneLoading || !!assets.video} 
                                                        className="py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 bg-purple-600 text-white hover:bg-purple-700 transition-colors"
                                                    >
                                                        <Wand2 size={14} />
                                                        Generate Img
                                                    </button>
                                                )}
                                                
                                                <button
                                                    onClick={() => handleGenerateSceneVideo(idx, scene.videoPrompt)}
                                                    disabled={!assets.image || isSceneLoading}
                                                    className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                                                        assets.video 
                                                        ? 'bg-green-100 text-green-700' 
                                                        : assets.image 
                                                            ? 'bg-orange-500 text-white hover:bg-orange-600'
                                                            : 'bg-slate-100 text-slate-300 cursor-not-allowed'
                                                    }`}
                                                >
                                                    {assets.video ? <Video size={14} /> : <Video size={14} />}
                                                    {assets.video ? 'Done' : 'Video'}
                                                </button>
                                            </div>
                                            
                                            {/* Additional Download Links for Convenience */}
                                            <div className="flex justify-between px-1">
                                                {assets.image && (
                                                    <button 
                                                        onClick={() => handleGenerateSceneImage(idx, scene.imagePrompt)}
                                                        className="text-[10px] text-slate-400 hover:text-purple-600 underline cursor-pointer"
                                                    >
                                                        Regenerate Image
                                                    </button>
                                                )}
                                                {assets.video && (
                                                    <a href={assets.video} download={`scene_${scene.sceneNumber}_video.mp4`} className="text-[10px] text-slate-400 hover:text-orange-600 underline cursor-pointer">
                                                        Download Video
                                                    </a>
                                                )}
                                                {assets.audio && (
                                                    <a href={assets.audio} download={`scene_${scene.sceneNumber}_audio.wav`} className="text-[10px] text-slate-400 hover:text-blue-600 underline cursor-pointer">
                                                        Download Audio
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

          </div>
        </div>
      </main>
    </div>
  );
};

export default App;