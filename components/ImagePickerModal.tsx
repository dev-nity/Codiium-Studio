import React from 'react';

const IMAGES = [
  { url: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=800&q=80', label: 'Office' },
  { url: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800&q=80', label: 'Work' },
  { url: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=800&q=80', label: 'Tech' },
  { url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80', label: 'Nature' },
  { url: 'https://images.unsplash.com/photo-1557683316-973673baf926?w=800&q=80', label: 'Gradient' },
  { url: 'https://images.unsplash.com/photo-1557682250-33bd709cbe85?w=800&q=80', label: 'Purple' },
  { url: 'https://images.unsplash.com/photo-1493612276216-ee3925520721?w=800&q=80', label: 'Minimal' },
  { url: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&q=80', label: 'Team' },
  { url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&q=80', label: 'City' },
];

interface Props {
  onSelect: (url: string) => void;
  onClose: () => void;
}

export const ImagePickerModal: React.FC<Props> = ({ onSelect, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[80vh]">
        <div className="p-4 border-b flex justify-between items-center bg-gray-50">
          <h3 className="font-bold text-gray-800">Select Image</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
            <span className="material-icons">close</span>
          </button>
        </div>
        <div className="p-6 overflow-y-auto">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {IMAGES.map((img, i) => (
              <div 
                key={i} 
                onClick={() => { onSelect(img.url); onClose(); }} 
                className="cursor-pointer group relative aspect-video rounded-lg overflow-hidden border hover:border-indigo-500 transition-all shadow-sm hover:shadow-md"
              >
                <img src={img.url} alt={img.label} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
                <span className="absolute bottom-2 left-2 text-white text-xs font-bold drop-shadow-md opacity-0 group-hover:opacity-100 transition-opacity">
                  {img.label}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-6 text-center text-xs text-gray-400">
            Photos provided by Unsplash
          </div>
        </div>
      </div>
    </div>
  );
};