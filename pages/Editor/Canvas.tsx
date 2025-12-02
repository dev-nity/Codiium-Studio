import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { BuilderElement } from '../../types';

interface ElementWrapperProps {
  element: BuilderElement;
  onContextMenu: (e: React.MouseEvent, id: string) => void;
}

// ----------------------------------------------------------------------------
// 1. Element Renderer
// ----------------------------------------------------------------------------
const ElementWrapper: React.FC<ElementWrapperProps> = ({ element, onContextMenu }) => {
  const { 
    selectedElementId, 
    multiSelectedIds,
    hoveredElementId, 
    selectElement, 
    hoverElement, 
    addElement,
    isPreviewMode,
    selectParent,
    duplicateElement,
    deleteElement,
    moveElement,
    activeTool
  } = useEditorStore();

  const isSelected = selectedElementId === element.id || multiSelectedIds.includes(element.id);
  const isHovered = hoveredElementId === element.id;
  const isLocked = element.locked;
  const isHidden = element.hidden;

  if (isHidden && isPreviewMode) return null;

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isPreviewMode && activeTool === 'select' && !isLocked) hoverElement(element.id);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isPreviewMode || isLocked) return;

    const type = e.dataTransfer.getData('componentType');
    if (type) {
      addElement(element.id, type);
    }
    hoverElement(null); 
  };

  const handleClick = (e: React.MouseEvent) => {
    if (isPreviewMode || activeTool === 'frame') return; 
    e.preventDefault(); 
    e.stopPropagation();
    
    if (!isLocked) {
        selectElement(element.id, e.shiftKey);
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    if (isPreviewMode) return;
    e.preventDefault();
    e.stopPropagation();
    selectElement(element.id); 
    onContextMenu(e, element.id);
  };

  const interactiveStyle: React.CSSProperties = {
    ...element.props.style,
    position: element.props.style?.position || 'relative', 
    outline: !isPreviewMode && isHovered && !isSelected && activeTool === 'select' && !isLocked ? '1px dashed #4f46e5' : 'none',
    cursor: isPreviewMode ? (element.props.href ? 'pointer' : 'default') : (activeTool === 'frame' ? 'crosshair' : (isLocked ? 'not-allowed' : 'default')),
    maxWidth: '100%',
    boxSizing: 'border-box',
    opacity: isHidden ? 0.4 : (element.props.style?.opacity ?? 1),
    pointerEvents: (isLocked && !isPreviewMode) ? 'none' : 'auto'
  };

  const commonProps = {
    id: element.id,
    style: interactiveStyle,
    className: element.props.className || '',
    onClick: handleClick,
    onContextMenu: handleContextMenu,
    onDragOver: handleDragOver,
    onDrop: handleDrop,
    onMouseOver: (e: React.MouseEvent) => { if(!isPreviewMode && activeTool === 'select' && !isLocked) { e.stopPropagation(); hoverElement(element.id); } },
    onMouseOut: (e: React.MouseEvent) => { if(!isPreviewMode && activeTool === 'select') { e.stopPropagation(); hoverElement(null); } }
  };
  
  const showToolbar = isSelected && !isPreviewMode && element.type !== 'body' && activeTool === 'select' && multiSelectedIds.length === 1 && !isLocked;

  const FloatingToolbar = () => (
    <div 
      className="absolute -top-10 right-0 bg-indigo-600 text-white rounded shadow-lg flex items-center p-1 gap-1 z-[100] animate-fade-in pointer-events-auto scale-100 origin-bottom-right"
      onClick={(e) => e.stopPropagation()}
    >
      <button onClick={() => selectParent(element.id)} className="p-1 hover:bg-indigo-500 rounded text-xs" title="Select Parent">
        <span className="material-icons text-[16px]">arrow_upward</span>
      </button>
      <div className="w-px h-3 bg-indigo-400"></div>
      <button onClick={() => moveElement(element.id, 'up')} className="p-1 hover:bg-indigo-500 rounded text-xs" title="Move Up">
        <span className="material-icons text-[16px]">expand_less</span>
      </button>
      <button onClick={() => moveElement(element.id, 'down')} className="p-1 hover:bg-indigo-500 rounded text-xs" title="Move Down">
        <span className="material-icons text-[16px]">expand_more</span>
      </button>
      <div className="w-px h-3 bg-indigo-400"></div>
      <button onClick={() => duplicateElement(element.id)} className="p-1 hover:bg-indigo-500 rounded text-xs" title="Duplicate">
        <span className="material-icons text-[16px]">content_copy</span>
      </button>
      <button onClick={() => deleteElement(element.id)} className="p-1 hover:bg-red-500 rounded text-xs" title="Delete">
        <span className="material-icons text-[16px]">delete</span>
      </button>
      <span className="text-[10px] font-mono px-1 uppercase text-indigo-200 ml-1">{element.type}</span>
    </div>
  );

  const renderContent = () => {
    if (element.type === 'image') return <img src={element.props.src} alt="" {...commonProps} />;
    if (element.type === 'text') return <p {...commonProps}>{element.props.text}</p>;
    if (element.type === 'heading') return <h2 {...commonProps}>{element.props.text}</h2>;
    if (element.type === 'button') return <button {...commonProps}>{element.props.text}</button>;
    if (element.type === 'icon') return <span {...commonProps} className={`material-icons ${element.props.className || ''}`}>{element.props.text}</span>;
    if (element.type === 'input') return <input {...commonProps} placeholder={element.props.placeholder || "Input..."} readOnly={!isPreviewMode} />;
    if (element.type === 'textarea') return <textarea {...commonProps} placeholder="Text area..." readOnly={!isPreviewMode} />;
    
    if (element.type === 'divider') return <hr {...commonProps} style={{ ...interactiveStyle, borderTopWidth: element.props.style?.height || '1px', height: '0' }} />;
    if (element.type === 'spacer') return <div {...commonProps} />; 
    
    if (element.type === 'map') {
        const address = element.props.src || '1600 Amphitheatre Parkway, Mountain View, CA';
        const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(address)}&t=&z=13&ie=UTF8&iwloc=&output=embed`;
        return (
            <div {...commonProps} style={{...interactiveStyle, backgroundColor: '#f0f0f0', overflow: 'hidden'}}>
                <iframe 
                    width="100%" 
                    height="100%" 
                    src={embedUrl} 
                    frameBorder="0" 
                    scrolling="no" 
                    style={{ pointerEvents: isPreviewMode ? 'auto' : 'none', height: '100%', width: '100%' }}
                ></iframe>
            </div>
        );
    }

    if (element.type === 'progress') {
        const val = Math.min(100, Math.max(0, element.props.value || 0));
        return (
            <div {...commonProps} style={{...interactiveStyle, overflow: 'hidden', backgroundColor: '#e5e7eb'}}>
                <div style={{ width: `${val}%`, height: '100%', backgroundColor: element.props.style?.color || '#4f46e5', transition: 'width 0.3s ease' }}></div>
            </div>
        );
    }

    if (element.type === 'video') {
       let src = element.props.src || "https://www.youtube.com/embed/dQw4w9WgXcQ";
       if(src.includes('watch?v=')) src = src.replace('watch?v=', 'embed/');
       return (
         <div {...commonProps} style={{...interactiveStyle, minHeight: '200px', backgroundColor: '#000'}}>
            <iframe width="100%" height="100%" src={src} title="Video" frameBorder="0" className="pointer-events-none" style={{pointerEvents: isPreviewMode ? 'auto' : 'none', height: '100%'}}></iframe>
         </div>
       );
    }

    return (
      <div {...commonProps}>
        {element.children.map(child => <ElementWrapper key={child.id} element={child} onContextMenu={onContextMenu} />)}
        {element.children.length === 0 && element.type !== 'body' && !isPreviewMode && activeTool === 'select' && !isLocked && (
          <div className="p-4 text-center text-xs text-gray-300 border-2 border-dashed border-gray-100 rounded pointer-events-none">
            {element.type === 'frame' ? 'Empty Frame' : 'Drop elements here'}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="relative group" style={{ display: element.type === 'body' || element.props.style?.display === 'flex' ? 'contents' : 'block' }}>
      {showToolbar && <FloatingToolbar />}
      {isLocked && !isPreviewMode && (
          <div className="absolute top-0 right-0 p-1 pointer-events-none z-50">
              <span className="material-icons text-[12px] text-gray-400">lock</span>
          </div>
      )}
      {renderContent()}
    </div>
  );
};

// ----------------------------------------------------------------------------
// 2. Selection Overlay & Drag Logic
// ----------------------------------------------------------------------------
const SelectionOverlay = () => {
  const { multiSelectedIds, updateElementProps, activeTool, zoom, canvasOffset } = useEditorStore();
  const [rect, setRect] = useState<{top: number, left: number, width: number, height: number, right: number, bottom: number} | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [resizeHandle, setResizeHandle] = useState<string | null>(null);
  
  const dragStartRef = useRef<{x: number, y: number, initialPositions: {[id: string]: {left: number, top: number}}, initialSize?: {w: number, h: number} } | null>(null);
  const rafRef = useRef<number | null>(null);
  
  // Logic updated to use bounding box logic directly since we are scaling externally
  const updateRect = useCallback(() => {
    if (multiSelectedIds.length === 0 || activeTool !== 'select') {
      setRect(null);
      return;
    }

    const container = document.getElementById('canvas-content-layer');
    if (!container) return;
    
    const containerRect = container.getBoundingClientRect();

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    let found = false;

    multiSelectedIds.forEach(id => {
       const el = document.getElementById(id);
       if (el) {
         found = true;
         const r = el.getBoundingClientRect();
         // Coordinates relative to the transformed container
         const relLeft = (r.left - containerRect.left) / zoom;
         const relTop = (r.top - containerRect.top) / zoom;
         const relWidth = r.width / zoom;
         const relHeight = r.height / zoom;

         if (relLeft < minX) minX = relLeft;
         if (relTop < minY) minY = relTop;
         if (relLeft + relWidth > maxX) maxX = relLeft + relWidth;
         if (relTop + relHeight > maxY) maxY = relTop + relHeight;
       }
    });

    if (!found || minX === Infinity) {
      setRect(null);
      return;
    }

    setRect({ top: minY, left: minX, width: maxX - minX, height: maxY - minY, right: maxX, bottom: maxY });

  }, [multiSelectedIds, activeTool, zoom]);

  useEffect(() => {
    const loop = () => {
      if (!isDragging && !isResizing) updateRect();
      rafRef.current = requestAnimationFrame(loop);
    };
    loop();
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [updateRect, isDragging, isResizing]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!rect || activeTool !== 'select') return;
    e.stopPropagation();
    e.preventDefault();

    const initialPositions: {[id: string]: {left: number, top: number}} = {};
    
    multiSelectedIds.forEach(id => {
       const el = document.getElementById(id);
       if (el) {
         const style = window.getComputedStyle(el);
         if (style.position === 'static') {
            updateElementProps(id, { style: { position: 'relative', left: '0px', top: '0px' }});
            initialPositions[id] = { left: 0, top: 0 };
         } else {
            initialPositions[id] = { left: parseInt(style.left) || 0, top: parseInt(style.top) || 0 };
         }
       }
    });

    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      initialPositions
    };

    setIsDragging(true);
  };

  const handleResizeStart = (e: React.MouseEvent, handle: string) => {
    if (!rect) return;
    e.stopPropagation();
    e.preventDefault();

    if (multiSelectedIds.length > 1) return; 

    const id = multiSelectedIds[0];
    const el = document.getElementById(id);
    if (!el) return;
    const style = window.getComputedStyle(el);
    const w = parseInt(style.width) || el.offsetWidth;
    const h = parseInt(style.height) || el.offsetHeight;
    
    const initialPos = { left: parseInt(style.left) || 0, top: parseInt(style.top) || 0 };

    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      initialPositions: { [id]: initialPos },
      initialSize: { w, h }
    };

    setIsResizing(true);
    setResizeHandle(handle);
  }

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!dragStartRef.current) return;
      const { x, y, initialPositions, initialSize } = dragStartRef.current;
      
      const deltaX = (e.clientX - x) / zoom;
      const deltaY = (e.clientY - y) / zoom;

      if (isDragging) {
         multiSelectedIds.forEach(id => {
           const startPos = initialPositions[id];
           if (startPos) {
              updateElementProps(id, {
                style: {
                  left: `${startPos.left + deltaX}px`,
                  top: `${startPos.top + deltaY}px`
                }
              });
           }
         });
      }

      if (isResizing && initialSize && multiSelectedIds.length === 1 && resizeHandle) {
         const id = multiSelectedIds[0];
         let newW = initialSize.w;
         let newH = initialSize.h;

         if (resizeHandle.includes('e')) newW += deltaX;
         if (resizeHandle.includes('s')) newH += deltaY;

         newW = Math.max(10, newW);
         newH = Math.max(10, newH);

         updateElementProps(id, {
           style: {
             width: `${newW}px`,
             height: `${newH}px`
           }
         });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
      setResizeHandle(null);
      dragStartRef.current = null;
    };

    if (isDragging || isResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, isResizing, resizeHandle, multiSelectedIds, zoom, updateElementProps]);

  if (!rect || activeTool !== 'select') return null;

  const handleStyle = "absolute w-2 h-2 bg-white border border-indigo-500 z-50 pointer-events-auto";
  const showResize = multiSelectedIds.length === 1; 

  return (
    <>
      <div 
        className="absolute border-2 border-indigo-500 pointer-events-auto cursor-move z-40 transition-none"
        style={{
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
          display: 'block'
        }}
        onMouseDown={handleMouseDown}
      >
        <div className="absolute -top-6 left-0 bg-indigo-500 text-white text-[10px] px-1 rounded-t whitespace-nowrap">
           {multiSelectedIds.length > 1 ? `${multiSelectedIds.length} items` : 'Selected'}
        </div>

        {showResize && (
          <>
            <div onMouseDown={(e) => handleResizeStart(e, 'nw')} className={`${handleStyle} -top-1 -left-1 cursor-nw-resize scale-[1/zoom]`} />
            <div onMouseDown={(e) => handleResizeStart(e, 'ne')} className={`${handleStyle} -top-1 -right-1 cursor-ne-resize scale-[1/zoom]`} />
            <div onMouseDown={(e) => handleResizeStart(e, 'sw')} className={`${handleStyle} -bottom-1 -left-1 cursor-sw-resize scale-[1/zoom]`} />
            <div onMouseDown={(e) => handleResizeStart(e, 'se')} className={`${handleStyle} -bottom-1 -right-1 cursor-se-resize scale-[1/zoom]`} />
            <div onMouseDown={(e) => handleResizeStart(e, 'e')} className={`${handleStyle} top-1/2 -right-1 -translate-y-1/2 cursor-e-resize scale-[1/zoom]`} />
            <div onMouseDown={(e) => handleResizeStart(e, 's')} className={`${handleStyle} bottom-[-4px] left-1/2 -translate-x-1/2 cursor-s-resize scale-[1/zoom]`} />
          </>
        )}
      </div>
    </>
  );
};

// ----------------------------------------------------------------------------
// 3. Frame Drawing Layer
// ----------------------------------------------------------------------------
const FrameDrawingLayer = () => {
  const { activeTool, addCustomElement, activePageId, project, setActiveTool, zoom } = useEditorStore();
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPoint, setStartPoint] = useState<{x: number, y: number} | null>(null);
  const [currentRect, setCurrentRect] = useState<{x: number, y: number, w: number, h: number} | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const activePage = project?.pages.find(p => p.id === activePageId);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (activeTool !== 'frame' || !containerRef.current) return;
    
    // We are inside the transformed layer, so e.clientX/Y relative to it is what we need?
    // Not quite. The drawing layer is absolute inset-0 inside the content layer.
    // So normal getBoundingClientRect of the container works fine as long as we divide by zoom.
    
    const rect = containerRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / zoom;
    const y = (e.clientY - rect.top) / zoom;
    
    setIsDrawing(true);
    setStartPoint({ x, y });
    setCurrentRect({ x, y, w: 0, h: 0 });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDrawing || !startPoint || !containerRef.current) return;
    
    const rect = containerRef.current.getBoundingClientRect();
    const currentX = (e.clientX - rect.left) / zoom;
    const currentY = (e.clientY - rect.top) / zoom;
    
    const w = Math.abs(currentX - startPoint.x);
    const h = Math.abs(currentY - startPoint.y);
    const x = Math.min(currentX, startPoint.x);
    const y = Math.min(currentY, startPoint.y);
    
    setCurrentRect({ x, y, w, h });
  };

  const handleMouseUp = () => {
    if (isDrawing && currentRect && activePage && currentRect.w > 5 && currentRect.h > 5) {
      const newFrame: BuilderElement = {
        id: Math.random().toString(36).substr(2, 9),
        type: 'frame',
        children: [],
        props: {
          style: {
            position: 'absolute',
            left: `${currentRect.x}px`,
            top: `${currentRect.y}px`,
            width: `${currentRect.w}px`,
            height: `${currentRect.h}px`,
            backgroundColor: '#ffffff',
            border: '1px solid #e5e7eb',
            overflow: 'hidden'
          }
        }
      };
      
      addCustomElement(activePage.rootElement.id, newFrame);
      setActiveTool('select'); 
    }
    
    setIsDrawing(false);
    setStartPoint(null);
    setCurrentRect(null);
  };

  if (activeTool !== 'frame') return null;

  return (
    <div 
      ref={containerRef}
      className="absolute inset-0 z-[100] cursor-crosshair"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
       {isDrawing && currentRect && (
         <div 
           className="absolute border-2 border-indigo-500 bg-indigo-500/10 pointer-events-none"
           style={{
             left: currentRect.x,
             top: currentRect.y,
             width: currentRect.w,
             height: currentRect.h
           }}
         >
           <div className="absolute -bottom-6 left-0 bg-indigo-500 text-white text-xs px-1 rounded">
             {Math.round(currentRect.w)} x {Math.round(currentRect.h)}
           </div>
         </div>
       )}
    </div>
  );
};

// ----------------------------------------------------------------------------
// 4. Infinite Canvas Components
// ----------------------------------------------------------------------------

const GridBackground = () => (
  <div 
    className="absolute inset-0 pointer-events-none z-0"
    style={{
      backgroundImage: `radial-gradient(circle, #cbd5e1 1px, transparent 1px)`,
      backgroundSize: '20px 20px',
      opacity: 0.5
    }}
  />
);

