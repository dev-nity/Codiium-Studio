import React, { useState } from 'react';
import { Project } from '../types';

interface PublishModalProps {
  project: Project;
  onClose: () => void;
}

export const PublishModal: React.FC<PublishModalProps> = ({ project, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  // Construct the live URL based on current environment
  // We use window.location.href.split('#')[0] to ensure we keep any subdirectories in the path
  // before appending the hash. This prevents 404s on environments where the app is not at domain root.
  const liveUrl = `${window.location.href.split('#')[0]}#/site/${project.id}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(liveUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    setIsDownloading(true);
    // Simulate download delay
    setTimeout(() => {
        alert("To download the source code files, please use the 'Code' button in the editor toolbar for the full export options.");
        setIsDownloading(false);
    }, 500);
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-4 animate-fade-in" onClick={onClose}>
      <div 
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-scale-in" 
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6 text-center">
            <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="material-icons text-3xl">rocket_launch</span>
            </div>
            
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Your site is live!</h2>
            <p className="text-gray-500 dark:text-gray-400 mb-8 text-sm">
                Your project <strong className="text-gray-800 dark:text-gray-200">{project.name}</strong> has been published successfully.
            </p>

            <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-6 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-400 uppercase font-bold mb-1 text-left">Public URL</p>
                    <a href={liveUrl} target="_blank" rel="noopener noreferrer" className="block text-indigo-600 dark:text-indigo-400 font-medium truncate text-left hover:underline">
                        {liveUrl}
                    </a>
                </div>
                <button 
                    onClick={handleCopy}
                    className="p-2 hover:bg-white dark:hover:bg-gray-800 rounded-lg text-gray-500 dark:text-gray-400 transition-colors border border-transparent hover:border-gray-200 dark:hover:border-gray-600"
                    title="Copy Link"
                >
                    <span className="material-icons text-sm">{copied ? 'check' : 'content_copy'}</span>
                </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <a 
                    href={liveUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-bold transition-all shadow-lg shadow-indigo-500/20"
                >
                    Visit Site
                    <span className="material-icons text-sm">open_in_new</span>
                </a>
                <button 
                    onClick={handleDownload}
                    className="flex items-center justify-center gap-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-white py-3 rounded-xl font-bold hover:bg-gray-50 dark:hover:bg-gray-600 transition-all"
                >
                    {isDownloading ? 'Preparing...' : 'Download HTML'}
                    <span className="material-icons text-sm">download</span>
                </button>
            </div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-900/50 p-4 text-center border-t dark:border-gray-700">
            <p className="text-xs text-gray-400">
                Want a custom domain? <a href="#" className="text-indigo-500 hover:underline">Upgrade to Pro</a>
            </p>
        </div>
      </div>
    </div>
  );
};