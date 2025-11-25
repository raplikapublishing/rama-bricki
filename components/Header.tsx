import React from 'react';
import { APP_NAME } from '../constants';
import { Download, Upload } from 'lucide-react';

interface HeaderProps {
  onSave?: () => void;
  onLoad?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const Header: React.FC<HeaderProps> = ({ onSave, onLoad }) => {
  return (
    <header className="bg-white border-b border-yellow-200 sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-yellow-400 rounded flex items-center justify-center shadow-sm">
            <div className="w-4 h-4 bg-red-500 rounded-full"></div>
          </div>
          <h1 className="font-extrabold text-xl tracking-tight text-slate-900">
            {APP_NAME}
          </h1>
        </div>
        
        <div className="flex items-center gap-3">
            {onLoad && (
                <div className="relative">
                    <input 
                        type="file" 
                        accept=".json" 
                        onChange={onLoad} 
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                        title="Load Project"
                    />
                    <button className="flex items-center gap-1 text-xs font-bold bg-slate-100 text-slate-700 px-3 py-2 rounded-lg hover:bg-slate-200 transition-colors">
                        <Upload size={14} />
                        <span className="hidden sm:inline">Load</span>
                    </button>
                </div>
            )}
            {onSave && (
                <button 
                    onClick={onSave}
                    className="flex items-center gap-1 text-xs font-bold bg-yellow-400 text-yellow-900 px-3 py-2 rounded-lg hover:bg-yellow-500 transition-colors"
                >
                    <Download size={14} />
                    <span className="hidden sm:inline">Save Project</span>
                </button>
            )}
        </div>
      </div>
    </header>
  );
};