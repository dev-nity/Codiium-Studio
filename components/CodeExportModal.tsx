import React from 'react';
import { BuilderElement } from '../types';

interface CodeExportModalProps {
  root: BuilderElement;
  onClose: () => void;
}

export const CodeExportModal: React.FC<CodeExportModalProps> = ({ root, onClose }) => {
  
  // Helper to convert CamelCase style keys to kebab-case CSS properties
  const camelToKebab = (str: string) => str.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);

  // Recursive function to generate HTML
  const generateHTML = (element: BuilderElement, depth: number = 0): string => {
    // Skip hidden elements in export
    if (element.hidden) return '';

    const indent = '  '.repeat(depth);
    const styleString = Object.entries(element.props.style || {})
      .map(([key, value]) => `${camelToKebab(key)}: ${value}`)
      .join('; ');
    
    const styleAttr = styleString ? ` style="${styleString}"` : '';
    const srcAttr = element.props.src ? ` src="${element.props.src}"` : '';
    const hrefAttr = element.props.href ? ` href="${element.props.href}"` : '';
    const classAttr = element.props.className ? ` class="${element.props.className}"` : '';

    // If it has an href, it's an anchor tag primarily
    const tagName = element.props.href ? 'a' : (element.type === 'heading' ? 'h2' : element.type === 'text' ? 'p' : element.type === 'button' ? 'button' : 'div');

    // Self-closing tags that CANNOT be links in standard HTML structure logic used here for simplicity
    if (element.type === 'image') {
      if (element.props.href) {
         return `${indent}<a href="${element.props.href}"${styleAttr}${classAttr}><img${srcAttr} class="w-full h-full object-cover" /></a>\n`;
      }
      return `${indent}<img${srcAttr}${styleAttr}${classAttr} />\n`;
    }

    if (element.type === 'divider') {
        return `${indent}<hr${styleAttr}${classAttr} />\n`;
    }

    if (element.type === 'icon') {
       if (element.props.href) {
         return `${indent}<a href="${element.props.href}"${styleAttr}${classAttr} class="material-icons">${element.props.text}</a>\n`;
       }
       return `${indent}<span class="material-icons ${element.props.className || ''}"${styleAttr}>${element.props.text}</span>\n`;
    }

    if (element.type === 'map') {
        const address = element.props.src || '1600 Amphitheatre Parkway, Mountain View, CA';
        const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(address)}&t=&z=13&ie=UTF8&iwloc=&output=embed`;
        return `${indent}<div${styleAttr}${classAttr}>\n${indent}  <iframe width="100%" height="100%" src="${embedUrl}" frameborder="0" scrolling="no"></iframe>\n${indent}</div>\n`;
    }

    if (element.type === 'progress') {
        const val = Math.min(100, Math.max(0, element.props.value || 0));
        const color = element.props.style?.color || '#4f46e5';
        // We render a nested div structure for progress
        // Note: element.props.style is applied to wrapper. We need to extract width/color for inner logic manually or assume styles apply to wrapper
        return `${indent}<div${styleAttr}${classAttr} style="overflow: hidden; ${styleString}">\n${indent}  <div style="width: ${val}%; height: 100%; background-color: ${color}; transition: width 0.3s ease;"></div>\n${indent}</div>\n`;
    }

    if (element.type === 'video') {
       let src = element.props.src || "https://www.youtube.com/embed/dQw4w9WgXcQ";
       if(src.includes('watch?v=')) src = src.replace('watch?v=', 'embed/');
       
       const params = [];
       if (element.props.autoplay) params.push('autoplay=1');
       if (element.props.mute) params.push('mute=1');
       if (element.props.loop) {
          const videoId = src.split('/').pop();
          params.push('loop=1');
          if(videoId) params.push(`playlist=${videoId}`);
       }
       if (params.length > 0) src += (src.includes('?') ? '&' : '?') + params.join('&');

       return `${indent}<div${styleAttr}${classAttr}>\n${indent}  <iframe width="100%" height="100%" src="${src}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>\n${indent}</div>\n`;
    }

    // Tags with content
    const tagMap: Record<string, string> = {
      heading: 'h2',
      section: 'section',
      container: 'div',
      frame: 'div',
      row: 'div',
      column: 'div',
      text: 'p',
      button: 'button',
      input: 'input',
      textarea: 'textarea',
      spacer: 'div',
      body: 'div'
    };
    
    // Override tag if href exists
    let actualTag = tagMap[element.type] || 'div';
    if(element.props.href) actualTag = 'a';

    const content = element.props.text || '';

    // Handle input self-closing
    if (element.type === 'input') {
       return `${indent}<input${styleAttr}${classAttr} placeholder="${element.props.placeholder || ''}" />\n`;
    }
    
    // Combine attrs
    const allAttrs = `${hrefAttr}${styleAttr}${classAttr}`;

    if (element.children.length === 0 && !content) {
      return `${indent}<${actualTag}${allAttrs}></${actualTag}>\n`;
    }

    let childrenHTML = '';
    if (element.children.length > 0) {
      childrenHTML = '\n' + element.children.map(child => generateHTML(child, depth + 1)).join('');
    }

    return `${indent}<${actualTag}${allAttrs}>${content}${childrenHTML}${element.children.length > 0 ? indent : ''}</${actualTag}>\n`;
  };

  const bodyContent = generateHTML(root, 2);

  const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Exported Site</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Lato:wght@400;700&family=Montserrat:wght@400;700&family=Open+Sans:wght@400;700&family=Playfair+Display:wght@400;700&family=Roboto:wght@400;700&display=swap" rel="stylesheet">
  <link href="https://fonts.googleapis.com/icon?family=Material+Icons" rel="stylesheet">
  <style>
    body { font-family: 'Inter', sans-serif; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
    @keyframes slideDown { from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
    @keyframes scaleIn { from { transform: scale(0.9); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  </style>
</head>
<body>
${bodyContent}
</body>
</html>`;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl h-[80vh] flex flex-col overflow-hidden animate-fade-in">
        <div className="flex justify-between items-center p-4 border-b bg-gray-50">
          <h2 className="text-lg font-bold text-gray-800">Export Code</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full">
            <span className="material-icons text-gray-600">close</span>
          </button>
        </div>
        
        <div className="flex-1 overflow-auto p-0 bg-[#1e1e1e]">
          <pre className="text-sm font-mono text-gray-100 p-6 leading-relaxed">
            <code>{fullHtml}</code>
          </pre>
        </div>

        <div className="p-4 border-t bg-gray-50 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-200 rounded-lg">
            Close
          </button>
          <button 
            onClick={() => navigator.clipboard.writeText(fullHtml)}
            className="px-4 py-2 bg-indigo-600 text-white font-medium hover:bg-indigo-700 rounded-lg flex items-center gap-2"
          >
            <span className="material-icons text-sm">content_copy</span>
            Copy to Clipboard
          </button>
        </div>
      </div>
    </div>
  );
};