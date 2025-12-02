import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { Project } from '../types';
import { SiteRenderer } from '../components/SiteRenderer';
import { LOGO_SRC } from '../constants';

export const LiveSite: React.FC = () => {
  const { projectId } = useParams();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProject = async () => {
      if (!projectId) return;
      try {
        // Try to fetch from Firestore first
        const docRef = doc(db, 'projects', projectId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          setProject(docSnap.data() as Project);
        } else {
          // Fallback to local storage for guests/offline
          const localKeys = Object.keys(localStorage);
          let found = false;
          for (const key of localKeys) {
             if (key.startsWith('codiium_projects_')) {
                 const projects = JSON.parse(localStorage.getItem(key) || '[]');
                 const p = projects.find((p: any) => p.id === projectId);
                 if (p) {
                     setProject(p);
                     found = true;
                     break;
                 }
             }
          }
          if (!found) setError('Site not found or not published.');
        }
      } catch (err) {
        console.error(err);
        setError('Error loading site.');
      } finally {
        setLoading(false);
      }
    };

    fetchProject();
  }, [projectId]);

  // Handle Metadata (Title/Favicon)
  useEffect(() => {
    if (project) {
        const homePage = project.pages[0];
        document.title = homePage.meta?.title || project.name;
    }
    return () => {
        document.title = "Codiium Builder"; // Reset
    };
  }, [project]);

  // Base URL for returning to the builder
  const appBaseUrl = window.location.href.split('#')[0];

  if (loading) return (
      <div className="min-h-screen flex items-center justify-center bg-white">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
  );

  if (error || !project) return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-center p-4">
          <span className="material-icons text-4xl text-gray-400 mb-4">link_off</span>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">404 - Site Not Found</h1>
          <p className="text-gray-500 mb-6">The website you are looking for does not exist or has been removed.</p>
          <a href={appBaseUrl} className="text-indigo-600 hover:underline font-medium">Go to Codiium</a>
      </div>
  );

  const homePage = project.pages[0]; 

  return (
    <div className="min-h-screen bg-white">
       <SiteRenderer element={homePage.rootElement} />
       
       {/* Branding Badge */}
       <div className="fixed bottom-4 right-4 z-50">
           <a href={appBaseUrl} target="_blank" rel="noopener noreferrer" className="bg-white/90 backdrop-blur shadow-lg border border-gray-100 rounded-full px-3 py-1.5 flex items-center gap-2 transition-transform hover:scale-105">
               <img src={LOGO_SRC} alt="Logo" className="w-4 h-4 theme-logo" />
               <span className="text-[10px] font-bold text-gray-800 uppercase tracking-wide">Made with Codiium</span>
           </a>
       </div>
    </div>
  );
};