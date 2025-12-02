import React from 'react';

interface Props {
  onClose: () => void;
}

export const ShortcutsModal: React.FC<Props> = ({ onClose }) => {
  const shortcuts = [
    { keys: ['Ctrl', 'Z'], desc: 'Undo' },
    { keys: ['Ctrl', 'Shift', 'Z'], desc: 'Redo' },
    { keys: ['Ctrl', 'Y'], desc: 'Redo (Win)' },
    { keys: ['Delete'], desc: 'Delete Element' },
    { keys: ['Backspace'], desc: 'Delete Element' },
  ];

  return (
    <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 animate-fade-in" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="p-4 border-b flex justify-between items-center bg-gray-50">
          <h3 className="font-bold text-gray-800">Keyboard Shortcuts</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
            <span className="material-icons">close</span>
          </button>
        </div>
        <div className="p-2">
          {shortcuts.map((s, i) => (
            <div key={i} className="flex justify-between items-center p-3 border-b last:border-0 hover:bg-gray-50">
              <span className="text-sm text-gray-600 font-medium">{s.desc}</span>
              <div className="flex gap-1">
                {s.keys.map(k => (
                  <kbd key={k} className="px-2 py-1 bg-gray-100 border border-gray-300 rounded text-xs text-gray-500 font-sans min-w-[24px] text-center">
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};