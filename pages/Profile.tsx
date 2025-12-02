import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useEditorStore } from '../store/editorStore';
import { ImagePickerModal } from '../components/ImagePickerModal';

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, updateUserProfile, isLoading, isOfflineMode, theme, setTheme } = useEditorStore();
  
  const [name, setName] = useState('');
  const [photo, setPhoto] = useState('');
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [message, setMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);
  const [activeTab, setActiveTab] = useState<'profile' | 'settings'>('profile');

  useEffect(() => {
    if (user) {
        setName(user.displayName || '');
        setPhoto(user.photoURL || '');
    } else {
        navigate('/login');
    }
  }, [user, navigate]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
        await updateUserProfile(name, photo);
        setMessage({ type: 'success', text: 'Profile updated successfully!' });
        setTimeout(() => setMessage(null), 3000);
    } catch (err) {
        setMessage({ type: 'error', text: 'Failed to update profile.' });
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[var(--bg-color)] flex flex-col transition-colors duration-200">
      {/* Navbar */}
      <nav className="bg-theme-card border-b dark:border-gray-700 px-8 py-4 flex justify-between items-center shrink-0">
        <Link to="/dashboard" className="flex items-center gap-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors">
            <span className="material-icons">arrow_back</span>
            <span className="font-bold text-xl text-gray-900 dark:text-white">Dashboard</span>
        </Link>
        <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900 overflow-hidden border border-indigo-200 dark:border-indigo-700">
               {user.photoURL ? (
                 <img src={user.photoURL} alt="Avatar" className="w-full h-full object-cover" />
               ) : (
                 <div className="w-full h-full flex items-center justify-center text-indigo-700 dark:text-indigo-300 font-bold">{user.displayName?.[0] || user.email?.[0]?.toUpperCase() || 'U'}</div>
               )}
            </div>
            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{user.displayName || user.email}</span>
        </div>
      </nav>

      <main className="flex-1 max-w-4xl mx-auto w-full p-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">Account Settings</h1>
        
        <div className="flex flex-col md:flex-row gap-8">
            {/* Sidebar */}
            <div className="w-full md:w-64 shrink-0">
                <div className="bg-theme-card rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                    <button 
                        onClick={() => setActiveTab('profile')}
                        className={`w-full text-left px-4 py-3 text-sm font-medium border-l-4 transition-colors ${activeTab === 'profile' ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300' : 'border-transparent text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                    >
                        Public Profile
                    </button>
                    <button 
                        onClick={() => setActiveTab('settings')}
                        className={`w-full text-left px-4 py-3 text-sm font-medium border-l-4 transition-colors ${activeTab === 'settings' ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300' : 'border-transparent text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                    >
                        General Settings
                    </button>
                </div>
                
                {isOfflineMode && (
                    <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl text-amber-800 dark:text-amber-200 text-xs">
                        <span className="font-bold block mb-1">Offline Mode Active</span>
                        Changes made here will be saved locally in your browser.
                    </div>
                )}
            </div>

            {/* Content */}
            <div className="flex-1">
                {activeTab === 'profile' && (
                    <div className="bg-theme-card rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-8 animate-fade-in">
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6 border-b dark:border-gray-700 pb-2">Profile Details</h2>
                        
                        {message && (
                            <div className={`mb-6 p-3 rounded-lg text-sm font-medium flex items-center gap-2 ${message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                                <span className="material-icons text-sm">{message.type === 'success' ? 'check_circle' : 'error'}</span>
                                {message.text}
                            </div>
                        )}

                        <form onSubmit={handleSave} className="space-y-6">
                            {/* Avatar Section */}
                            <div className="flex items-center gap-6">
                                <div className="w-24 h-24 rounded-full bg-gray-100 dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 overflow-hidden shrink-0 group relative">
                                    {photo ? (
                                        <img src={photo} alt="Preview" className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-gray-400 dark:text-gray-500">
                                            <span className="material-icons text-4xl">person</span>
                                        </div>
                                    )}
                                </div>
                                <div className="flex-1">
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Profile Photo</label>
                                    <div className="flex gap-2">
                                        <input 
                                            type="text" 
                                            value={photo} 
                                            onChange={(e) => setPhoto(e.target.value)}
                                            placeholder="https://example.com/avatar.jpg"
                                            className="flex-1 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                        />
                                        <button 
                                            type="button"
                                            onClick={() => setShowImagePicker(true)}
                                            className="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 border border-gray-300 dark:border-gray-600 rounded-lg px-3 text-gray-600 dark:text-gray-300 font-medium text-sm flex items-center gap-1"
                                        >
                                            <span className="material-icons text-sm">image</span>
                                            Pick
                                        </button>
                                    </div>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Paste a URL or pick from our gallery.</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Display Name</label>
                                    <input 
                                        type="text" 
                                        value={name} 
                                        onChange={(e) => setName(e.target.value)}
                                        className="w-full border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                        placeholder="Your Name"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email Address</label>
                                    <input 
                                        type="email" 
                                        value={user.email} 
                                        disabled
                                        className="w-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 rounded-lg px-3 py-2 text-sm text-gray-500 dark:text-gray-500 cursor-not-allowed"
                                    />
                                </div>
                            </div>

                            <div className="pt-4 border-t dark:border-gray-700 flex justify-end">
                                <button 
                                    type="submit"
                                    disabled={isLoading}
                                    className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2"
                                >
                                    {isLoading && <span className="material-icons animate-spin text-sm">refresh</span>}
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {activeTab === 'settings' && (
                     <div className="bg-theme-card rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-8 animate-fade-in">
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6 border-b dark:border-gray-700 pb-2">General Settings</h2>
                        
                        <div className="space-y-6">
                            {/* Theme Settings */}
                            <div>
                                <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-3">Theme Preferences</h3>
                                <div className="grid grid-cols-3 gap-3">
                                    {[
                                        { id: 'light', label: 'Light', icon: 'light_mode' },
                                        { id: 'dark', label: 'Dark', icon: 'dark_mode' },
                                        { id: 'system', label: 'System', icon: 'settings_brightness' },
                                    ].map((option) => (
                                        <button
                                            key={option.id}
                                            onClick={() => setTheme(option.id as any)}
                                            className={`flex flex-col items-center justify-center p-3 rounded-lg border-2 transition-all ${theme === option.id ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300' : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400'}`}
                                        >
                                            <span className="material-icons mb-1">{option.icon}</span>
                                            <span className="text-xs font-medium">{option.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="pt-6 border-t dark:border-gray-700">
                                <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Editor Preferences</h3>
                                <label className="flex items-center gap-3 p-3 border dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer">
                                    <input type="checkbox" className="rounded text-indigo-600 focus:ring-indigo-500 dark:bg-gray-800" defaultChecked />
                                    <div>
                                        <div className="text-sm font-medium text-gray-700 dark:text-gray-200">Auto-save projects</div>
                                        <div className="text-xs text-gray-500 dark:text-gray-400">Automatically save your work every few seconds.</div>
                                    </div>
                                </label>
                            </div>

                            <div className="pt-6 border-t dark:border-gray-700">
                                <h3 className="text-sm font-medium text-red-600 mb-2">Danger Zone</h3>
                                <div className="border border-red-200 dark:border-red-900/30 bg-red-50 dark:bg-red-900/10 rounded-lg p-4 flex justify-between items-center">
                                    <div>
                                        <div className="text-sm font-bold text-red-800 dark:text-red-400">Delete Account</div>
                                        <div className="text-xs text-red-600 dark:text-red-500">Permanently remove your account and all projects.</div>
                                    </div>
                                    <button disabled className="px-3 py-1.5 bg-white dark:bg-gray-800 border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 text-sm font-medium rounded hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50 disabled:cursor-not-allowed">
                                        Delete
                                    </button>
                                </div>
                            </div>
                        </div>
                     </div>
                )}
            </div>
        </div>

        {/* Image Picker Modal */}
        {showImagePicker && (
            <ImagePickerModal 
                onSelect={(url) => setPhoto(url)} 
                onClose={() => setShowImagePicker(false)} 
            />
        )}
      </main>
    </div>
  );
};