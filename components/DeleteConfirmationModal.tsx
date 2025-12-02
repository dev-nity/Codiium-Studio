import React from 'react';

interface Props {
  projectName: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDeleting?: boolean;
}

export const DeleteConfirmationModal: React.FC<Props> = ({ projectName, onConfirm, onCancel, isDeleting }) => {
  return (
    <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 animate-fade-in" onClick={!isDeleting ? onCancel : undefined}>
      <div 
        className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden transform transition-all scale-100 animate-scale-in" 
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6">
            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mb-4 mx-auto">
                <span className="material-icons text-red-600 text-2xl">delete_forever</span>
            </div>
            <h3 className="text-xl font-bold text-center text-gray-900 mb-2">Delete Project?</h3>
            <p className="text-gray-500 text-center mb-6 text-sm leading-relaxed">
                Are you sure you want to delete <span className="font-bold text-gray-800">"{projectName}"</span>?<br/>
                This action cannot be undone.
            </p>
            
            <div className="flex gap-3">
                <button 
                    onClick={onCancel}
                    disabled={isDeleting}
                    className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                    Cancel
                </button>
                <button 
                    onClick={onConfirm}
                    disabled={isDeleting}
                    className="flex-1 px-4 py-2.5 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                    {isDeleting ? (
                      <>
                        <span className="material-icons animate-spin text-sm">refresh</span>
                        Deleting...
                      </>
                    ) : (
                      'Delete Project'
                    )}
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};