const Rulers = ({ zoom }: { zoom: number }) => {
    // Simple static rulers for visual aid, not synced perfectly with infinite scroll in this version without complex math
    // Hiding for now in infinite mode or could be fixed to viewport.
    return null;
};

// ----------------------------------------------------------------------------
// 5. Context Menu
// ----------------------------------------------------------------------------
interface ContextMenuProps {
  pos: { x: number, y: number, id: string } | null;
  onClose: () => void;
  onAction: (action: string) => void;
}

const ContextMenu: React.FC<ContextMenuProps> = ({ pos, onClose, onAction }) => {
  if (!pos) return null;
  return (
    <div 
      className="fixed z-[999] bg-white rounded shadow-lg border border-gray-200 py-1 min-w-[150px]"
      style={{ left: pos.x, top: pos.y }}
      onClick={(e) => e.stopPropagation()}
    >
        <button onClick={() => { onAction('copy'); onClose(); }} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2">
            <span className="material-icons text-sm">content_copy</span> Copy
        </button>
        <button onClick={() => { onAction('paste'); onClose(); }} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2">
            <span className="material-icons text-sm">content_paste</span> Paste
        </button>
        <button onClick={() => { onAction('duplicate'); onClose(); }} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2">
            <span className="material-icons text-sm">difference</span> Duplicate
        </button>
        <hr className="my-1 border-gray-100" />
        <button onClick={() => { onAction('parent'); onClose(); }} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2">
            <span className="material-icons text-sm">arrow_upward</span> Select Parent
        </button>
        <hr className="my-1 border-gray-100" />
        <button onClick={() => { onAction('delete'); onClose(); }} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2">
            <span className="material-icons text-sm">delete</span> Delete
        </button>
    </div>
  );
};

