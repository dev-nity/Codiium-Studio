import React, { useState, useEffect } from 'react';
import { useEditorStore } from '../store/editorStore';
import { BuilderElement } from '../types';

interface Props {
  onClose: () => void;
}

// Helper to generate IDs
const generateId = () => Math.random().toString(36).substr(2, 9);

// Convert kebab-case CSS to camelCase
const camelCase = (str: string) => str.replace(/-([a-z])/g, (g) => g[1].toUpperCase());

// Parse inline style string to object
const parseStyle = (styleString: string) => {
  const styles: any = {};
  if (!styleString) return styles;
  
  styleString.split(';').forEach(rule => {
    const [key, value] = rule.split(':');
    if (key && value) {
      styles[camelCase(key.trim())] = value.trim();
    }
  });
  return styles;
};

// Main Parser Function
const domToBuilder = (node: Node): BuilderElement | null => {
  // Handle Text Nodes
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent?.trim();
    if (!text) return null;
    return {
       id: generateId(),
       type: 'text',
       children: [],
       props: { text }
    };
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return null;
  const el = node as HTMLElement;
  const tagName = el.tagName.toLowerCase();
  
  // Skip script/style tags
  if (tagName === 'script' || tagName === 'style') return null;

  const id = generateId();
  const props: any = {};
  
  // Styles
  const styleStr = el.getAttribute('style');
  if (styleStr) props.style = parseStyle(styleStr);
  
  // Class
  if (el.className) props.className = el.className;

  // Determine Component Type
  let type = 'container'; // Default fallback

  if (tagName === 'img') {
    type = 'image';
    props.src = el.getAttribute('src') || '';
    props.alt = el.getAttribute('alt');
  } else if (['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(tagName)) {
    type = 'heading';
    props.text = el.textContent || 'Heading';
    if (!props.style) props.style = {};
    if (tagName === 'h1') props.style.fontSize = '32px';
    if (tagName === 'h2') props.style.fontSize = '24px';
    if (tagName === 'h3') props.style.fontSize = '20px';
    props.style.fontWeight = 'bold';
  } else if (tagName === 'p') {
      // If p contains only text, it's text. If it contains elements, it's a container.
      const hasBlockChildren = Array.from(el.children).some(c => 
        ['div', 'p', 'section', 'ul', 'ol', 'form'].includes(c.tagName.toLowerCase())
      );
      
      if (!hasBlockChildren && el.textContent && el.children.length === 0) {
          type = 'text';
          props.text = el.textContent || '';
      } else {
          type = 'container';
      }
  } else if (tagName === 'button') {
    type = 'button';
    props.text = el.textContent || 'Button';
  } else if (tagName === 'a') {
    props.href = el.getAttribute('href');
    if (el.children.length === 0 && el.textContent) {
        type = 'text'; // Link text
        props.text = el.textContent || 'Link';
        if (!props.style) props.style = {};
        props.style.color = 'blue';
        props.style.textDecoration = 'underline';
    } else {
        type = 'container'; // Link wrapper
    }
  } else if (tagName === 'input') {
    type = 'input';
    props.placeholder = el.getAttribute('placeholder');
    props.type = el.getAttribute('type');
  } else if (tagName === 'textarea') {
    type = 'textarea';
    props.placeholder = el.getAttribute('placeholder');
  } else if (tagName === 'video' || tagName === 'iframe') {
    type = 'video';
    props.src = el.getAttribute('src');
  } else if (tagName === 'i' || (tagName === 'span' && el.classList.contains('material-icons'))) {
     type = 'icon';
     props.text = el.textContent;
  } else if (tagName === 'section') {
      type = 'section';
  } else if (tagName === 'span' || tagName === 'label' || tagName === 'strong' || tagName === 'b' || tagName === 'em' || tagName === 'i') {
     // Inline text elements
     if (el.children.length === 0) {
       type = 'text';
       props.text = el.textContent || '';
       if (tagName === 'strong' || tagName === 'b') {
          if (!props.style) props.style = {};
          props.style.fontWeight = 'bold';
       }
       if (tagName === 'em' || tagName === 'i') {
          if (!props.style) props.style = {};
          props.style.fontStyle = 'italic';
       }
     } else {
       type = 'container';
       if (!props.style) props.style = {};
       props.style.display = 'inline-block';
     }
  } else if (tagName === 'ul' || tagName === 'ol') {
      type = 'container';
      if (!props.style) props.style = {};
      props.style.listStyle = 'none';
      props.style.padding = '0';
  } else if (tagName === 'li') {
      type = 'container';
  } else if (tagName === 'form') {
      type = 'container';
      if (!props.style) props.style = {};
      props.style.display = 'flex';
      props.style.flexDirection = 'column';
      props.style.gap = '10px';
  }

  // Handle flexbox detection from style or class (basic heuristic)
  if (el.style.display === 'flex' || el.className.includes('flex')) {
     if (!props.style) props.style = {};
     props.style.display = 'flex';
  }
  if (el.style.display === 'grid' || el.className.includes('grid')) {
     if (!props.style) props.style = {};
     props.style.display = 'grid';
  }

  // Recursively process children
  const children: BuilderElement[] = [];
  
  // Elements that are typically leaf nodes in our builder
  const leafTypes = ['image', 'video', 'input', 'textarea', 'icon', 'heading', 'text']; 
  
  if (!leafTypes.includes(type)) {
     el.childNodes.forEach(child => {
        const parsed = domToBuilder(child);
        if (parsed) children.push(parsed);
     });
  }
  
  return {
    id,
    type: type as any,
    children,
    props
  };
};

const SAMPLES = [
  {
    name: "Card",
    code: `<div class="max-w-sm rounded overflow-hidden shadow-lg bg-white p-6">
  <img class="w-full h-48 object-cover mb-4 rounded" src="https://images.unsplash.com/photo-1593642632823-8f7856677741?w=800&q=80" alt="Card image">
  <h2 style="font-size: 24px; font-weight: bold; margin-bottom: 8px;">The Coldest Sunset</h2>
  <p style="color: #666; font-size: 14px;">
    Lorem ipsum dolor sit amet, consectetur adipisicing elit. Voluptatibus quia, nulla! Maiores et perferendis eaque, exercitationem praesentium nihil.
  </p>
  <div style="margin-top: 16px;">
    <button style="background-color: #4f46e5; color: white; padding: 8px 16px; border-radius: 4px;">Read More</button>
  </div>
</div>`
  },
  {
    name: "Hero Section",
    code: `<section style="background-color: #111827; color: white; padding: 80px 20px; text-align: center;">
  <h1 style="font-size: 48px; font-weight: 800; margin-bottom: 20px;">Build Faster with AI</h1>
  <p style="font-size: 18px; color: #9ca3af; max-width: 600px; margin: 0 auto 30px auto;">
    Create stunning websites in minutes, not days. Export clean code and deploy anywhere.
  </p>
  <div style="display: flex; justify-content: center; gap: 16px;">
    <button style="background-color: #4f46e5; color: white; padding: 12px 24px; border-radius: 6px; font-weight: bold;">Get Started</button>
    <button style="background-color: transparent; border: 1px solid #374151; color: white; padding: 12px 24px; border-radius: 6px;">Learn More</button>
  </div>
</section>`
  },
  {
    name: "Pricing",
    code: `<div style="display: flex; gap: 20px; flex-wrap: wrap; justify-content: center; padding: 40px;">
  <!-- Basic Plan -->
  <div style="border: 1px solid #e5e7eb; border-radius: 12px; padding: 32px; width: 300px; background: white;">
    <h3 style="font-size: 20px; font-weight: 600;">Basic</h3>
    <div style="font-size: 36px; font-weight: 800; margin: 16px 0;">$9<span style="font-size: 16px; color: #6b7280; font-weight: normal;">/mo</span></div>
    <ul style="list-style: none; padding: 0; margin-bottom: 24px; color: #4b5563;">
      <li style="margin-bottom: 12px;">✓ 5 Projects</li>
      <li style="margin-bottom: 12px;">✓ Basic Analytics</li>
      <li style="margin-bottom: 12px;">✓ 24/7 Support</li>
    </ul>
    <button style="width: 100%; padding: 10px; background-color: #f3f4f6; color: #111; border-radius: 6px; font-weight: 600;">Choose Basic</button>
  </div>
  
  <!-- Pro Plan -->
  <div style="border: 1px solid #4f46e5; border-radius: 12px; padding: 32px; width: 300px; background: #4f46e5; color: white; transform: scale(1.05);">
    <h3 style="font-size: 20px; font-weight: 600;">Pro</h3>
    <div style="font-size: 36px; font-weight: 800; margin: 16px 0;">$29<span style="font-size: 16px; color: #e0e7ff; font-weight: normal;">/mo</span></div>
    <ul style="list-style: none; padding: 0; margin-bottom: 24px; color: #e0e7ff;">
      <li style="margin-bottom: 12px;">✓ Unlimited Projects</li>
      <li style="margin-bottom: 12px;">✓ Advanced Analytics</li>
      <li style="margin-bottom: 12px;">✓ Priority Support</li>
    </ul>
    <button style="width: 100%; padding: 10px; background-color: white; color: #4f46e5; border-radius: 6px; font-weight: 600;">Choose Pro</button>
  </div>
</div>`
  }
];

export const CodeImportModal: React.FC<Props> = ({ onClose }) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'append' | 'replace'>('append');
  const { addCustomElement, replaceElementChildren, activePageId, project } = useEditorStore();

  const handleImport = () => {
    if (!code.trim()) return;
    setError(null);

    try {
        const parser = new DOMParser();
        const doc = parser.parseFromString(code, 'text/html');
        const body = doc.body;

        if (body.childNodes.length === 0) {
            setError("No parseable HTML found.");
            return;
        }

        const activePage = project?.pages.find(p => p.id === activePageId);
        if (!activePage) return;
        
        const elements: BuilderElement[] = [];
        body.childNodes.forEach(node => {
            const element = domToBuilder(node);
            if (element) {
                elements.push(element);
            }
        });

        if (elements.length > 0) {
             if (mode === 'replace') {
                 replaceElementChildren(activePage.rootElement.id, elements);
             } else {
                 elements.forEach(el => addCustomElement(activePage.rootElement.id, el));
             }
             onClose();
        } else {
            setError("Could not convert HTML to Builder Elements. Try simpler HTML.");
        }
    } catch (e) {
        console.error(e);
        setError("Failed to parse HTML.");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-4 animate-fade-in" onClick={onClose}>
      <div 
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-6xl flex flex-col h-[85vh] overflow-hidden" 
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-between items-center p-5 border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
          <div>
            <h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <span className="material-icons text-indigo-600 dark:text-indigo-400">code</span>
              Import & Convert
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Convert HTML/Tailwind code into editable design blocks.</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors">
            <span className="material-icons text-gray-600 dark:text-gray-300">close</span>
          </button>
        </div>
        
        <div className="flex-1 flex min-h-0">
            {/* LEFT COLUMN: EDITOR */}
            <div className="w-1/2 flex flex-col border-r dark:border-gray-700">
                <div className="p-3 bg-gray-100 dark:bg-gray-900 border-b dark:border-gray-700 flex gap-2 overflow-x-auto">
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wide py-1.5 px-2">Samples:</span>
                    {SAMPLES.map(s => (
                        <button 
                          key={s.name}
                          onClick={() => setCode(s.code)}
                          className="px-3 py-1 bg-white dark:bg-gray-800 border dark:border-gray-600 rounded text-xs text-gray-700 dark:text-gray-300 hover:text-indigo-600 hover:border-indigo-500 transition-colors whitespace-nowrap"
                        >
                          {s.name}
                        </button>
                    ))}
                </div>
                <div className="flex-1 relative">
                    <textarea 
                        className="absolute inset-0 w-full h-full p-4 font-mono text-sm bg-[#1e1e1e] text-gray-200 focus:outline-none resize-none"
                        placeholder="<!-- Paste your HTML here -->
<div class='p-4 bg-white rounded shadow'>
  <h1>Hello World</h1>
</div>"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                    />
                </div>
                {error && (
                    <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm border-t border-red-200 dark:border-red-900/50">
                        {error}
                    </div>
                )}
            </div>

            {/* RIGHT COLUMN: PREVIEW */}
            <div className="w-1/2 flex flex-col bg-gray-50 dark:bg-gray-900/50">
                <div className="p-3 border-b dark:border-gray-700 flex justify-between items-center bg-gray-100 dark:bg-gray-900">
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Live Preview</span>
                    <span className="text-[10px] text-gray-400">Visual approximation</span>
                </div>
                <div className="flex-1 p-8 overflow-auto flex items-center justify-center">
                    <div className="w-full bg-transparent">
                        {/* Shadow DOM or simple div for preview. 
                            NOTE: Tailwind CDN is in head, so classes will work if they match. 
                            Styles will work. */}
                        {code.trim() ? (
                             <div dangerouslySetInnerHTML={{ __html: code }} className="reset-tailwind" />
                        ) : (
                            <div className="text-center text-gray-400">
                                <span className="material-icons text-4xl mb-2 opacity-30">preview</span>
                                <p>Preview area</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>

        <div className="p-5 border-t dark:border-gray-700 bg-white dark:bg-gray-900 flex justify-between items-center">
          <div className="flex items-center gap-4">
             <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
                <button 
                  onClick={() => setMode('append')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${mode === 'append' ? 'bg-white dark:bg-gray-700 shadow text-indigo-600 dark:text-indigo-400' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'}`}
                >
                  Append to Page
                </button>
                <button 
                  onClick={() => setMode('replace')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${mode === 'replace' ? 'bg-white dark:bg-gray-700 shadow text-indigo-600 dark:text-indigo-400' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'}`}
                >
                  Replace Page Content
                </button>
             </div>
             <span className="text-[10px] text-gray-400 hidden md:inline-block">
                {mode === 'replace' ? 'Warning: Clears current canvas.' : 'Adds to bottom of canvas.'}
             </span>
          </div>
          <div className="flex gap-3">
            <button 
                onClick={onClose} 
                className="px-5 py-2.5 text-gray-600 dark:text-gray-300 font-medium hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
                Cancel
            </button>
            <button 
                onClick={handleImport}
                disabled={!code.trim()}
                className="px-8 py-2.5 bg-indigo-600 text-white font-bold hover:bg-indigo-700 rounded-lg flex items-center gap-2 transition-transform hover:scale-105 disabled:opacity-50 disabled:scale-100 shadow-lg shadow-indigo-500/30"
            >
                <span className="material-icons text-sm">auto_fix_high</span>
                Convert to Blocks
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
