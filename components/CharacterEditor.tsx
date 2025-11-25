import React, { useState } from 'react';
import { CharacterProfile, CharacterImages } from '../types';
import { Edit2, Save, Upload, X, Wand2, Loader2, LayoutPanelLeft, User, UserPlus, Download } from 'lucide-react';
import { analyzeCharacterVisuals } from '../services/geminiService';

interface CharacterEditorProps {
  characters: CharacterProfile[];
  characterImages: CharacterImages;
  onUpdateCharacter: (index: number, updatedChar: CharacterProfile) => void;
  onUpdateImages: (charName: string, view: 'front' | 'side' | 'back', base64: string | undefined) => void;
  onLoadCharacters: (newChars: CharacterProfile[], newImages: CharacterImages) => void;
}

export const CharacterEditor: React.FC<CharacterEditorProps> = ({ 
  characters, 
  characterImages, 
  onUpdateCharacter,
  onUpdateImages,
  onLoadCharacters
}) => {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  // State to track which visual tab (front/side/back) is active per character
  const [activeTabs, setActiveTabs] = useState<{[key: number]: 'front' | 'side' | 'back'}>({});
  const [editValue, setEditValue] = useState("");
  const [analyzingState, setAnalyzingState] = useState<{[key: string]: boolean}>({});

  const getActiveTab = (index: number) => activeTabs[index] || 'front';

  const handleTabChange = (index: number, tab: 'front' | 'side' | 'back') => {
    // If we are editing, we must save first or discard? Let's discard/save implicitly for simplicity in this demo,
    // or just block tab change while editing. Let's block.
    if (editingIndex === index) {
        // If switching tabs while editing, we update the value for the *previous* tab in temp state
        // But simpler UX: Stop editing first.
        alert("Please save your changes before switching views.");
        return;
    }
    setActiveTabs(prev => ({ ...prev, [index]: tab }));
  };

  const handleStartEdit = (index: number, currentVal: string) => {
    setEditingIndex(index);
    setEditValue(currentVal);
  };

  const handleSave = (index: number) => {
    const tab = getActiveTab(index);
    const updated = { 
        ...characters[index], 
        visuals: {
            ...characters[index].visuals,
            [tab]: editValue
        }
    };
    onUpdateCharacter(index, updated);
    setEditingIndex(null);
  };

  const handleAnalyze = async (index: number, charName: string) => {
    const images = characterImages[charName];
    if (!images || (!images.front && !images.side && !images.back)) {
        alert("Please upload at least one image to analyze.");
        return;
    }

    setAnalyzingState(prev => ({ ...prev, [charName]: true }));
    try {
        const results = await analyzeCharacterVisuals(charName, images);
        const updated = { 
            ...characters[index], 
            visuals: {
                front: results.front || characters[index].visuals.front,
                side: results.side || characters[index].visuals.side,
                back: results.back || characters[index].visuals.back
            }
        };
        onUpdateCharacter(index, updated);
        
        // If we are currently editing, update the edit value to match the active tab's new result
        if (editingIndex === index) {
            const currentTab = getActiveTab(index);
            setEditValue(results[currentTab]);
        }
    } catch (error) {
        console.error(error);
        alert("Failed to analyze images.");
    } finally {
        setAnalyzingState(prev => ({ ...prev, [charName]: false }));
    }
  };

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>, 
    charName: string, 
    view: 'front' | 'side' | 'back'
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onUpdateImages(charName, view, reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerFileInput = (id: string) => {
    document.getElementById(id)?.click();
  };

  // --- Save/Load Characters Logic ---
  const handleExportCharacters = () => {
    const data = {
        timestamp: new Date().toISOString(),
        characters,
        characterImages
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lego-characters-${new Date().getTime()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportCharacters = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const data = JSON.parse(event.target?.result as string);
            if (data.characters && data.characterImages) {
                onLoadCharacters(data.characters, data.characterImages);
                alert("Characters imported successfully!");
            } else {
                alert("Invalid character file format.");
            }
        } catch (err) {
            alert("Failed to parse character file.");
        }
    };
    reader.readAsText(file);
  };

  return (
    <div>
      {/* Character Actions Toolbar */}
      <div className="flex items-center justify-end gap-2 mb-4">
        <input 
            type="file" 
            id="import-chars" 
            accept=".json" 
            className="hidden" 
            onChange={handleImportCharacters}
        />
        <button 
            onClick={() => triggerFileInput('import-chars')}
            className="text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 px-3 py-1.5 rounded-lg flex items-center gap-2 transition-colors"
        >
            <Upload size={14} /> Import Characters
        </button>
        <button 
            onClick={handleExportCharacters}
            className="text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 px-3 py-1.5 rounded-lg flex items-center gap-2 transition-colors"
        >
            <Download size={14} /> Export Characters
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {characters.map((char, idx) => {
            const images = characterImages[char.name] || {};
            const isEditing = editingIndex === idx;
            const isAnalyzing = analyzingState[char.name] || false;
            const hasImages = !!(images.front || images.side || images.back);
            const activeTab = getActiveTab(idx);

            return (
            <div key={char.name} className={`flex flex-col h-full rounded-2xl border-2 transition-all duration-200 bg-white ${char.color.replace('text-', 'border-').replace('bg-', 'hover:bg-opacity-50 ')} shadow-sm overflow-hidden`}>
                
                {/* Header */}
                <div className={`p-4 border-b ${char.color.replace('text-', 'border-')} bg-opacity-30 flex justify-between items-start`}>
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center text-lg font-bold text-slate-700">
                        {char.name[0]}
                    </div>
                    <div>
                    <h3 className="font-bold text-lg leading-none text-slate-800">{char.name}</h3>
                    <p className="text-xs uppercase font-bold opacity-60">{char.role}</p>
                    </div>
                </div>
                <button 
                    onClick={() => isEditing ? handleSave(idx) : handleStartEdit(idx, char.visuals[activeTab])}
                    className="p-2 rounded-full hover:bg-black/5 text-slate-600 transition-colors"
                    title={isEditing ? "Save Description" : "Edit Description"}
                >
                    {isEditing ? <Save size={18} /> : <Edit2 size={18} />}
                </button>
                </div>

                {/* Content */}
                <div className="p-4 flex-grow flex flex-col gap-4">
                
                {/* View Tabs */}
                <div className="flex p-1 bg-slate-100 rounded-lg">
                    {(['front', 'side', 'back'] as const).map(tab => (
                        <button
                            key={tab}
                            onClick={() => handleTabChange(idx, tab)}
                            className={`flex-1 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all ${
                                activeTab === tab 
                                ? 'bg-white text-slate-800 shadow-sm' 
                                : 'text-slate-400 hover:text-slate-600'
                            }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {/* Text Description */}
                <div className="flex-grow">
                    <div className="flex justify-between items-end mb-1">
                        <label className="text-xs font-bold text-slate-400 uppercase block">
                            {activeTab} Visual Prompt
                        </label>
                        <button 
                            onClick={() => handleAnalyze(idx, char.name)}
                            disabled={!hasImages || isAnalyzing}
                            className={`text-[10px] flex items-center gap-1 px-2 py-1 rounded-full font-bold transition-all ${
                                hasImages 
                                ? 'bg-indigo-100 text-indigo-600 hover:bg-indigo-200' 
                                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            }`}
                            title="Auto-generate prompts for all angles"
                        >
                            {isAnalyzing ? <Loader2 size={10} className="animate-spin" /> : <Wand2 size={10} />}
                            {isAnalyzing ? 'Scanning...' : 'Analyze All'}
                        </button>
                    </div>

                    {isEditing ? (
                    <textarea
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        className="w-full text-sm p-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-yellow-400 outline-none min-h-[100px] bg-slate-50"
                    />
                    ) : (
                    <div className="relative group h-32 overflow-y-auto">
                        <p className="text-xs text-slate-700 leading-snug hover:text-slate-900 transition-all cursor-default p-2 bg-slate-50 rounded border border-slate-100 h-full" title={char.visuals[activeTab]}>
                            {char.visuals[activeTab]}
                        </p>
                    </div>
                    )}
                </div>

                {/* Image Uploads */}
                <div>
                    <label className="text-xs font-bold text-slate-400 uppercase mb-2 block">Reference Images</label>
                    <div className="grid grid-cols-3 gap-2">
                        {(['front', 'side', 'back'] as const).map((view) => {
                            const imgData = images[view];
                            const inputId = `file-${char.name}-${view}`;
                            const isActive = activeTab === view;

                            return (
                                <div key={view} className={`relative group transition-opacity ${isActive ? 'opacity-100 ring-2 ring-yellow-400 rounded-lg' : 'opacity-60 hover:opacity-100'}`}>
                                    <input 
                                        id={inputId}
                                        type="file" 
                                        accept="image/*" 
                                        className="hidden"
                                        onChange={(e) => handleFileUpload(e, char.name, view)}
                                    />
                                    <div 
                                        onClick={() => triggerFileInput(inputId)}
                                        className={`aspect-[3/4] rounded-lg border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden relative ${imgData ? 'border-solid border-slate-200' : 'border-slate-300 hover:border-yellow-400 hover:bg-yellow-50'}`}
                                    >
                                        {imgData ? (
                                            <>
                                                <img src={imgData} alt={view} className="w-full h-full object-cover" />
                                                <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <Upload size={16} className="text-white" />
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                {view === 'front' ? <User size={16} className="text-slate-400 mb-1"/> : 
                                                view === 'side' ? <UserPlus size={16} className="text-slate-400 mb-1"/> : 
                                                <LayoutPanelLeft size={16} className="text-slate-400 mb-1"/>}
                                                <span className="text-[8px] font-bold text-slate-400 uppercase">{view}</span>
                                            </>
                                        )}
                                    </div>
                                    {imgData && (
                                        <button 
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onUpdateImages(char.name, view, undefined);
                                            }}
                                            className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 shadow-sm hover:scale-110 transition-transform z-10"
                                        >
                                            <X size={10} />
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                </div>
            </div>
            );
        })}
      </div>
    </div>
  );
};