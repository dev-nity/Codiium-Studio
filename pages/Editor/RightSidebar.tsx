import React, { useState, useEffect } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { refineText } from '../../services/geminiService';
import { ImagePickerModal } from '../../components/ImagePickerModal';

export const RightSidebar: React.FC = () => {
  const { project, activePageId, selectedElementId, multiSelectedIds, updateElementProps, deleteElement, alignSelectedElements, groupSelectedElements, toggleAutoLayout } = useEditorStore();
  const [bgType, setBgType] = useState<'solid' | 'gradient' | 'image'>('solid');
  const [isRefining, setIsRefining] = useState(false);
  const [showImagePicker, setShowImagePicker] = useState(false);

  // Gradient & Image State helpers
  const [gradientStart, setGradientStart] = useState('#4f46e5');
  const [gradientEnd, setGradientEnd] = useState('#9333ea');
  const [gradientAngle, setGradientAngle] = useState(90);
  const [bgImage, setBgImage] = useState('');
  
  // Advanced Shadow State
  const [shadowX, setShadowX] = useState(0);
  const [shadowY, setShadowY] = useState(4);
  const [shadowBlur, setShadowBlur] = useState(6);
  const [shadowSpread, setShadowSpread] = useState(-1);
  const [shadowColor, setShadowColor] = useState('rgba(0,0,0,0.1)');

  // Helper to find the selected element in the tree
  const findElement = (root: any, id: string): any => {
    if (root.id === id) return root;
    for (const child of root.children) {
      const found = findElement(child, id);
      if (found) return found;
    }
    return null;
  };

  const activePage = project?.pages.find(p => p.id === activePageId);

  // --- MULTI SELECTION VIEW ---
  if (multiSelectedIds.length > 1) {
    return (
      <div className="w-72 border-l bg-white flex flex-col shrink-0 h-full">
        <div className="p-4 border-b bg-gray-50 flex justify-between items-center">
           <span className="text-xs font-bold uppercase text-gray-600">{multiSelectedIds.length} items selected</span>
           <button onClick={() => multiSelectedIds.forEach(id => deleteElement(id))} className="text-gray-400 hover:text-red-600"><span className="material-icons text-sm">delete</span></button>
        </div>
        <div className="p-4 space-y-6">
           {/* Alignment */}
           <div className="space-y-2">
             <label className="text-[10px] text-gray-500 font-bold uppercase">Alignment</label>
             <div className="flex bg-gray-100 rounded p-1">
               <button onClick={() => alignSelectedElements('left')} className="flex-1 p-1 hover:bg-white rounded" title="Align Left"><span className="material-icons text-sm">align_horizontal_left</span></button>
               <button onClick={() => alignSelectedElements('center')} className="flex-1 p-1 hover:bg-white rounded" title="Align Center"><span className="material-icons text-sm">align_horizontal_center</span></button>
               <button onClick={() => alignSelectedElements('right')} className="flex-1 p-1 hover:bg-white rounded" title="Align Right"><span className="material-icons text-sm">align_horizontal_right</span></button>
             </div>
             <div className="flex bg-gray-100 rounded p-1">
               <button onClick={() => alignSelectedElements('top')} className="flex-1 p-1 hover:bg-white rounded" title="Align Top"><span className="material-icons text-sm">align_vertical_top</span></button>
               <button onClick={() => alignSelectedElements('middle')} className="flex-1 p-1 hover:bg-white rounded" title="Align Middle"><span className="material-icons text-sm">align_vertical_center</span></button>
               <button onClick={() => alignSelectedElements('bottom')} className="flex-1 p-1 hover:bg-white rounded" title="Align Bottom"><span className="material-icons text-sm">align_vertical_bottom</span></button>
             </div>
           </div>

           {/* Grouping */}
           <div className="space-y-2">
              <label className="text-[10px] text-gray-500 font-bold uppercase">Actions</label>
              <button 
                onClick={groupSelectedElements}
                className="w-full py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded text-xs font-medium hover:bg-indigo-100 flex items-center justify-center gap-2"
              >
                <span className="material-icons text-sm">group_work</span>
                Group Selection
              </button>
           </div>
        </div>
      </div>
    );
  }

  // --- SINGLE SELECTION VIEW ---
  const selectedElement = selectedElementId && activePage ? findElement(activePage.rootElement, selectedElementId) : null;

  // Sync local states if style changes externally
  useEffect(() => {
    const bg = selectedElement?.props?.style?.backgroundImage;
    if (bg && bg.includes('url')) {
      setBgType('image');
      const urlMatch = bg.match(/url\(['"]?(.*?)['"]?\)/);
      if (urlMatch) setBgImage(urlMatch[1]);
    } else if (bg && bg.includes('linear-gradient')) {
      setBgType('gradient');
    } else if (selectedElement?.props?.style?.backgroundColor) {
      setBgType('solid');
    }
  }, [selectedElementId, selectedElement]);

  if (!selectedElement) {
    return (
      <div className="w-64 border-l bg-white flex flex-col shrink-0 p-4 text-center text-gray-500 text-sm">
        Select an element on the canvas to edit its properties.
      </div>
    );
  }

  const styles = selectedElement.props.style || {};

  const handleStyleChange = (key: string, value: any) => {
    updateElementProps(selectedElement.id, {
      style: { ...styles, [key]: value }
    });
  };
  
  const updateShadow = () => {
      const val = `${shadowX}px ${shadowY}px ${shadowBlur}px ${shadowSpread}px ${shadowColor}`;
      handleStyleChange('boxShadow', val);
  };

  const handleGradientChange = (start: string, end: string, angle: number) => {
    setGradientStart(start);
    setGradientEnd(end);
    setGradientAngle(angle);
    const value = `linear-gradient(${angle}deg, ${start}, ${end})`;
    handleStyleChange('backgroundImage', value);
    handleStyleChange('backgroundColor', null); // clear solid
  };

  const handleImageBackgroundChange = (newImg: string, newStart: string, newEnd: string, newAngle: number) => {
      setBgImage(newImg);
      setGradientStart(newStart);
      setGradientEnd(newEnd);
      setGradientAngle(newAngle);

      // Auto-add transparency to hex colors if they are fully opaque, 
      // ensuring the image behind the gradient is visible.
      let s = newStart;
      let e = newEnd;
      if (s.match(/^#[0-9A-Fa-f]{6}$/)) s += 'B3'; // ~70% opacity
      if (e.match(/^#[0-9A-Fa-f]{6}$/)) e += 'B3';

      const val = `linear-gradient(${newAngle}deg, ${s}, ${e}), url(${newImg})`;
      handleStyleChange('backgroundImage', val);
      handleStyleChange('backgroundSize', 'cover');
      handleStyleChange('backgroundPosition', 'center');
      handleStyleChange('backgroundColor', null);
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    updateElementProps(selectedElement.id, { text: e.target.value });
  };

  const handleAiRefine = async () => {
    if (!selectedElement.props.text || isRefining) return;
    setIsRefining(true);
    const refined = await refineText(selectedElement.props.text);
    if (refined) {
      updateElementProps(selectedElement.id, { text: refined });
    }
    setIsRefining(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        updateElementProps(selectedElement.id, { src: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCheckboxChange = (key: string) => {
    const newVal = !selectedElement.props[key];
    updateElementProps(selectedElement.id, { [key]: newVal });
  };

  // --- FILTERS & TRANSFORMS LOGIC ---
  const updateFilter = (type: string, val: number, unit: string) => {
      const currentFilter = styles.filter || '';
      // Simple regex replacement or append
      const regex = new RegExp(`${type}\\([^)]+\\)`);
      let newFilter = currentFilter;
      
      if (val === 0 && type !== 'brightness' && type !== 'contrast') {
         // remove if 0 (except brightness/contrast where 100 is default)
         newFilter = currentFilter.replace(regex, '').trim();
      } else if ((type === 'brightness' || type === 'contrast') && val === 100) {
         newFilter = currentFilter.replace(regex, '').trim();
      } else {
         const newVal = `${type}(${val}${unit})`;
         if (currentFilter.match(regex)) {
             newFilter = currentFilter.replace(regex, newVal);
         } else {
             newFilter = `${currentFilter} ${newVal}`.trim();
         }
      }
      handleStyleChange('filter', newFilter || null);
  };

  const getFilterValue = (type: string, unit: string, defaultVal: number) => {
      const current = styles.filter || '';
      const match = current.match(new RegExp(`${type}\\(([^)]+)${unit}\\)`));
      return match ? parseFloat(match[1]) : defaultVal;
  };

  const updateTransform = (type: string, val: number, unit: string) => {
      const currentTransform = styles.transform || '';
      const regex = new RegExp(`${type}\\([^)]+\\)`);
      let newTransform = currentTransform;

      // Default values to remove
      const isDefault = (type === 'scale' && val === 1) || (type.startsWith('rotate') && val === 0) || (type.startsWith('skew') && val === 0) || (type.startsWith('translate') && val === 0);

      if (isDefault) {
          newTransform = currentTransform.replace(regex, '').trim();
      } else {
          const newVal = `${type}(${val}${unit})`;
          if (currentTransform.match(regex)) {
              newTransform = currentTransform.replace(regex, newVal);
          } else {
              newTransform = `${currentTransform} ${newVal}`.trim();
          }
      }
      handleStyleChange('transform', newTransform || null);
  };

  const getTransformValue = (type: string, unit: string, defaultVal: number) => {
      const current = styles.transform || '';
      const match = current.match(new RegExp(`${type}\\(([^)]+)${unit}\\)`));
      return match ? parseFloat(match[1]) : defaultVal;
  };


  const FONTS = ['Inter', 'Roboto', 'Open Sans', 'Lato', 'Montserrat', 'Playfair Display', 'Times New Roman', 'Arial', 'Courier New'];

  const isFlexContainer = styles.display === 'flex';

  return (
    <>
      <div className="w-72 border-l bg-white flex flex-col shrink-0 h-full overflow-y-auto custom-scrollbar">
        {/* Header */}
        <div className="p-4 border-b flex justify-between items-center bg-gray-50">
          <div className="flex items-center gap-2">
            <span className="material-icons text-gray-400 text-sm">
              {selectedElement.type === 'image' ? 'image' : 
              selectedElement.type === 'text' ? 'text_fields' : 
              selectedElement.type === 'video' ? 'play_circle' : 
              selectedElement.type === 'frame' ? 'crop_free' :
              selectedElement.type === 'icon' ? 'star' :
              selectedElement.type === 'map' ? 'map' :
              selectedElement.type === 'divider' ? 'horizontal_rule' :
              selectedElement.type === 'progress' ? 'linear_scale' :
              selectedElement.type === 'alert' ? 'info' :
              selectedElement.type === 'badge' ? 'label' :
              'widgets'}
            </span>
            <span className="text-xs font-bold uppercase text-gray-600 tracking-wide">{selectedElement.type}</span>
          </div>
          <button 
            onClick={() => deleteElement(selectedElement.id)}
            className="text-gray-400 hover:text-red-600 p-1 transition-colors"
            title="Delete Element"
          >
            <span className="material-icons text-sm">delete</span>
          </button>
        </div>

        <div className="p-4 space-y-8">
          
          {/* AUTO LAYOUT TOGGLE */}
          {(selectedElement.type === 'frame' || selectedElement.type === 'container' || selectedElement.type === 'section') && (
            <div className="space-y-3">
               <div className="flex justify-between items-center">
                 <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">Auto Layout</h3>
                 <button 
                   onClick={() => toggleAutoLayout(selectedElement.id)}
                   className="text-indigo-600 hover:text-indigo-800"
                 >
                   <span className="material-icons text-lg">{isFlexContainer ? 'toggle_on' : 'toggle_off'}</span>
                 </button>
               </div>
               
               {isFlexContainer && (
                 <div className="bg-gray-50 p-3 rounded space-y-3">
                   <div className="flex items-center gap-2">
                      <button onClick={() => handleStyleChange('flexDirection', 'column')} className={`p-1 rounded ${styles.flexDirection === 'column' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500'}`} title="Vertical"><span className="material-icons text-sm">arrow_downward</span></button>
                      <button onClick={() => handleStyleChange('flexDirection', 'row')} className={`p-1 rounded ${styles.flexDirection === 'row' || !styles.flexDirection ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500'}`} title="Horizontal"><span className="material-icons text-sm">arrow_forward</span></button>
                      <div className="w-px h-4 bg-gray-300 mx-1"></div>
                      <input 
                         type="text" 
                         value={styles.gap || '0px'} 
                         onChange={e => handleStyleChange('gap', e.target.value)}
                         className="w-12 text-xs border rounded px-1"
                         title="Gap"
                      />
                   </div>
                   <div className="grid grid-cols-3 gap-1">
                      {['flex-start', 'center', 'flex-end', 'space-between'].map(just => (
                         <button key={just} onClick={() => handleStyleChange('justifyContent', just)} className={`p-1 text-[10px] rounded border ${styles.justifyContent === just ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-gray-200 text-gray-500'}`}>
                           {just.replace('flex-', '')}
                         </button>
                      ))}
                   </div>
                 </div>
               )}
            </div>
          )}

          {/* CUSTOM CLASS */}
          <div className="space-y-1">
             <label className="text-[10px] text-gray-500 font-medium">CSS Classes</label>
             <input 
               type="text" 
               value={selectedElement.props.className || ''} 
               onChange={(e) => updateElementProps(selectedElement.id, { className: e.target.value })}
               className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs font-mono text-indigo-600"
               placeholder="p-4 bg-blue-500..."
             />
          </div>

          {/* 1. CONTENT EDITING */}
          {(selectedElement.type === 'text' || selectedElement.type === 'heading' || selectedElement.type === 'button' || selectedElement.type === 'badge' || selectedElement.type === 'alert') && (
            <div className="space-y-3">
              <div className="flex justify-between items-center border-b pb-1">
                <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">Content</h3>
                <button 
                  onClick={handleAiRefine}
                  disabled={isRefining}
                  className="text-[10px] flex items-center gap-1 text-purple-600 hover:text-purple-700 disabled:opacity-50"
                >
                  <span className="material-icons text-[12px]">{isRefining ? 'hourglass_empty' : 'auto_awesome'}</span>
                  {isRefining ? 'Fixing...' : 'Magic Rewrite'}
                </button>
              </div>
              <div>
                <textarea 
                  value={selectedElement.props.text || ''} 
                  onChange={handleTextChange}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none min-h-[80px]"
                  placeholder="Enter text..."
                />
              </div>
            </div>
          )}
          
          {/* IMAGE UPLOAD */}
          {(selectedElement.type === 'image' || selectedElement.type === 'avatar') && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider border-b pb-1">Source</h3>
              <div className="flex flex-col gap-2">
                <label className="text-[10px] text-gray-500 font-medium">Image URL</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={selectedElement.props.src || ''} 
                    onChange={(e) => updateElementProps(selectedElement.id, { src: e.target.value })}
                    className="flex-1 border border-gray-300 rounded-md px-2 py-1.5 text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                  <button 
                    onClick={() => setShowImagePicker(true)}
                    className="bg-gray-100 hover:bg-gray-200 border border-gray-300 rounded-md px-2 flex items-center justify-center text-gray-600"
                    title="Choose Stock Image"
                  >
                    <span className="material-icons text-sm">collections</span>
                  </button>
                </div>
                
                <div className="relative mt-1">
                  <button className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-medium py-2 rounded-md border border-indigo-200 transition-colors flex items-center justify-center gap-2">
                    <span className="material-icons text-sm">cloud_upload</span>
                    Upload from Computer
                  </button>
                  <input 
                    type="file" 
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {/* EFFECTS (Filters & Opacity) */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider border-b pb-1">Effects</h3>
            
            {/* Opacity */}
            <div className="flex items-center justify-between">
                <label className="text-[10px] text-gray-500 font-medium">Opacity</label>
                <div className="flex items-center gap-2 w-2/3">
                  <input 
                    type="range" 
                    min="0" 
                    max="1" 
                    step="0.05"
                    value={styles.opacity !== undefined ? styles.opacity : 1}
                    onChange={(e) => handleStyleChange('opacity', e.target.value)}
                    className="flex-1 h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <span className="text-[10px] w-8 text-right font-mono">{Math.round((styles.opacity !== undefined ? Number(styles.opacity) : 1) * 100)}%</span>
                </div>
            </div>

            {/* Mix Blend Mode */}
            <div className="flex items-center justify-between">
                <label className="text-[10px] text-gray-500 font-medium">Blend Mode</label>
                <select 
                  value={styles.mixBlendMode || 'normal'}
                  onChange={(e) => handleStyleChange('mixBlendMode', e.target.value)}
                  className="w-24 text-[10px] border border-gray-300 rounded px-1 py-0.5"
                >
                  <option value="normal">Normal</option>
                  <option value="multiply">Multiply</option>
                  <option value="screen">Screen</option>
                  <option value="overlay">Overlay</option>
                  <option value="darken">Darken</option>
                  <option value="lighten">Lighten</option>
                  <option value="difference">Difference</option>
                </select>
            </div>

            {/* Filters */}
            <div className="space-y-2 pt-2 border-t border-dashed">
                <div className="flex items-center justify-between">
                    <label className="text-[10px] text-gray-500">Blur</label>
                    <input 
                        type="range" min="0" max="20" step="1"
                        value={getFilterValue('blur', 'px', 0)}
                        onChange={(e) => updateFilter('blur', parseFloat(e.target.value), 'px')}
                        className="w-20 h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                    />
                </div>
                 <div className="flex items-center justify-between">
                    <label className="text-[10px] text-gray-500">Brightness</label>
                    <input 
                        type="range" min="0" max="200" step="5"
                        value={getFilterValue('brightness', '%', 100)}
                        onChange={(e) => updateFilter('brightness', parseFloat(e.target.value), '%')}
                        className="w-20 h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                    />
                </div>
                <div className="flex items-center justify-between">
                    <label className="text-[10px] text-gray-500">Contrast</label>
                    <input 
                        type="range" min="0" max="200" step="5"
                        value={getFilterValue('contrast', '%', 100)}
                        onChange={(e) => updateFilter('contrast', parseFloat(e.target.value), '%')}
                        className="w-20 h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                    />
                </div>
                <div className="flex items-center justify-between">
                    <label className="text-[10px] text-gray-500">Grayscale</label>
                    <input 
                        type="range" min="0" max="100" step="5"
                        value={getFilterValue('grayscale', '%', 0)}
                        onChange={(e) => updateFilter('grayscale', parseFloat(e.target.value), '%')}
                        className="w-20 h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                    />
                </div>
            </div>
          </div>

          {/* TRANSFORMS */}
          <div className="space-y-3">
             <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider border-b pb-1">Transform</h3>
             
             <div className="grid grid-cols-2 gap-3">
                 <div>
                    <label className="block text-[9px] text-gray-500 mb-1">Rotate (deg)</label>
                    <div className="flex items-center gap-2">
                        <input 
                            type="range" min="0" max="360" step="1"
                            value={getTransformValue('rotate', 'deg', 0)}
                            onChange={(e) => updateTransform('rotate', parseFloat(e.target.value), 'deg')}
                            className="flex-1 h-1 bg-gray-200 rounded appearance-none"
                        />
                         <input 
                             type="number" 
                             value={getTransformValue('rotate', 'deg', 0)}
                             onChange={(e) => updateTransform('rotate', parseFloat(e.target.value), 'deg')}
                             className="w-10 text-[9px] border rounded text-center"
                         />
                    </div>
                 </div>
                 <div>
                    <label className="block text-[9px] text-gray-500 mb-1">Scale</label>
                    <div className="flex items-center gap-2">
                        <input 
                            type="range" min="0.1" max="3" step="0.1"
                            value={getTransformValue('scale', '', 1)}
                            onChange={(e) => updateTransform('scale', parseFloat(e.target.value), '')}
                            className="flex-1 h-1 bg-gray-200 rounded appearance-none"
                        />
                         <input 
                             type="number" step="0.1"
                             value={getTransformValue('scale', '', 1)}
                             onChange={(e) => updateTransform('scale', parseFloat(e.target.value), '')}
                             className="w-10 text-[9px] border rounded text-center"
                         />
                    </div>
                 </div>
             </div>

             <div className="grid grid-cols-2 gap-2">
                 <div>
                    <label className="block text-[9px] text-gray-500 mb-1">Skew X (deg)</label>
                    <input 
                        type="number"
                        value={getTransformValue('skewX', 'deg', 0)}
                        onChange={(e) => updateTransform('skewX', parseFloat(e.target.value), 'deg')}
                        className="w-full border rounded px-1 py-1 text-xs"
                    />
                 </div>
                 <div>
                    <label className="block text-[9px] text-gray-500 mb-1">Skew Y (deg)</label>
                    <input 
                        type="number"
                        value={getTransformValue('skewY', 'deg', 0)}
                        onChange={(e) => updateTransform('skewY', parseFloat(e.target.value), 'deg')}
                        className="w-full border rounded px-1 py-1 text-xs"
                    />
                 </div>
                  <div>
                    <label className="block text-[9px] text-gray-500 mb-1">Translate X (px)</label>
                    <input 
                        type="number"
                        value={getTransformValue('translateX', 'px', 0)}
                        onChange={(e) => updateTransform('translateX', parseFloat(e.target.value), 'px')}
                        className="w-full border rounded px-1 py-1 text-xs"
                    />
                 </div>
                 <div>
                    <label className="block text-[9px] text-gray-500 mb-1">Translate Y (px)</label>
                    <input 
                        type="number"
                        value={getTransformValue('translateY', 'px', 0)}
                        onChange={(e) => updateTransform('translateY', parseFloat(e.target.value), 'px')}
                        className="w-full border rounded px-1 py-1 text-xs"
                    />
                 </div>
             </div>
          </div>

          {/* 4. DIMENSIONS (Resizer) */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider border-b pb-1">Dimensions</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-gray-500 font-medium mb-1">Width</label>
                <input 
                  type="text" 
                  value={styles.width || ''}
                  onChange={(e) => handleStyleChange('width', e.target.value)}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs" 
                  placeholder="auto"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 font-medium mb-1">Height</label>
                <input 
                  type="text" 
                  value={styles.height || ''}
                  onChange={(e) => handleStyleChange('height', e.target.value)}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs" 
                  placeholder="auto"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 font-medium mb-1">Min W</label>
                <input 
                  type="text" 
                  value={styles.minWidth || ''}
                  onChange={(e) => handleStyleChange('minWidth', e.target.value)}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs" 
                  placeholder="0px"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 font-medium mb-1">Min H</label>
                <input 
                  type="text" 
                  value={styles.minHeight || ''}
                  onChange={(e) => handleStyleChange('minHeight', e.target.value)}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs" 
                  placeholder="0px"
                />
              </div>
            </div>
            {/* Overflow control for Frames/Containers */}
            <div>
               <label className="block text-[10px] text-gray-500 font-medium mb-1">Overflow</label>
               <select 
                  value={styles.overflow || 'visible'} 
                  onChange={(e) => handleStyleChange('overflow', e.target.value)}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs bg-white"
                >
                  <option value="visible">Visible</option>
                  <option value="hidden">Hidden</option>
                  <option value="scroll">Scroll</option>
                  <option value="auto">Auto</option>
                </select>
            </div>
          </div>

          {/* 5. LAYOUT (Advanced) */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider border-b pb-1">Layout</h3>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-gray-500 font-medium mb-1">Display</label>
                <select 
                  value={styles.display || 'block'} 
                  onChange={(e) => handleStyleChange('display', e.target.value)}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs bg-white"
                >
                  <option value="block">Block</option>
                  <option value="flex">Flex</option>
                  <option value="grid">Grid</option>
                  <option value="inline-block">Inline Block</option>
                </select>
              </div>
            </div>
          </div>

          {/* 6. SPACING */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider border-b pb-1">Spacing</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-gray-500 font-medium mb-1">Padding</label>
                <input 
                  type="text" 
                  value={styles.padding || ''}
                  onChange={(e) => handleStyleChange('padding', e.target.value)}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs" 
                  placeholder="e.g. 20px"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 font-medium mb-1">Margin</label>
                <input 
                  type="text" 
                  value={styles.margin || ''}
                  onChange={(e) => handleStyleChange('margin', e.target.value)}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs" 
                  placeholder="e.g. 0 auto"
                />
              </div>
            </div>
          </div>

          {/* 7. ADVANCED (Position, Z-Index) */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider border-b pb-1">Positioning</h3>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-gray-500 font-medium mb-1">Position</label>
                <select 
                  value={styles.position || 'static'} 
                  onChange={(e) => handleStyleChange('position', e.target.value)}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs bg-white"
                >
                  <option value="static">Static</option>
                  <option value="relative">Relative</option>
                  <option value="absolute">Absolute</option>
                  <option value="fixed">Fixed</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 font-medium mb-1">Z-Index</label>
                <input 
                  type="number" 
                  value={styles.zIndex || ''}
                  onChange={(e) => handleStyleChange('zIndex', e.target.value)}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs" 
                  placeholder="auto"
                />
              </div>
            </div>
            {styles.position === 'absolute' || styles.position === 'fixed' ? (
                <div className="grid grid-cols-2 gap-2 mt-2">
                    <input type="text" placeholder="Top" value={styles.top || ''} onChange={e => handleStyleChange('top', e.target.value)} className="border rounded px-1 py-1 text-xs" />
                    <input type="text" placeholder="Right" value={styles.right || ''} onChange={e => handleStyleChange('right', e.target.value)} className="border rounded px-1 py-1 text-xs" />
                    <input type="text" placeholder="Bottom" value={styles.bottom || ''} onChange={e => handleStyleChange('bottom', e.target.value)} className="border rounded px-1 py-1 text-xs" />
                    <input type="text" placeholder="Left" value={styles.left || ''} onChange={e => handleStyleChange('left', e.target.value)} className="border rounded px-1 py-1 text-xs" />
                </div>
            ) : null}
          </div>

          {/* 9. BACKGROUND (Solid & Gradient) */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider border-b pb-1">Background</h3>
              
              {/* Tabs */}
              <div className="flex bg-gray-100 p-1 rounded-md mb-2">
                <button 
                  onClick={() => { setBgType('solid'); handleStyleChange('backgroundImage', null); }}
                  className={`flex-1 text-xs py-1 rounded font-medium transition-all ${bgType === 'solid' ? 'bg-white shadow text-gray-900' : 'text-gray-500'}`}
                >
                  Solid
                </button>
                <button 
                  onClick={() => { setBgType('gradient'); handleGradientChange(gradientStart, gradientEnd, gradientAngle); }}
                  className={`flex-1 text-xs py-1 rounded font-medium transition-all ${bgType === 'gradient' ? 'bg-white shadow text-gray-900' : 'text-gray-500'}`}
                >
                  Gradient
                </button>
                <button 
                  onClick={() => { setBgType('image'); handleImageBackgroundChange(bgImage, gradientStart, gradientEnd, gradientAngle); }}
                  className={`flex-1 text-xs py-1 rounded font-medium transition-all ${bgType === 'image' ? 'bg-white shadow text-gray-900' : 'text-gray-500'}`}
                >
                  Img+Grad
                </button>
              </div>

              {bgType === 'solid' ? (
                  <div>
                  <div className="flex gap-2 items-center">
                      <input 
                        type="color" 
                        value={styles.backgroundColor || '#ffffff'}
                        onChange={(e) => handleStyleChange('backgroundColor', e.target.value)}
                        className="h-8 w-8 rounded cursor-pointer border-none p-0 overflow-hidden" 
                      />
                      <input 
                        type="text" 
                        value={styles.backgroundColor || ''}
                        onChange={(e) => handleStyleChange('backgroundColor', e.target.value)}
                        className="flex-1 border border-gray-300 rounded px-2 py-1.5 text-xs font-mono" 
                        placeholder="#ffffff"
                      />
                  </div>
                </div>
              ) : bgType === 'gradient' ? (
                <div className="space-y-2">
                  <div className="flex gap-2">
                      <div className="flex-1">
                        <label className="text-[10px] text-gray-500 block mb-1">Start Color</label>
                        <input type="color" value={gradientStart} onChange={(e) => handleGradientChange(e.target.value, gradientEnd, gradientAngle)} className="w-full h-6" />
                      </div>
                      <div className="flex-1">
                        <label className="text-[10px] text-gray-500 block mb-1">End Color</label>
                        <input type="color" value={gradientEnd} onChange={(e) => handleGradientChange(gradientStart, e.target.value, gradientAngle)} className="w-full h-6" />
                      </div>
                  </div>
                  <div>
                    <label className="text-[10px] text-gray-500 block mb-1">Angle ({gradientAngle}deg)</label>
                    <input 
                      type="range" min="0" max="360" 
                      value={gradientAngle} 
                      onChange={(e) => handleGradientChange(gradientStart, gradientEnd, parseInt(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                   {/* Image URL Input */}
                   <div className="flex flex-col gap-2">
                      <label className="text-[10px] text-gray-500 font-medium">Image URL</label>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          value={bgImage} 
                          onChange={(e) => handleImageBackgroundChange(e.target.value, gradientStart, gradientEnd, gradientAngle)}
                          className="flex-1 border border-gray-300 rounded-md px-2 py-1.5 text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
                          placeholder="https://..."
                        />
                        <button 
                          onClick={() => setShowImagePicker(true)}
                          className="bg-gray-100 hover:bg-gray-200 border border-gray-300 rounded-md px-2 flex items-center justify-center text-gray-600"
                          title="Choose Stock Image"
                        >
                          <span className="material-icons text-sm">collections</span>
                        </button>
                      </div>
                   </div>

                   {/* Gradient Controls */}
                   <div className="space-y-2 pt-2 border-t">
                      <label className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Overlay Gradient</label>
                      <div className="flex gap-2">
                          <div className="flex-1">
                            <label className="text-[10px] text-gray-500 block mb-1">Start Color</label>
                            <input type="color" value={gradientStart} onChange={(e) => handleImageBackgroundChange(bgImage, e.target.value, gradientEnd, gradientAngle)} className="w-full h-6" />
                          </div>
                          <div className="flex-1">
                            <label className="text-[10px] text-gray-500 block mb-1">End Color</label>
                            <input type="color" value={gradientEnd} onChange={(e) => handleImageBackgroundChange(bgImage, gradientStart, e.target.value, gradientAngle)} className="w-full h-6" />
                          </div>
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-500 block mb-1">Angle ({gradientAngle}deg)</label>
                        <input 
                          type="range" min="0" max="360" 
                          value={gradientAngle} 
                          onChange={(e) => handleImageBackgroundChange(bgImage, gradientStart, gradientEnd, parseInt(e.target.value))}
                          className="w-full"
                        />
                      </div>
                   </div>
                </div>
              )}
          </div>

          {/* 10. BORDERS & SHADOWS */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider border-b pb-1">Borders</h3>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-gray-500 font-medium mb-1">Radius</label>
                <input 
                  type="text" 
                  value={styles.borderRadius || ''}
                  onChange={(e) => handleStyleChange('borderRadius', e.target.value)}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs" 
                  placeholder="0px"
                />
              </div>
            </div>
            
             <div className="space-y-2 border-t pt-2">
               <div className="flex justify-between items-center">
                  <label className="block text-[10px] text-gray-500 font-medium">Box Shadow</label>
                  <button onClick={updateShadow} className="text-[10px] bg-indigo-50 text-indigo-600 px-2 rounded">Apply</button>
               </div>
               <div className="grid grid-cols-2 gap-2">
                 <input type="number" placeholder="X" value={shadowX} onChange={e => setShadowX(Number(e.target.value))} className="border rounded px-1 text-xs" />
                 <input type="number" placeholder="Y" value={shadowY} onChange={e => setShadowY(Number(e.target.value))} className="border rounded px-1 text-xs" />
                 <input type="number" placeholder="Blur" value={shadowBlur} onChange={e => setShadowBlur(Number(e.target.value))} className="border rounded px-1 text-xs" />
                 <input type="number" placeholder="Spread" value={shadowSpread} onChange={e => setShadowSpread(Number(e.target.value))} className="border rounded px-1 text-xs" />
               </div>
               <div className="flex gap-2 items-center">
                  <input type="color" value={shadowColor} onChange={e => setShadowColor(e.target.value)} className="w-6 h-6 p-0 border-none" />
                  <span className="text-[10px] text-gray-400">{shadowColor}</span>
               </div>
             </div>
            
            <div className="grid grid-cols-2 gap-3 border-t pt-2">
              <div>
                <label className="block text-[10px] text-gray-500 font-medium mb-1">Width</label>
                <input 
                  type="text" 
                  value={styles.borderWidth || ''}
                  onChange={(e) => handleStyleChange('borderWidth', e.target.value)}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs" 
                  placeholder="0px"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 font-medium mb-1">Style</label>
                <select 
                  value={styles.borderStyle || 'solid'} 
                  onChange={(e) => handleStyleChange('borderStyle', e.target.value)}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs bg-white"
                >
                  <option value="solid">Solid</option>
                  <option value="dashed">Dashed</option>
                  <option value="dotted">Dotted</option>
                  <option value="double">Double</option>
                  <option value="none">None</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 font-medium mb-1">Color</label>
                <div className="flex gap-1">
                  <input 
                      type="color" 
                      value={styles.borderColor || '#e5e7eb'}
                      onChange={(e) => handleStyleChange('borderColor', e.target.value)}
                      className="h-7 w-7 rounded cursor-pointer border-none p-0" 
                    />
                    <input 
                      type="text" 
                      value={styles.borderColor || ''} 
                      onChange={(e) => handleStyleChange('borderColor', e.target.value)}
                      className="w-full border border-gray-300 rounded px-1 py-1 text-[10px]"
                    />
                </div>
              </div>
            </div>
          </div>
          
          {/* Typography */}
          {selectedElement.type !== 'icon' && selectedElement.type !== 'divider' && selectedElement.type !== 'spacer' && selectedElement.type !== 'progress' && selectedElement.type !== 'map' && selectedElement.type !== 'avatar' && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider border-b pb-1">Typography</h3>
              
              <div>
                <label className="block text-[10px] text-gray-500 font-medium mb-1">Font Family</label>
                <select 
                  value={styles.fontFamily || 'Inter'} 
                  onChange={(e) => handleStyleChange('fontFamily', e.target.value)}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs bg-white"
                >
                  {FONTS.map(f => (
                    <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 font-medium mb-1">Size</label>
                  <input 
                    type="text" 
                    value={styles.fontSize || ''}
                    onChange={(e) => handleStyleChange('fontSize', e.target.value)}
                    className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs" 
                    placeholder="16px"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 font-medium mb-1">Color</label>
                  <div className="flex gap-2 items-center">
                      <input 
                        type="color" 
                        value={styles.color || '#000000'}
                        onChange={(e) => handleStyleChange('color', e.target.value)}
                        className="h-8 w-8 rounded cursor-pointer border-none p-0 overflow-hidden" 
                      />
                      <input 
                        type="text" 
                        value={styles.color || ''}
                        onChange={(e) => handleStyleChange('color', e.target.value)}
                        className="flex-1 border border-gray-300 rounded px-2 py-1.5 text-xs font-mono" 
                      />
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="pt-8 text-center text-[10px] text-gray-400">
            ID: {selectedElement.id}
          </div>

        </div>
      </div>
      
      {/* Modals */}
      {showImagePicker && (
        <ImagePickerModal 
          onSelect={(url) => {
             // If active tab is 'image' background, set bg image
             if (bgType === 'image') {
                 handleImageBackgroundChange(url, gradientStart, gradientEnd, gradientAngle);
             } else {
                 updateElementProps(selectedElement.id, { src: url });
             }
          }} 
          onClose={() => setShowImagePicker(false)} 
        />
      )}
    </>
  );
};