// ----------------------------------------------------------------------------
// 6. Breadcrumb Navigation
// ----------------------------------------------------------------------------
const Breadcrumbs: React.FC = () => {
    const { project, activePageId, selectedElementId, selectElement } = useEditorStore();
    const activePage = project?.pages.find(p => p.id === activePageId);
    
    if (!activePage || !selectedElementId) return null;

    // Build path to selected element
    const path: BuilderElement[] = [];
    
    const findPath = (root: BuilderElement, targetId: string): boolean => {
        if (root.id === targetId) {
            path.push(root);
            return true;
        }
        for (const child of root.children) {
            if (findPath(child, targetId)) {
                path.push(root);
                return true;
            }
        }
        return false;
    };

    findPath(activePage.rootElement, selectedElementId);
    // Path is currently leaf -> root. Reverse it.
    path.reverse();

    return (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur px-2 py-1.5 rounded-full shadow border border-gray-200 flex items-center gap-1 z-10 max-w-[80vw] overflow-x-auto">
             {path.map((el, idx) => (
                 <React.Fragment key={el.id}>
                     {idx > 0 && <span className="text-gray-400 text-xs">/</span>}
                     <button 
                         onClick={() => selectElement(el.id)}
                         className={`text-xs px-2 py-0.5 rounded hover:bg-gray-100 whitespace-nowrap ${el.id === selectedElementId ? 'font-bold text-indigo-600' : 'text-gray-600'}`}
                     >
                         {el.type}
                     </button>
                 </React.Fragment>
             ))}
             <div className="w-px h-3 bg-gray-300 mx-1"></div>
             <button onClick={() => selectElement(null)} className="text-gray-400 hover:text-red-500" title="Clear Selection">
                 <span className="material-icons text-[14px]">close</span>
             </button>
        </div>
    );
};


