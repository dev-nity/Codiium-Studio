import React, { useState } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { BuilderElement } from '../../types';
import { SectionsModal } from '../../components/SectionsModal';

const COMPONENTS = [
  { type: 'section', label: 'Section', icon: 'view_agenda' },
  { type: 'container', label: 'Container', icon: 'check_box_outline_blank' },
  { type: 'frame', label: 'Frame', icon: 'crop_free' },
  { type: 'row', label: 'Row', icon: 'view_column' },
  { type: 'heading', label: 'Heading', icon: 'title' },
  { type: 'text', label: 'Text', icon: 'notes' },
  { type: 'image', label: 'Image', icon: 'image' },
  { type: 'icon', label: 'Icon', icon: 'star' },
  { type: 'button', label: 'Button', icon: 'smart_button' },
  { type: 'video', label: 'Video', icon: 'play_circle' },
  { type: 'map', label: 'Map', icon: 'map' },
  { type: 'alert', label: 'Alert', icon: 'info' },
  { type: 'badge', label: 'Badge', icon: 'label' },
  { type: 'avatar', label: 'Avatar', icon: 'account_circle' },
  { type: 'divider', label: 'Divider', icon: 'horizontal_rule' },
  { type: 'spacer', label: 'Spacer', icon: 'height' },
  { type: 'progress', label: 'Progress', icon: 'linear_scale' },
  { type: 'input', label: 'Input', icon: 'input' },
  { type: 'textarea', label: 'Textarea', icon: 'article' },
];

