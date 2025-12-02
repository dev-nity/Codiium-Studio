import React from 'react';
import { BuilderElement } from '../types';

interface RendererProps {
  element: BuilderElement;
}

export const SiteRenderer: React.FC<RendererProps> = ({ element }) => {
  // Determine styles
  const style: React.CSSProperties = {
    ...element.props.style,
    position: element.props.style?.position || 'relative',
    boxSizing: 'border-box',
    maxWidth: '100%',
  };

  const commonProps = {
    id: element.id,
    style: style,
    className: element.props.className || '',
  };

  // 1. Handling different Element Types
  if (element.hidden) return null;

  if (element.type === 'image') {
    if (element.props.href) {
       return (
         <a href={element.props.href} {...commonProps} style={{...style, display: 'block'}}>
           <img src={element.props.src} alt="content" style={{width: '100%', height: '100%', objectFit: 'cover'}} />
         </a>
       );
    }
    return <img src={element.props.src} alt="content" {...commonProps} />;
  }

  if (element.type === 'text') {
      if (element.props.href) {
          return <a href={element.props.href} {...commonProps}>{element.props.text}</a>;
      }
      return <p {...commonProps}>{element.props.text}</p>;
  }

  if (element.type === 'heading') return <h2 {...commonProps}>{element.props.text}</h2>;
  
  if (element.type === 'button') {
      if (element.props.href) {
          // Render as anchor if link exists, but keep button styling logic if needed
          return <a href={element.props.href} {...commonProps} style={{...style, display: 'inline-block', textAlign: 'center'}}>{element.props.text}</a>;
      }
      return <button {...commonProps}>{element.props.text}</button>;
  }

  if (element.type === 'icon') {
      if (element.props.href) {
          return <a href={element.props.href} {...commonProps} className={`material-icons ${element.props.className || ''}`}>{element.props.text}</a>;
      }
      return <span {...commonProps} className={`material-icons ${element.props.className || ''}`}>{element.props.text}</span>;
  }

  if (element.type === 'input') return <input {...commonProps} placeholder={element.props.placeholder} />;
  if (element.type === 'textarea') return <textarea {...commonProps} placeholder={element.props.placeholder} />;
  if (element.type === 'divider') return <hr {...commonProps} style={{ ...style, borderTopWidth: element.props.style?.height || '1px', height: '0' }} />;
  if (element.type === 'spacer') return <div {...commonProps} />;

  if (element.type === 'map') {
      const address = element.props.src || 'San Francisco, CA';
      const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(address)}&t=&z=13&ie=UTF8&iwloc=&output=embed`;
      return (
          <div {...commonProps} style={{...style, overflow: 'hidden'}}>
              <iframe width="100%" height="100%" src={embedUrl} frameBorder="0" scrolling="no" style={{border:0}}></iframe>
          </div>
      );
  }

  if (element.type === 'progress') {
      const val = Math.min(100, Math.max(0, element.props.value || 0));
      return (
          <div {...commonProps} style={{...style, overflow: 'hidden'}}>
              <div style={{ width: `${val}%`, height: '100%', backgroundColor: element.props.style?.color || '#4f46e5', transition: 'width 0.3s ease' }}></div>
          </div>
      );
  }

  if (element.type === 'video') {
     let src = element.props.src || "https://www.youtube.com/embed/dQw4w9WgXcQ";
     if(src.includes('watch?v=')) src = src.replace('watch?v=', 'embed/');
     return (
       <div {...commonProps}>
          <iframe width="100%" height="100%" src={src} title="Video" frameBorder="0" allowFullScreen style={{border:0}}></iframe>
       </div>
     );
  }

  // Containers (Section, Frame, etc)
  return (
    <div {...commonProps}>
      {element.children.map(child => (
        <SiteRenderer key={child.id} element={child} />
      ))}
    </div>
  );
};