import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { LeftSidebar } from './LeftSidebar';
import { RightSidebar } from './RightSidebar';
import { Canvas } from './Canvas';
import { AiAssistant } from '../../components/AiAssistant';
import { CodeExportModal } from '../../components/CodeExportModal';
import { CodeImportModal } from '../../components/CodeImportModal';
import { ShortcutsModal } from '../../components/ShortcutsModal';
import { PublishModal } from '../../components/PublishModal'; // New Import
import { useEditorStore } from '../../store/editorStore';
import { LOGO_SRC } from '../../constants';

export const Editor: React.FC = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { 
    undo, redo, history, 
    setCanvasMode, canvasMode, 
    togglePreview, isPreviewMode,
    deleteElement, selectedElementId,
    project, activePageId,
    zoom, setZoom,
    loadProject, saveProject, isLoading, isSaving,
    user, updateProjectName
  } = useEditorStore();
  
  const [showExport, setShowExport] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showPublish, setShowPublish] = useState(false); // New State

  // Load project on mount
  useEffect(() => {
    if (projectId) {
       loadProject(projectId);
    }
  }, [projectId]);

  // Redirect if not logged in (optional protection)
  useEffect(() => {
    if (!user && !isLoading) {
      // Allow brief loading state, but strictly you might want to redirect
      // navigate('/login'); 
    }
  }, [user, isLoading, navigate]);

  // Auto-Save Effect
  useEffect(() => {
    const autoSaveInterval = setInterval(() => {
      if (useEditorStore.getState().project) {
         saveProject();
      }
    }, 60000); // Auto-save every 60 seconds

    return () => clearInterval(autoSaveInterval);
  }, []);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedElementId && selectedElementId !== 'root') {
          deleteElement(selectedElementId);
        }
      }

      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
      }
      
      if ((e.metaKey || e.ctrlKey) && e.key === 'y') {
        e.preventDefault();
        redo();
      }
      
      // Save Shortcut
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        saveProject();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedElementId, undo, redo, deleteElement, saveProject]);

  const activePage = project?.pages.find(p => p.id === activePageId);

  if (!project || (isLoading && !project)) return <div className="h-screen flex items-center justify-center text-gray-500">Loading Project...</div>;

  return (
    <div className="h-screen w-screen flex flex-col bg-white overflow-hidden text-gray-900">
      {/* Top Bar */}
      <header className="h-14 border-b flex items-center justify-between px-4 bg-white z-20 shrink-0 shadow-sm relative">
        <div className="flex items-center gap-4">
          <Link to="/dashboard" className="flex items-center gap-2 group mr-2">
             <img src={LOGO_SRC} alt="Logo" className="w-6 h-6 theme-logo opacity-80 group-hover:opacity-100 transition-opacity" />
          </Link>
          <div className="h-5 w-px bg-gray-200" />
          <Link to="/dashboard" className="text-gray-400 hover:text-gray-900" title="Back to Dashboard">
            <span className="material-icons text-xl">arrow_back</span>
          </Link>
          <div className="flex flex-col">
            <input 
              className="font-semibold text-sm bg-transparent border-none focus:ring-0 p-0 text-gray-900 placeholder-gray-400 focus:outline-none"
              value={project.name}
              onChange={(e) => updateProjectName(e.target.value)}
              onBlur={() => saveProject()}
              placeholder="Untitled Project"
            />
            <span className="text-[10px] text-gray-400">{isSaving ? 'Saving...' : 'Saved to Cloud'}</span>
          </div>
        </div>
        
        {/* Undo/Redo */}
        <div className="flex gap-2 mr-4 border-r pr-4">
             <button onClick={undo} disabled={history.past.length === 0} className="p-1 text-gray-500 hover:text-gray-900 disabled:opacity-30" title="Undo (Ctrl+Z)">
               <span className="material-icons text-lg">undo</span>
             </button>
             <button onClick={redo} disabled={history.future.length === 0} className="p-1 text-gray-500 hover:text-gray-900 disabled:opacity-30" title="Redo (Ctrl+Y)">
               <span className="material-icons text-lg">redo</span>
             </button>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1 mr-4">
            <button onClick={() => setZoom(zoom - 0.1)} className="p-1 hover:bg-white rounded text-gray-500">
                <span className="material-icons text-sm">remove</span>
            </button>
            <span className="text-xs w-10 text-center font-medium">{Math.round(zoom * 100)}%</span>
            <button onClick={() => setZoom(zoom + 0.1)} className="p-1 hover:bg-white rounded text-gray-500">
                <span className="material-icons text-sm">add</span>
            </button>
        </div>

        {/* Device Modes */}
        <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
          <button 
             onClick={() => setCanvasMode('desktop')} 
             className={`p-1 rounded transition ${canvasMode === 'desktop' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500 hover:bg-white/50'}`}
             title="Desktop View"
          >
             <span className="material-icons text-sm">laptop</span>
          </button>
          <button 
             onClick={() => setCanvasMode('tablet')} 
             className={`p-1 rounded transition ${canvasMode === 'tablet' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500 hover:bg-white/50'}`}
             title="Tablet View"
          >
             <span className="material-icons text-sm">tablet</span>
          </button>
          <button 
             onClick={() => setCanvasMode('mobile')} 
             className={`p-1 rounded transition ${canvasMode === 'mobile' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500 hover:bg-white/50'}`}
             title="Mobile View"
          >
             <span className="material-icons text-sm">phone_iphone</span>
          </button>
        </div>

        <div className="flex gap-2 items-center ml-4">
           <button 
             onClick={() => setShowShortcuts(true)}
             className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-500"
             title="Keyboard Shortcuts"
           >
             <span className="material-icons text-lg">keyboard</span>
           </button>
           <div className="w-px h-6 bg-gray-300 mx-2"></div>
           <button 
             onClick={togglePreview}
             className={`px-3 py-1.5 text-sm font-medium rounded flex items-center gap-1 transition-colors ${isPreviewMode ? 'bg-indigo-100 text-indigo-700' : 'text-gray-700 hover:bg-gray-100'}`}
           >
             <span className="material-icons text-sm">visibility</span>
             {isPreviewMode ? 'Edit' : 'Preview'}
           </button>
           
           <button 
             onClick={() => setShowImport(true)}
             className="px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded flex items-center gap-1"
             title="Import HTML Code"
           >
             <span className="material-icons text-sm text-gray-500">cloud_upload</span>
             Import
           </button>

           <button 
             onClick={() => setShowExport(true)}
             className="px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded flex items-center gap-1"
           >
             <span className="material-icons text-sm text-gray-500">code</span>
             Code
           </button>
           
           {/* PUBLISH BUTTON */}
           <button 
            onClick={() => { saveProject(); setShowPublish(true); }}
            className="px-4 py-1.5 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-md shadow-indigo-200 flex items-center gap-2 transition-all hover:scale-105"
           >
             <span className="material-icons text-sm">rocket_launch</span>
             Publish
           </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {!isPreviewMode && <LeftSidebar />}
        
        <div className="flex-1 bg-gray-200 overflow-hidden flex flex-col relative transition-colors duration-500">
           <Canvas />
        </div>

        {!isPreviewMode && <RightSidebar />}
      </div>
      
      <AiAssistant />

      {showExport && activePage && (
        <CodeExportModal 
          root={activePage.rootElement} 
          onClose={() => setShowExport(false)} 
        />
      )}

      {showImport && (
        <CodeImportModal 
          onClose={() => setShowImport(false)} 
        />
      )}
      
      {showShortcuts && (
        <ShortcutsModal onClose={() => setShowShortcuts(false)} />
      )}

      {showPublish && project && (
        <PublishModal 
          project={project} 
          onClose={() => setShowPublish(false)} 
        />
      )}
    </div>
  );
};