// ----------------------------------------------------------------------------
// 7. Main Canvas
// ----------------------------------------------------------------------------
export const Canvas: React.FC = () => {
  const { 
    project, activePageId, selectElement, canvasMode, 
    isPreviewMode, activeTool, zoom, setZoom, 
    canvasOffset, setCanvasOffset, 
    copyElement, pasteElement, duplicateElement, deleteElement, selectParent,
    selectedElementId
  } = useEditorStore();
  
  const [contextMenuPos, setContextMenuPos] = useState<{ x: number, y: number, id: string } | null>(null);
  const activePage = project?.pages.find(p => p.id === activePageId);
  const [isPanning, setIsPanning] = useState(false);
  const lastMousePos = useRef({ x: 0, y: 0 });
  const isSpaceDown = useRef(false);

  // Close context menu on click elsewhere
  useEffect(() => {
    const close = () => setContextMenuPos(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, []);

  // --- INFINITE CANVAS EVENTS ---

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      // Zoom
      e.preventDefault();
      const delta = -e.deltaY * 0.002;
      const newZoom = Math.min(Math.max(0.1, zoom + delta), 5);
      setZoom(newZoom);
    } else {
      // Pan with scroll (Trackpad or Mouse Wheel)
      setCanvasOffset({
        x: canvasOffset.x - e.deltaX,
        y: canvasOffset.y - e.deltaY
      });
    }
  }, [zoom, canvasOffset, setZoom, setCanvasOffset]);

  const handleMouseDown = (e: React.MouseEvent) => {
    // Spacebar check or middle mouse button
    if (e.button === 1 || (e.button === 0 && isSpaceDown.current)) {
      e.preventDefault();
      setIsPanning(true);
      lastMousePos.current = { x: e.clientX, y: e.clientY };
      document.body.style.cursor = 'grabbing';
    } else if (!isPreviewMode && activeTool !== 'frame') {
      // Deselect if clicking on empty space
      selectElement(null);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      const dx = e.clientX - lastMousePos.current.x;
      const dy = e.clientY - lastMousePos.current.y;
      
      setCanvasOffset({
        x: canvasOffset.x + dx,
        y: canvasOffset.y + dy
      });
      
      lastMousePos.current = { x: e.clientX, y: e.clientY };
    }
  };

  const handleMouseUp = () => {
    if (isPanning) {
      setIsPanning(false);
      document.body.style.cursor = isSpaceDown.current ? 'grab' : 'default';
    }
  };

  // Keyboard listener for Spacebar cursor
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat && (e.target as HTMLElement).tagName !== 'INPUT' && (e.target as HTMLElement).tagName !== 'TEXTAREA') {
        isSpaceDown.current = true;
        document.body.style.cursor = 'grab';
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        isSpaceDown.current = false;
        document.body.style.cursor = 'default';
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  if (!activePage) return <div>Loading...</div>;

  let widthStyle: React.CSSProperties = {
      width: '100%',
      maxWidth: '1200px',
  };

  if (canvasMode === 'tablet') {
      widthStyle = { width: '768px' };
  } else if (canvasMode === 'mobile') {
      widthStyle = { width: '375px' };
  }

  const handleContextMenuAction = (action: string) => {
      if (!contextMenuPos) return;
      const id = contextMenuPos.id;
      switch(action) {
          case 'copy': copyElement(id); break;
          case 'paste': pasteElement(id); break;
          case 'duplicate': duplicateElement(id); break;
          case 'delete': deleteElement(id); break;
          case 'parent': selectParent(id); break;
      }
  };

  return (
    <div 
      className="relative w-full h-full overflow-hidden bg-gray-100 cursor-default select-none"
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <GridBackground />
      
      {/* Transform Layer */}
      <div 
        id="canvas-transform-layer"
        className="absolute left-0 top-0 w-full h-full pointer-events-none" // Events handled by children or parent wrapper
        style={{
          transform: `translate(${canvasOffset.x}px, ${canvasOffset.y}px) scale(${zoom})`,
          transformOrigin: '0 0', // Top-Left origin for simpler coordinate mapping (canvasOffset acts as top-left of viewport)
        }}
      >
         <div 
            id="canvas-content-layer"
            className="absolute top-[100px] left-[100px] pointer-events-auto shadow-2xl bg-white"
            style={{
                ...widthStyle,
                minHeight: '800px',
                transition: 'width 0.3s ease',
            }}
            onMouseDown={(e) => e.stopPropagation()} // Allow clicking content without dragging canvas
         >
            <div className="canvas-content-area relative h-full">
                <ElementWrapper 
                    element={activePage.rootElement} 
                    onContextMenu={(e, id) => setContextMenuPos({ x: e.clientX, y: e.clientY, id })}
                />
                
                {!isPreviewMode && activeTool === 'select' && <SelectionOverlay />}
                {!isPreviewMode && activeTool === 'frame' && <FrameDrawingLayer />}
            </div>
         </div>
      </div>
      
      {/* Context Menu (Fixed Position) */}
      <ContextMenu 
          pos={contextMenuPos} 
          onClose={() => setContextMenuPos(null)} 
          onAction={handleContextMenuAction} 
      />
      
      {/* HUD Info */}
      <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur px-3 py-1 rounded shadow text-xs font-mono text-gray-500 pointer-events-none">
         {Math.round(zoom * 100)}% | X: {Math.round(canvasOffset.x)} Y: {Math.round(canvasOffset.y)}
      </div>

      {/* Breadcrumbs */}
      {!isPreviewMode && selectedElementId && <Breadcrumbs />}
    </div>
  );
};