const TEMPLATES: { label: string; icon: string; root: BuilderElement }[] = [
  {
    label: 'Navbar Simple',
    icon: 'menu',
    root: {
      id: 'temp_nav_simple',
      type: 'section',
      children: [
        {
          id: 'nav_row',
          type: 'row',
          children: [
            { id: 'logo', type: 'heading', children: [], props: { text: 'Brand', style: { fontSize: '24px', margin: 0, fontWeight: 'bold' } } },
            { 
               id: 'nav_links', 
               type: 'row', 
               children: [
                  { id: 'link1', type: 'text', children: [], props: { text: 'Home', href: '#', style: { color: '#4b5563', cursor: 'pointer', margin: 0 } } },
                  { id: 'link2', type: 'text', children: [], props: { text: 'Features', href: '#', style: { color: '#4b5563', cursor: 'pointer', margin: 0 } } },
                  { id: 'link3', type: 'text', children: [], props: { text: 'Pricing', href: '#', style: { color: '#4b5563', cursor: 'pointer', margin: 0 } } },
               ],
               props: { style: { display: 'flex', gap: '24px', alignItems: 'center', flexWrap: 'wrap' } } 
            }
          ],
          props: { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: '1200px', margin: '0 auto', flexWrap: 'wrap', gap: '20px' } }
        }
      ],
      props: { style: { padding: '16px 24px', borderBottom: '1px solid #f3f4f6', backgroundColor: '#ffffff' } }
    }
  },
  {
    label: 'Navbar Action',
    icon: 'call_to_action',
    root: {
      id: 'temp_nav_action',
      type: 'section',
      children: [
        {
          id: 'nav_row_action',
          type: 'row',
          children: [
            { id: 'logo_a', type: 'heading', children: [], props: { text: 'Startup', style: { fontSize: '24px', margin: 0, fontWeight: 'bold', color: '#4f46e5' } } },
            { 
               id: 'nav_links_a', 
               type: 'row', 
               children: [
                  { id: 'link1a', type: 'text', children: [], props: { text: 'Product', href: '#', style: { color: '#374151', cursor: 'pointer', margin: 0, fontWeight: '500' } } },
                  { id: 'link2a', type: 'text', children: [], props: { text: 'Resources', href: '#', style: { color: '#374151', cursor: 'pointer', margin: 0, fontWeight: '500' } } },
               ],
               props: { style: { display: 'flex', gap: '32px', alignItems: 'center', marginLeft: 'auto', marginRight: '32px', flexWrap: 'wrap' } } 
            },
            { id: 'btn_a', type: 'button', children: [], props: { text: 'Get Started', style: { backgroundColor: '#4f46e5', color: 'white', padding: '10px 20px', borderRadius: '6px', fontSize: '14px', fontWeight: '500' } } }
          ],
          props: { style: { display: 'flex', alignItems: 'center', maxWidth: '1200px', margin: '0 auto', flexWrap: 'wrap', gap: '15px' } }
        }
      ],
      props: { style: { padding: '16px 24px', backgroundColor: '#ffffff', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)' } }
    }
  },
  {
    label: 'Navbar Centered',
    icon: 'space_bar',
    root: {
      id: 'temp_nav_center',
      type: 'section',
      children: [
        {
          id: 'nav_row_center',
          type: 'row',
          children: [
            { id: 'link1c', type: 'text', children: [], props: { text: 'Shop', href: '#', style: { color: '#111', cursor: 'pointer', margin: 0 } } },
            { id: 'link2c', type: 'text', children: [], props: { text: 'About', href: '#', style: { color: '#111', cursor: 'pointer', margin: 0 } } },
            { id: 'logo_c', type: 'heading', children: [], props: { text: 'LOGO', style: { fontSize: '28px', margin: '0 40px', fontWeight: '900', letterSpacing: '2px' } } },
            { id: 'link3c', type: 'text', children: [], props: { text: 'Journal', href: '#', style: { color: '#111', cursor: 'pointer', margin: 0 } } },
            { id: 'link4c', type: 'text', children: [], props: { text: 'Contact', href: '#', style: { color: '#111', cursor: 'pointer', margin: 0 } } },
          ],
          props: { style: { display: 'flex', justifyContent: 'center', alignItems: 'center', maxWidth: '1200px', margin: '0 auto', flexWrap: 'wrap', gap: '15px' } }
        }
      ],
      props: { style: { padding: '24px 24px', borderBottom: '1px solid #e5e7eb', backgroundColor: '#ffffff' } }
    }
  },
  {
    label: 'Hero Section',
    icon: 'web_asset',
    root: {
      id: 'temp_hero',
      type: 'section',
      children: [
        {
          id: 'temp_h1',
          type: 'heading',
          children: [],
          props: { text: 'Welcome to the Future', style: { fontSize: '48px', textAlign: 'center', marginBottom: '20px', maxWidth: '100%' } }
        },
        {
          id: 'temp_p',
          type: 'text',
          children: [],
          props: { text: 'Build stunning websites with AI power.', style: { fontSize: '18px', textAlign: 'center', color: '#666', marginBottom: '30px', maxWidth: '100%' } }
        },
        {
          id: 'temp_btn',
          type: 'button',
          children: [],
          props: { text: 'Get Started', style: { margin: '0 auto', display: 'block', backgroundColor: '#4f46e5', color: 'white', padding: '12px 30px', borderRadius: '8px', fontSize: '16px' } }
        }
      ],
      props: { style: { padding: '80px 20px', backgroundColor: '#f9fafb' } }
    }
  },
  {
    label: 'Pricing Table',
    icon: 'monetization_on',
    root: {
      id: 'temp_pricing',
      type: 'section',
      children: [
        {
          id: 'price_row',
          type: 'row',
          children: [
             { 
               id: 'p_basic', 
               type: 'frame', 
               children: [
                 { id: 'ph1', type: 'heading', children: [], props: { text: 'Basic', style: { fontSize: '24px', textAlign: 'center' }}},
                 { id: 'pp1', type: 'heading', children: [], props: { text: '$9/mo', style: { fontSize: '32px', textAlign: 'center', color: '#4f46e5', margin: '10px 0' }}},
                 { id: 'pb1', type: 'button', children: [], props: { text: 'Select', style: { width: '100%', marginTop: 'auto', backgroundColor: '#e0e7ff', color: '#4f46e5' }}}
               ], 
               props: { style: { flex: '1 1 250px', padding: '30px', border: '1px solid #e5e7eb', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '15px', backgroundColor: 'white' }}
             },
             { 
               id: 'p_pro', 
               type: 'frame', 
               children: [
                 { id: 'ph2', type: 'heading', children: [], props: { text: 'Pro', style: { fontSize: '24px', textAlign: 'center', color: 'white' }}},
                 { id: 'pp2', type: 'heading', children: [], props: { text: '$29/mo', style: { fontSize: '32px', textAlign: 'center', color: 'white', margin: '10px 0' }}},
                 { id: 'pb2', type: 'button', children: [], props: { text: 'Select', style: { width: '100%', marginTop: 'auto', backgroundColor: 'white', color: '#4f46e5' }}}
               ], 
               props: { style: { flex: '1 1 250px', padding: '30px', border: 'none', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '15px', backgroundColor: '#4f46e5', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)', transform: 'scale(1.05)' }}
             },
             { 
               id: 'p_ent', 
               type: 'frame', 
               children: [
                 { id: 'ph3', type: 'heading', children: [], props: { text: 'Enterprise', style: { fontSize: '24px', textAlign: 'center' }}},
                 { id: 'pp3', type: 'heading', children: [], props: { text: 'Custom', style: { fontSize: '32px', textAlign: 'center', color: '#4f46e5', margin: '10px 0' }}},
                 { id: 'pb3', type: 'button', children: [], props: { text: 'Contact', style: { width: '100%', marginTop: 'auto', backgroundColor: '#e0e7ff', color: '#4f46e5' }}}
               ], 
               props: { style: { flex: '1 1 250px', padding: '30px', border: '1px solid #e5e7eb', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '15px', backgroundColor: 'white' }}
             }
          ],
          props: { style: { display: 'flex', gap: '30px', alignItems: 'center', maxWidth: '1000px', margin: '0 auto', flexWrap: 'wrap' } }
        }
      ],
      props: { style: { padding: '80px 20px', backgroundColor: '#f9fafb' } }
    }
  },
  {
    label: 'Feature Grid',
    icon: 'grid_view',
    root: {
      id: 'temp_features',
      type: 'section',
      children: [
        {
          id: 'temp_row',
          type: 'row',
          children: [
             { id: 'f1', type: 'container', children: [{ id: 'fi1', type: 'icon', children: [], props: { text: 'speed', style: { fontSize: '36px', color: '#4f46e5' } } }, { id: 'fh1', type: 'heading', children: [], props: { text: 'Fast', style: { fontSize: '20px' }}}], props: { style: { flex: '1 1 200px', padding: '20px', border: '1px solid #eee', borderRadius: '8px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}},
             { id: 'f2', type: 'container', children: [{ id: 'fi2', type: 'icon', children: [], props: { text: 'security', style: { fontSize: '36px', color: '#4f46e5' } } }, { id: 'fh2', type: 'heading', children: [], props: { text: 'Secure', style: { fontSize: '20px' }}}], props: { style: { flex: '1 1 200px', padding: '20px', border: '1px solid #eee', borderRadius: '8px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}},
             { id: 'f3', type: 'container', children: [{ id: 'fi3', type: 'icon', children: [], props: { text: 'auto_awesome', style: { fontSize: '36px', color: '#4f46e5' } } }, { id: 'fh3', type: 'heading', children: [], props: { text: 'Smart', style: { fontSize: '20px' }}}], props: { style: { flex: '1 1 200px', padding: '20px', border: '1px solid #eee', borderRadius: '8px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}}
          ],
          props: { style: { display: 'flex', gap: '20px', flexWrap: 'wrap' } }
        }
      ],
      props: { style: { padding: '60px 20px' } }
    }
  },
  {
    label: 'FAQ Accordion',
    icon: 'quiz',
    root: {
      id: 'temp_faq',
      type: 'section',
      children: [
        { id: 'faq_h', type: 'heading', children: [], props: { text: 'Frequently Asked Questions', style: { textAlign: 'center', marginBottom: '40px' } } },
        {
          id: 'faq_cont',
          type: 'container',
          children: [
             { id: 'q1', type: 'container', children: [{id:'qh1', type:'text', children:[], props:{text:'How do I start?', style:{fontWeight:'bold', marginBottom:'5px'}}}, {id:'qa1', type:'text', children:[], props:{text:'Just sign up and click create new project.', style:{color:'#666'}}}], props: { style: { marginBottom: '20px', padding: '20px', border: '1px solid #eee', borderRadius: '8px' } } },
             { id: 'q2', type: 'container', children: [{id:'qh2', type:'text', children:[], props:{text:'Is it free?', style:{fontWeight:'bold', marginBottom:'5px'}}}, {id:'qa2', type:'text', children:[], props:{text:'Yes, we have a free tier for everyone.', style:{color:'#666'}}}], props: { style: { marginBottom: '20px', padding: '20px', border: '1px solid #eee', borderRadius: '8px' } } }
          ],
          props: { style: { maxWidth: '800px', margin: '0 auto' } }
        }
      ],
      props: { style: { padding: '80px 20px' } }
    }
  },
  {
    label: 'Contact Form',
    icon: 'contact_mail',
    root: {
      id: 'temp_contact',
      type: 'section',
      children: [
        {
          id: 'contact_row',
          type: 'row',
          children: [
             { id: 'c_info', type: 'container', children: [{id:'ch1', type:'heading', children:[], props:{text:'Get in Touch'}}, {id:'cp1', type:'text', children:[], props:{text:'We would love to hear from you.', style:{color:'#666', marginTop:'10px'}}}], props: { style: { flex: '1', padding: '20px' } } },
             { 
               id: 'c_form', 
               type: 'frame', 
               children: [
                 { id: 'in_name', type: 'input', children: [], props: { placeholder: 'Your Name', style: { width: '100%', marginBottom: '15px', padding: '10px', border: '1px solid #ccc', borderRadius: '4px' } } },
                 { id: 'in_email', type: 'input', children: [], props: { placeholder: 'Your Email', style: { width: '100%', marginBottom: '15px', padding: '10px', border: '1px solid #ccc', borderRadius: '4px' } } },
                 { id: 'in_msg', type: 'textarea', children: [], props: { placeholder: 'Message...', style: { width: '100%', marginBottom: '15px', padding: '10px', border: '1px solid #ccc', borderRadius: '4px', minHeight: '100px' } } },
                 { id: 'btn_send', type: 'button', children: [], props: { text: 'Send Message', style: { width: '100%', backgroundColor: '#4f46e5', color: 'white', padding: '10px', borderRadius: '4px' } } }
               ], 
               props: { style: { flex: '1', padding: '30px', backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' } } 
             }
          ],
          props: { style: { display: 'flex', gap: '40px', maxWidth: '1000px', margin: '0 auto', flexWrap: 'wrap' } }
        }
      ],
      props: { style: { padding: '80px 20px', backgroundColor: '#f3f4f6' } }
    }
  },
  {
    label: 'Testimonials',
    icon: 'format_quote',
    root: {
      id: 'temp_testimonials',
      type: 'section',
      children: [
        { id: 'th', type: 'heading', children: [], props: { text: 'What people say', style: { textAlign: 'center', marginBottom: '40px' } } },
        {
          id: 'test_row',
          type: 'row',
          children: [
             { id: 't1', type: 'frame', children: [{id:'tt1', type:'text', children:[], props:{text:'"This is amazing!"', style:{fontStyle:'italic', marginBottom:'10px'}}}, {id:'ta1', type:'text', children:[], props:{text:'- User A', style:{fontWeight:'bold'}}}], props: { style: { flex: '1 1 300px', padding: '20px', border: '1px solid #eee', borderRadius: '8px', backgroundColor: 'white' } } },
             { id: 't2', type: 'frame', children: [{id:'tt2', type:'text', children:[], props:{text:'"Great workflow."', style:{fontStyle:'italic', marginBottom:'10px'}}}, {id:'ta2', type:'text', children:[], props:{text:'- User B', style:{fontWeight:'bold'}}}], props: { style: { flex: '1 1 300px', padding: '20px', border: '1px solid #eee', borderRadius: '8px', backgroundColor: 'white' } } }
          ],
          props: { style: { display: 'flex', gap: '20px', maxWidth: '1000px', margin: '0 auto', flexWrap: 'wrap' } }
        }
      ],
      props: { style: { padding: '80px 20px', backgroundColor: '#fff' } }
    }
  }
];

// Helper to determine drop position
type DropPosition = 'top' | 'bottom' | 'inside';

const LayerItem = ({ element, depth, selectedId, onSelect, onToggle, parentId, index, onDropItem }: any) => {
    const isSelected = selectedId === element.id;
    const hasChildren = element.children && element.children.length > 0;
    const [expanded, setExpanded] = useState(true);
    const [dragOverPos, setDragOverPos] = useState<DropPosition | null>(null);

    const handleExpand = (e: React.MouseEvent) => {
        e.stopPropagation();
        setExpanded(!expanded);
    };

    const handleDragStart = (e: React.DragEvent) => {
      e.stopPropagation();
      e.dataTransfer.setData('layerId', element.id);
      e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragOver = (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const y = e.clientY - rect.top;
      const height = rect.height;
      
      // Basic zones: 
      // Top 25% -> Insert Before
      // Bottom 25% -> Insert After
      // Middle 50% -> Insert Inside (if container)
      
      let pos: DropPosition = 'inside';
      const isContainer = ['section', 'container', 'frame', 'row', 'column', 'body'].includes(element.type);

      if (y < height * 0.25) pos = 'top';
      else if (y > height * 0.75) pos = 'bottom';
      else if (!isContainer) pos = 'bottom'; // If not container, default to bottom for middle hover

      setDragOverPos(pos);
    };

    const handleDragLeave = () => {
      setDragOverPos(null);
    };

    const handleDrop = (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const draggedId = e.dataTransfer.getData('layerId');
      if (draggedId && draggedId !== element.id) {
         // Determine target parent and index based on drop pos
         let targetParentId = parentId;
         let targetIndex = index;

         if (dragOverPos === 'top') {
            // Insert before current element (same parent)
            targetIndex = index; 
         } else if (dragOverPos === 'bottom') {
            // Insert after current element (same parent)
            targetIndex = index + 1;
         } else if (dragOverPos === 'inside') {
            // Insert inside this element
            targetParentId = element.id;
            targetIndex = element.children ? element.children.length : 0;
         }

         onDropItem(draggedId, targetParentId, targetIndex);
      }
      setDragOverPos(null);
    };

    return (
        <div>
            <div 
                className={`flex items-center gap-2 py-1 px-2 cursor-pointer text-xs hover:bg-gray-100 relative ${isSelected ? 'bg-indigo-50 text-indigo-700' : 'text-gray-700'} border-l-2 ${dragOverPos === 'inside' ? 'border-indigo-500 bg-indigo-50' : 'border-transparent'}`}
                style={{ paddingLeft: `${depth * 12 + 8}px` }}
                onClick={() => onSelect(element.id)}
                draggable={element.id !== 'root'}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
            >
                {/* Drop Indicators */}
                {dragOverPos === 'top' && <div className="absolute top-0 left-0 right-0 h-0.5 bg-indigo-500 z-10 pointer-events-none"></div>}
                {dragOverPos === 'bottom' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500 z-10 pointer-events-none"></div>}

                {hasChildren ? (
                    <button onClick={handleExpand} className="p-0.5 rounded hover:bg-gray-200">
                        <span className="material-icons text-[10px] text-gray-400">{expanded ? 'expand_more' : 'chevron_right'}</span>
                    </button>
                ) : (
                    <span className="w-3"></span>
                )}
                
                <span className="material-icons text-[12px] text-gray-400">
                   {element.type === 'section' ? 'view_agenda' : 
                    element.type === 'container' ? 'check_box_outline_blank' :
                    element.type === 'text' ? 'notes' : 
                    element.type === 'image' ? 'image' : 
                    element.type === 'button' ? 'smart_button' : 'widgets'}
                </span>
                <span className="truncate flex-1 select-none">{element.type} {element.props.text ? `- ${element.props.text.substring(0, 10)}...` : ''}</span>
                
                <div className="flex opacity-0 group-hover:opacity-100">
                    <button onClick={(e) => { e.stopPropagation(); onToggle(element.id, 'lock'); }} className={`p-0.5 ${element.locked ? 'text-gray-800' : 'text-gray-300'}`}>
                        <span className="material-icons text-[10px]">{element.locked ? 'lock' : 'lock_open'}</span>
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); onToggle(element.id, 'hide'); }} className={`p-0.5 ${element.hidden ? 'text-gray-400' : 'text-gray-300'}`}>
                        <span className="material-icons text-[10px]">{element.hidden ? 'visibility_off' : 'visibility'}</span>
                    </button>
                </div>
            </div>
            {hasChildren && expanded && (
                <div>
                    {element.children.map((child: any, idx: number) => (
                        <LayerItem 
                          key={child.id} 
                          element={child} 
                          depth={depth + 1} 
                          selectedId={selectedId} 
                          onSelect={onSelect} 
                          onToggle={onToggle}
                          parentId={element.id}
                          index={idx}
                          onDropItem={onDropItem}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export const LeftSidebar: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'add' | 'layers'>('add');
  const { 
      project, activePageId, 
      selectElement, selectedElementId, 
      toggleLock, toggleVisibility,
      addCustomElement,
      addPage, deletePage, setActivePage,
      reorderElement
  } = useEditorStore();

  const [showSectionModal, setShowSectionModal] = useState(false);

  const activePage = project?.pages.find(p => p.id === activePageId);

  const handleDragStart = (e: React.DragEvent, type: string) => {
    e.dataTransfer.setData('componentType', type);
  };

  const handleToggle = (id: string, type: 'lock' | 'hide') => {
      if (type === 'lock') toggleLock(id);
      else toggleVisibility(id);
  };
  
  const handleAddTemplate = (root: BuilderElement) => {
     if(activePage) {
         // Generate new IDs
         const cloneWithNewIds = (node: BuilderElement): BuilderElement => ({
             ...node,
             id: Math.random().toString(36).substr(2, 9),
             children: node.children.map(cloneWithNewIds)
         });
         
         addCustomElement(activePage.rootElement.id, cloneWithNewIds(root));
     }
  };

  // Page management
  const [newPageName, setNewPageName] = useState('');
  const [isAddingPage, setIsAddingPage] = useState(false);

  const handleAddPage = () => {
      if (newPageName.trim()) {
          addPage(newPageName.trim());
          setNewPageName('');
          setIsAddingPage(false);
      }
  };

  return (
    <div className="w-64 bg-white border-r flex flex-col shrink-0 h-full">
      {/* Tabs */}
      <div className="flex border-b">
        <button 
          onClick={() => setActiveTab('add')}
          className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'add' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
        >
          Add
        </button>
        <button 
          onClick={() => setActiveTab('layers')}
          className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'layers' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
        >
          Layers
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {activeTab === 'add' && (
          <div className="p-4 space-y-6">
            
            {/* Pages Section */}
            <div>
               <div className="flex justify-between items-center mb-2">
                   <h3 className="text-xs font-bold text-gray-500 uppercase">Pages</h3>
                   <button onClick={() => setIsAddingPage(true)} className="text-gray-400 hover:text-indigo-600">
                       <span className="material-icons text-sm">add</span>
                   </button>
               </div>
               
               {isAddingPage && (
                   <div className="flex gap-1 mb-2">
                       <input 
                         autoFocus
                         className="flex-1 border rounded px-1 py-0.5 text-xs" 
                         value={newPageName} 
                         onChange={e => setNewPageName(e.target.value)}
                         onKeyDown={e => e.key === 'Enter' && handleAddPage()}
                         placeholder="Page Name"
                       />
                       <button onClick={handleAddPage} className="text-indigo-600"><span className="material-icons text-sm">check</span></button>
                       <button onClick={() => setIsAddingPage(false)} className="text-gray-400"><span className="material-icons text-sm">close</span></button>
                   </div>
               )}

               <div className="space-y-1">
                   {project?.pages.map(page => (
                       <div 
                         key={page.id} 
                         onClick={() => setActivePage(page.id)}
                         className={`flex justify-between items-center px-2 py-1.5 rounded cursor-pointer text-sm group ${page.id === activePageId ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-gray-700 hover:bg-gray-50'}`}
                       >
                           <div className="flex items-center gap-2">
                               <span className="material-icons text-xs text-gray-400">article</span>
                               <span>{page.name}</span>
                           </div>
                           {project.pages.length > 1 && (
                               <button 
                                 onClick={(e) => { e.stopPropagation(); deletePage(page.id); }}
                                 className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500"
                               >
                                   <span className="material-icons text-xs">delete</span>
                               </button>
                           )}
                       </div>
                   ))}
               </div>
            </div>

            <hr className="border-gray-100" />

            {/* Components Grid */}
            <div>
              <h3 className="text-xs font-bold text-gray-500 uppercase mb-3">Components</h3>
              <div className="grid grid-cols-2 gap-2">
                {COMPONENTS.map(comp => (
                  <div
                    key={comp.type}
                    draggable
                    onDragStart={(e) => handleDragStart(e, comp.type)}
                    className="flex flex-col items-center justify-center p-3 border border-gray-200 rounded-lg cursor-grab hover:border-indigo-500 hover:shadow-sm transition-all bg-white"
                  >
                    <span className="material-icons text-gray-500 mb-1">{comp.icon}</span>
                    <span className="text-[10px] text-gray-600 font-medium">{comp.label}</span>
                  </div>
                ))}
              </div>
            </div>
            
            <hr className="border-gray-100" />
            
            {/* Templates */}
            <div>
               <h3 className="text-xs font-bold text-gray-500 uppercase mb-3">Sections</h3>
               <button 
                 onClick={() => setShowSectionModal(true)}
                 className="w-full py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded text-xs font-medium hover:bg-indigo-100 flex items-center justify-center gap-2"
               >
                 <span className="material-icons text-sm">library_add</span>
                 Browse Library
               </button>
            </div>
          </div>
        )}

        {activeTab === 'layers' && activePage && (
          <div className="py-2">
            {/* We don't render root itself as draggable usually, just its children if we want, 
                but here we render root as the container and recurse */}
            <LayerItem 
                element={activePage.rootElement} 
                depth={0} 
                selectedId={selectedElementId} 
                onSelect={selectElement} 
                onToggle={handleToggle}
                parentId={null} // Root has no parent ID in this context
                index={0}
                onDropItem={reorderElement}
            />
          </div>
        )}
      </div>

      {showSectionModal && (
        <SectionsModal 
          templates={TEMPLATES} 
          onSelect={handleAddTemplate} 
          onClose={() => setShowSectionModal(false)} 
        />
      )}
    </div>
  );
};