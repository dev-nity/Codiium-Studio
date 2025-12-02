import React from 'react';
import { create } from 'zustand';
import { BuilderElement, Page, Project, ElementProps, User, AlignmentGuide } from '../types';
import { db, auth } from '../services/firebase';
import { collection, doc, setDoc, getDoc, getDocs, query, where, deleteDoc, Timestamp, writeBatch } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';

// Helper to generate IDs
const generateId = () => Math.random().toString(36).substr(2, 9);

interface HistoryState {
  past: Project[];
  future: Project[];
}

interface EditorState {
  // User & Auth
  user: User | null;
  setUser: (user: User | null) => void;
  isLoading: boolean;
  isSaving: boolean; // Distinct from isLoading for background saves
  isOfflineMode: boolean;

  // App Settings
  theme: 'light' | 'dark' | 'system';
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  showDeviceFrames: boolean;
  setShowDeviceFrames: (show: boolean) => void;

  // Project Data
  projectsList: Project[]; 
  project: Project | null;
  
  // Editor State
  activePageId: string;
  selectedElementId: string | null; 
  multiSelectedIds: string[]; 
  hoveredElementId: string | null;
  canvasMode: 'desktop' | 'tablet' | 'mobile';
  isPreviewMode: boolean;
  zoom: number;
  canvasOffset: { x: number; y: number }; // NEW
  history: HistoryState;
  alignmentGuides: AlignmentGuide[];
  
  // Tools & Clipboard
  activeTool: 'select' | 'frame';
  clipboard: BuilderElement | null;

  // Actions
  loadProject: (projectId: string) => Promise<void>;
  fetchUserProjects: () => Promise<void>;
  createNewProject: (name: string, templateRoot?: BuilderElement) => Promise<string>;
  duplicateProject: (projectId: string) => Promise<void>;
  saveProject: () => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;
  updateProjectName: (name: string) => void;
  
  // User Actions
  updateUserProfile: (displayName: string, photoURL: string) => Promise<void>;
  
  // Editor UI Actions
  selectElement: (id: string | null, multi?: boolean) => void;
  hoverElement: (id: string | null) => void;
  setCanvasMode: (mode: 'desktop' | 'tablet' | 'mobile') => void;
  togglePreview: () => void;
  setActiveTool: (tool: 'select' | 'frame') => void;
  setZoom: (zoom: number) => void;
  setCanvasOffset: (offset: { x: number; y: number }) => void; // NEW
  setAlignmentGuides: (guides: AlignmentGuide[]) => void;
  
  // Page Management
  addPage: (name: string) => void;
  deletePage: (id: string) => void;
  setActivePage: (id: string) => void;
  updatePageMeta: (id: string, meta: { name: string, slug?: string, title?: string, description?: string }) => void;

  // Manipulation 
  addElement: (parentId: string, type: string) => void;
  addCustomElement: (parentId: string, element: BuilderElement) => void;
  replaceElementChildren: (parentId: string, children: BuilderElement[]) => void; // New Action
  updateElementProps: (id: string, props: Partial<ElementProps>) => void;
  deleteElement: (id: string) => void;
  duplicateElement: (id: string) => void;
  moveElement: (id: string, direction: 'up' | 'down') => void;
  reorderElement: (elementId: string, newParentId: string, index: number) => void; // New Action
  selectParent: (id: string) => void;
  
  // Layer Management
  toggleLock: (id: string) => void;
  toggleVisibility: (id: string) => void;
  
  // Advanced Manipulation
  groupSelectedElements: () => void;
  alignSelectedElements: (type: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => void;
  toggleAutoLayout: (id: string) => void;

  // Clipboard
  copyElement: (id: string) => void;
  pasteElement: (parentId: string) => void;
  
  // History Actions
  undo: () => void;
  redo: () => void;
}

const initialRoot: BuilderElement = {
  id: 'root',
  type: 'body',
  children: [],
  props: {
    style: {
      position: 'relative', 
      backgroundColor: '#ffffff',
      minHeight: '100vh',
      padding: '20px',
      display: 'flex',
      flexDirection: 'column',
      gap: '20px'
    }
  }
};

// Helper to deep clone an element tree with NEW IDs
const deepClone = (el: BuilderElement): BuilderElement => {
  return {
    ...el,
    id: generateId(),
    children: el.children.map(deepClone)
  };
};

// Helper to traverse and update the tree immutably
const updateTree = (
  root: BuilderElement, 
  targetId: string, 
  updater: (node: BuilderElement) => BuilderElement
): BuilderElement => {
  if (root.id === targetId) {
    return updater(root);
  }
  return {
    ...root,
    children: root.children.map(child => updateTree(child, targetId, updater))
  };
};

// Helper to find parent and insert child
const insertChild = (root: BuilderElement, parentId: string, newChild: BuilderElement): BuilderElement => {
  if (root.id === parentId) {
    return { ...root, children: [...root.children, newChild] };
  }
  return {
    ...root,
    children: root.children.map(child => insertChild(child, parentId, newChild))
  };
};

// Helper to delete node
const deleteNode = (root: BuilderElement, targetId: string): BuilderElement => {
  return {
    ...root,
    children: root.children
      .filter(child => child.id !== targetId)
      .map(child => deleteNode(child, targetId))
  };
};

// Helper to duplicate a node
const duplicateNodeInTree = (node: BuilderElement, targetId: string): BuilderElement => {
  const index = node.children.findIndex(c => c.id === targetId);
  if (index !== -1) {
    const original = node.children[index];
    const clone = deepClone(original);
    const newChildren = [...node.children];
    newChildren.splice(index + 1, 0, clone); // insert after
    return { ...node, children: newChildren };
  }
  return { ...node, children: node.children.map(c => duplicateNodeInTree(c, targetId)) };
};

// Helper to move a node
const moveNodeInTree = (node: BuilderElement, targetId: string, direction: 'up' | 'down'): BuilderElement => {
  const index = node.children.findIndex(c => c.id === targetId);
  if (index !== -1) {
    const newChildren = [...node.children];
    if (direction === 'up' && index > 0) {
      [newChildren[index - 1], newChildren[index]] = [newChildren[index], newChildren[index - 1]];
    } else if (direction === 'down' && index < newChildren.length - 1) {
      [newChildren[index], newChildren[index + 1]] = [newChildren[index + 1], newChildren[index]];
    }
    return { ...node, children: newChildren };
  }
  return { ...node, children: node.children.map(c => moveNodeInTree(c, targetId, direction)) };
};

// Helper to find node
const findElementById = (root: BuilderElement, id: string): BuilderElement | null => {
  if (root.id === id) return root;
  for (const child of root.children) {
    const found = findElementById(child, id);
    if (found) return found;
  }
  return null;
};

// Helper to find parent of a node
const findParentById = (root: BuilderElement, childId: string): BuilderElement | null => {
  if (root.children.some(c => c.id === childId)) return root;
  for (const child of root.children) {
    const found = findParentById(child, childId);
    if (found) return found;
  }
  return null;
};

// --- LOCAL STORAGE HELPERS ---
const getLocalProjects = (uid: string): Project[] => {
    try {
        const local = JSON.parse(localStorage.getItem(`codiium_projects_${uid}`) || '[]');
        return local.map((p: any) => ({ ...p, updatedAt: new Date(p.updatedAt) }));
    } catch { return []; }
};

const saveLocalProjects = (uid: string, projects: Project[]) => {
    localStorage.setItem(`codiium_projects_${uid}`, JSON.stringify(projects));
};


export const useEditorStore = create<EditorState>((set, get) => ({
  user: null,
  isLoading: false,
  isSaving: false,
  isOfflineMode: false,
  projectsList: [],
  project: null,
  activePageId: 'home',
  selectedElementId: null,
  multiSelectedIds: [],
  hoveredElementId: null,
  canvasMode: 'desktop',
  isPreviewMode: false,
  history: { past: [], future: [] },
  activeTool: 'select',
  zoom: 1,
  canvasOffset: { x: 0, y: 0 },
  clipboard: null,
  alignmentGuides: [],
  
  theme: (localStorage.getItem('codiium_theme_v1') as 'light' | 'dark' | 'system') || 'light',
  setTheme: (theme) => {
    localStorage.setItem('codiium_theme_v1', theme);
    set({ theme });
  },

  showDeviceFrames: localStorage.getItem('codiium_frames_v1') !== 'false',
  setShowDeviceFrames: (show) => {
      localStorage.setItem('codiium_frames_v1', String(show));
      set({ showDeviceFrames: show });
  },

  setUser: (user) => set({ user, isOfflineMode: false }),

  // --- ACTIONS ---

  fetchUserProjects: async () => {
    const { user, isOfflineMode } = get();
    if (!user) return;
    set({ isLoading: true });

    // 1. Guest or Forced Offline
    if (user.isGuest || isOfflineMode) {
        const projects = getLocalProjects(user.uid);
        projects.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
        set({ projectsList: projects, isLoading: false });
        return;
    }

    // 2. Firebase Mode with Fallback + MIGRATION
    try {
      // MIGRATION START
      const guestProjects = getLocalProjects('guest_user');
      if (guestProjects.length > 0) {
          console.log("Migrating guest projects to Firebase...");
          const batch = writeBatch(db);
          guestProjects.forEach(p => {
              const newP = { ...p, uid: user.uid };
              const ref = doc(db, 'projects', p.id);
              batch.set(ref, newP);
          });
          
          await batch.commit();
          localStorage.removeItem('codiium_projects_guest_user');
      }
      // MIGRATION END

      const q = query(collection(db, 'projects'), where('uid', '==', user.uid));
      const querySnapshot = await getDocs(q);
      const projects: Project[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        const updatedAt = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : new Date();
        projects.push({ ...data, id: doc.id, updatedAt } as Project);
      });
      projects.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
      set({ projectsList: projects });
    } catch (e: any) {
      console.warn("Firestore error, falling back to local:", e);
      set({ isOfflineMode: true });
      const projects = getLocalProjects(user.uid);
      projects.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
      set({ projectsList: projects });
    } finally {
      set({ isLoading: false });
    }
  },

  createNewProject: async (name: string, templateRoot?: BuilderElement) => {
    const { user, isOfflineMode } = get();
    if (!user) throw new Error("Must be logged in");
    
    const newId = generateId();
    // Use template or default initial root
    const rootElement = templateRoot ? deepClone(templateRoot) : deepClone(initialRoot);
    
    // Ensure root ID is unique for the new project context if needed, though deepClone handles children
    rootElement.id = 'root_' + generateId();

    const newProject: Project = {
      id: newId,
      name,
      updatedAt: new Date(),
      pages: [{ id: 'home', name: 'Home', rootElement }],
      uid: user.uid 
    };

    if (user.isGuest || isOfflineMode) {
       const projects = getLocalProjects(user.uid);
       projects.push(newProject);
       saveLocalProjects(user.uid, projects);
       set(state => ({ projectsList: [newProject, ...state.projectsList] }));
       return newId;
    }

    try {
       await setDoc(doc(db, 'projects', newId), newProject);
       set(state => ({ projectsList: [newProject, ...state.projectsList] }));
       return newId;
    } catch (e: any) {
       console.warn("Failed to create on cloud, switching to offline:", e);
       set({ isOfflineMode: true });
       const projects = getLocalProjects(user.uid);
       projects.push(newProject);
       saveLocalProjects(user.uid, projects);
       set(state => ({ projectsList: [newProject, ...state.projectsList] }));
       return newId;
    }
  },

  duplicateProject: async (projectId: string) => {
    const { user, isOfflineMode, projectsList } = get();
    if (!user) return;
    set({ isLoading: true });

    const original = projectsList.find(p => p.id === projectId);
    if (!original) {
        set({ isLoading: false });
        return;
    }

    const newId = generateId();
    // Deep clone the project object by JSON serialization
    const clonedProject: Project = JSON.parse(JSON.stringify(original));
    
    clonedProject.id = newId;
    clonedProject.name = `${original.name} (Copy)`;
    clonedProject.updatedAt = new Date();
    
    // We should ideally regenerate IDs within the pages to avoid conflicts if we were merging, 
    // but since it's a separate project, ID collisions across projects don't matter for the editor logic.
    
    if (user.isGuest || isOfflineMode) {
        const projects = getLocalProjects(user.uid);
        projects.push(clonedProject);
        saveLocalProjects(user.uid, projects);
        set(state => ({ 
            projectsList: [clonedProject, ...state.projectsList].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()),
            isLoading: false 
        }));
        return;
    }

    try {
        await setDoc(doc(db, 'projects', newId), clonedProject);
        set(state => ({ 
            projectsList: [clonedProject, ...state.projectsList].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()) 
        }));
    } catch (e: any) {
        console.warn("Failed to duplicate on cloud, switching to offline:", e);
        set({ isOfflineMode: true });
        const projects = getLocalProjects(user.uid);
        projects.push(clonedProject);
        saveLocalProjects(user.uid, projects);
        set(state => ({ 
            projectsList: [clonedProject, ...state.projectsList].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()) 
        }));
    } finally {
        set({ isLoading: false });
    }
  },

  updateProjectName: (name: string) => set(state => {
    if (!state.project) return state;
    return { project: { ...state.project, name } };
  }),

  loadProject: async (projectId: string) => {
    set({ isLoading: true });
    const { user, isOfflineMode } = get();

    const loadState = (project: Project) => {
       set({ 
          project, 
          activePageId: project.pages[0].id,
          history: { past: [], future: [] },
          selectedElementId: null,
          multiSelectedIds: [],
          canvasOffset: { x: 0, y: 0 },
          zoom: 1
       });
    };

    if (user?.isGuest || isOfflineMode) {
        const projects = getLocalProjects(user?.uid || 'guest');
        const project = projects.find(p => p.id === projectId);
        if (project) loadState(project);
        set({ isLoading: false });
        return;
    }

    try {
      const docRef = doc(db, 'projects', projectId);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
        const updatedAt = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : new Date();
        loadState({ ...data, id: docSnap.id, updatedAt } as Project);
      } else {
        const projects = getLocalProjects(user?.uid || '');
        const project = projects.find(p => p.id === projectId);
        if (project) {
            set({ isOfflineMode: true });
            loadState(project);
        } else {
            console.error("Project not found");
        }
      }
    } catch (e) {
      console.error("Error loading project, checking local", e);
      set({ isOfflineMode: true });
      const projects = getLocalProjects(user?.uid || '');
      const project = projects.find(p => p.id === projectId);
      if (project) loadState(project);
    } finally {
      set({ isLoading: false });
    }
  },

  saveProject: async () => {
    const { project, user, isOfflineMode } = get();
    if (!project || !user) return;
    
    const updatedProject = { ...project, updatedAt: new Date() };
    set({ isSaving: true });

    if (user.isGuest || isOfflineMode) {
        const projects = getLocalProjects(user.uid);
        const index = projects.findIndex(p => p.id === project.id);
        if (index !== -1) projects[index] = updatedProject;
        else projects.push(updatedProject);
        saveLocalProjects(user.uid, projects);
        set({ 
            project: updatedProject, 
            projectsList: projects.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()),
            isSaving: false
        });
        return;
    }

    try {
      await setDoc(doc(db, 'projects', project.id), updatedProject, { merge: true });
      set({ project: updatedProject });
      set(state => ({
        projectsList: state.projectsList.map(p => p.id === project.id ? updatedProject : p)
      }));
    } catch (e) {
      console.warn("Error saving project to cloud, saving locally:", e);
      set({ isOfflineMode: true });
      const projects = getLocalProjects(user.uid);
      const index = projects.findIndex(p => p.id === project.id);
      if (index !== -1) projects[index] = updatedProject;
      else projects.push(updatedProject);
      saveLocalProjects(user.uid, projects);
      set({ 
          project: updatedProject, 
          projectsList: projects.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      });
    } finally {
      set({ isSaving: false });
    }
  },

  deleteProject: async (projectId: string) => {
    const { user, isOfflineMode } = get();
    if (!user) return;

    set({ isLoading: true });

    if (user.isGuest || isOfflineMode) {
        const projects = getLocalProjects(user.uid);
        const filtered = projects.filter(p => p.id !== projectId);
        saveLocalProjects(user.uid, filtered);
        set({ projectsList: filtered, isLoading: false });
        return;
    }

    try {
      await deleteDoc(doc(db, 'projects', projectId));
      set(state => ({ projectsList: state.projectsList.filter(p => p.id !== projectId) }));
    } catch (e) {
      console.warn("Error deleting from cloud, trying local", e);
      const projects = getLocalProjects(user.uid);
      const filtered = projects.filter(p => p.id !== projectId);
      saveLocalProjects(user.uid, filtered);
      set({ projectsList: filtered });
    } finally {
      set({ isLoading: false });
    }
  },

  updateUserProfile: async (displayName: string, photoURL: string) => {
      set({ isLoading: true });
      const { user, isOfflineMode } = get();
      
      if (!user) {
          set({ isLoading: false });
          return;
      }
  
      const updatedUser = { ...user, displayName, photoURL };
  
      if (user.isGuest || isOfflineMode) {
          set({ user: updatedUser, isLoading: false });
          return;
      }
  
      try {
          if (auth.currentUser) {
              await updateProfile(auth.currentUser, { displayName, photoURL });
              set({ user: updatedUser });
          }
      } catch (e) {
          console.error("Profile update failed on server, using local fallback", e);
          set({ user: updatedUser }); 
      } finally {
          set({ isLoading: false });
      }
  },

  // --- EDITOR UI ACTIONS ---
  
  selectElement: (id, multi = false) => set(state => {
    if (id === null) return { selectedElementId: null, multiSelectedIds: [] };
    if (id === 'root') return { selectedElementId: 'root', multiSelectedIds: ['root'] };

    if (multi) {
      const exists = state.multiSelectedIds.includes(id);
      let newSelection = exists 
        ? state.multiSelectedIds.filter(sid => sid !== id) 
        : [...state.multiSelectedIds, id];
      
      if (newSelection.length === 0) return { selectedElementId: null, multiSelectedIds: [] };
      return { selectedElementId: newSelection[newSelection.length - 1], multiSelectedIds: newSelection };
    }

    return { selectedElementId: id, multiSelectedIds: [id] };
  }),
  
  hoverElement: (id) => set({ hoveredElementId: id }),
  setCanvasMode: (mode) => set({ canvasMode: mode }),
  togglePreview: () => set(state => ({ isPreviewMode: !state.isPreviewMode, selectedElementId: null, multiSelectedIds: [] })),
  setActiveTool: (tool) => set({ activeTool: tool, selectedElementId: null, multiSelectedIds: [] }),
  setZoom: (zoom) => set({ zoom: Math.max(0.1, Math.min(zoom, 5)) }), // Increased zoom range
  setCanvasOffset: (offset) => set({ canvasOffset: offset }), // NEW
  setAlignmentGuides: (guides) => set({ alignmentGuides: guides }),

  addPage: (name) => set(state => {
     if(!state.project) return state;
     const newPage: Page = { id: generateId(), name, rootElement: { ...initialRoot, id: generateId() } };
     return { 
       project: { ...state.project, pages: [...state.project.pages, newPage] }, 
       activePageId: newPage.id,
       selectedElementId: null,
       multiSelectedIds: []
     };
  }),

  // ... (deletePage, setActivePage, updatePageMeta, addElement, addCustomElement, replaceElementChildren, updateElementProps, deleteElement, duplicateElement, moveElement, reorderElement, selectParent, toggleLock, toggleVisibility, groupSelectedElements, alignSelectedElements, toggleAutoLayout, copyElement, pasteElement, undo, redo)
  
  deletePage: (id) => set(state => {
      if(!state.project || state.project.pages.length <= 1) return state;
      const newPages = state.project.pages.filter(p => p.id !== id);
      return { 
          project: { ...state.project, pages: newPages }, 
          activePageId: state.activePageId === id ? newPages[0].id : state.activePageId,
          selectedElementId: null,
          multiSelectedIds: []
      };
  }),

  setActivePage: (id) => set({ activePageId: id, selectedElementId: null, multiSelectedIds: [] }),

  updatePageMeta: (id, meta) => set(state => {
    if (!state.project) return state;
    const updatedPages = state.project.pages.map(p => {
        if (p.id !== id) return p;
        return { 
            ...p, 
            name: meta.name || p.name,
            slug: meta.slug || p.slug,
            meta: { ...p.meta, title: meta.title, description: meta.description }
        };
    });
    return { project: { ...state.project, pages: updatedPages } };
  }),

  addElement: (parentId, type) => {
    const newElement: BuilderElement = {
      id: generateId(),
      type: type as any,
      children: [],
      props: {
        style: { padding: '10px' },
        text: type === 'text' || type === 'heading' || type === 'button' ? 'New ' + type : undefined,
        src: type === 'image' ? 'https://picsum.photos/400/300' : undefined
      }
    };

    // Default styles for types
    if (type === 'heading') newElement.props.style = { fontSize: '24px', fontWeight: 'bold', color: '#111827' };
    else if (type === 'button') newElement.props.style = { backgroundColor: '#3b82f6', color: 'white', padding: '10px 20px', borderRadius: '4px', border: 'none', cursor: 'pointer' };
    else if (type === 'container' || type === 'section') newElement.props.style = { border: '1px dashed #cbd5e1', minHeight: '100px', padding: '20px' };
    else if (type === 'frame') newElement.props.style = { display: 'flex', flexDirection: 'column', border: '1px solid #e5e7eb', width: '300px', height: '200px', backgroundColor: '#ffffff', overflow: 'hidden' };
    else if (type === 'row') newElement.props.style = { display: 'flex', flexDirection: 'row', gap: '10px', width: '100%', flexWrap: 'wrap' };
    else if (type === 'video') { newElement.props.style = { width: '100%', height: '320px', padding: 0 }; newElement.props.src = 'https://www.youtube.com/embed/dQw4w9WgXcQ'; }
    else if (type === 'icon') { newElement.props.text = 'star'; newElement.props.style = { fontSize: '24px', color: '#4f46e5' }; }
    else if (type === 'map') { newElement.props.style = { width: '100%', height: '300px', border: 'none' }; newElement.props.src = '1600 Amphitheatre Parkway, Mountain View, CA'; }
    else if (type === 'divider') { newElement.props.style = { width: '100%', height: '1px', backgroundColor: '#e5e7eb', margin: '20px 0' }; }
    else if (type === 'spacer') { newElement.props.style = { width: '100%', height: '50px' }; }
    else if (type === 'progress') { newElement.props.style = { width: '100%', height: '10px', backgroundColor: '#e5e7eb', borderRadius: '5px' }; newElement.props.value = 50; }
    else if (type === 'alert') { newElement.props.alertType = 'info'; newElement.props.text = 'This is an alert message.'; newElement.props.style = { padding: '15px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '10px', color: '#1e40af', backgroundColor: '#dbeafe' }; }
    else if (type === 'badge') { newElement.props.text = 'New'; newElement.props.style = { padding: '4px 8px', borderRadius: '9999px', fontSize: '12px', fontWeight: 'bold', color: 'white', backgroundColor: '#4f46e5', display: 'inline-block' }; }
    else if (type === 'avatar') { newElement.props.src = 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix'; newElement.props.style = { width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover' }; }

    get().addCustomElement(parentId, newElement);
  },

  addCustomElement: (parentId, element) => {
    set(state => {
      const activePage = state.project?.pages.find(p => p.id === state.activePageId);
      if (!activePage || !state.project) return state;

      const past = [...state.history.past, state.project];
      const future: Project[] = [];

      const newRoot = insertChild(activePage.rootElement, parentId, element);
      const updatedPages = state.project.pages.map(p => 
        p.id === state.activePageId ? { ...p, rootElement: newRoot } : p
      );

      return { 
        project: { ...state.project, pages: updatedPages },
        history: { past, future }
      };
    });
  },

  replaceElementChildren: (parentId, children) => {
    set(state => {
      const activePage = state.project?.pages.find(p => p.id === state.activePageId);
      if (!activePage || !state.project) return state;

      const past = [...state.history.past, state.project];
      const future: Project[] = [];

      const newRoot = updateTree(activePage.rootElement, parentId, (node) => ({
        ...node,
        children: children
      }));

      const updatedPages = state.project.pages.map(p => 
        p.id === state.activePageId ? { ...p, rootElement: newRoot } : p
      );

      return { 
        project: { ...state.project, pages: updatedPages },
        history: { past, future }
      };
    });
  },

  updateElementProps: (id, props) => {
    set(state => {
      const activePage = state.project?.pages.find(p => p.id === state.activePageId);
      if (!activePage || !state.project) return state;

      const past = [...state.history.past, state.project];
      const future: Project[] = [];

      const newRoot = updateTree(activePage.rootElement, id, (node) => ({
        ...node,
        props: { ...node.props, ...props, style: { ...node.props.style, ...props.style } }
      }));

      const updatedPages = state.project.pages.map(p => 
        p.id === state.activePageId ? { ...p, rootElement: newRoot } : p
      );

      return { 
        project: { ...state.project, pages: updatedPages },
        history: { past, future }
      };
    });
  },

  deleteElement: (id) => {
    set(state => {
       const activePage = state.project?.pages.find(p => p.id === state.activePageId);
      if (!activePage || !state.project) return state;

      const past = [...state.history.past, state.project];
      const future: Project[] = [];

      let targetIds = [id];
      if (state.multiSelectedIds.includes(id)) targetIds = state.multiSelectedIds;

      let newRoot = activePage.rootElement;
      targetIds.forEach(tid => {
        newRoot = deleteNode(newRoot, tid);
      });

      const updatedPages = state.project.pages.map(p => 
        p.id === state.activePageId ? { ...p, rootElement: newRoot } : p
      );

      return { 
        project: { ...state.project, pages: updatedPages },
        selectedElementId: null,
        multiSelectedIds: [],
        history: { past, future }
      };
    });
  },

  duplicateElement: (id) => {
    set(state => {
      const activePage = state.project?.pages.find(p => p.id === state.activePageId);
      if (!activePage || !state.project || activePage.rootElement.id === id) return state;

      const past = [...state.history.past, state.project];
      const future: Project[] = [];

      const newRoot = duplicateNodeInTree(activePage.rootElement, id);
      const updatedPages = state.project.pages.map(p => 
        p.id === state.activePageId ? { ...p, rootElement: newRoot } : p
      );

      return {
        project: { ...state.project, pages: updatedPages },
        history: { past, future }
      };
    });
  },

  moveElement: (id, direction) => {
    set(state => {
      const activePage = state.project?.pages.find(p => p.id === state.activePageId);
      if (!activePage || !state.project || activePage.rootElement.id === id) return state;

      const past = [...state.history.past, state.project];
      const future: Project[] = [];

      const newRoot = moveNodeInTree(activePage.rootElement, id, direction);
      const updatedPages = state.project.pages.map(p => 
        p.id === state.activePageId ? { ...p, rootElement: newRoot } : p
      );

      return {
        project: { ...state.project, pages: updatedPages },
        history: { past, future }
      };
    });
  },

  reorderElement: (elementId, newParentId, index) => {
    set(state => {
        const activePage = state.project?.pages.find(p => p.id === state.activePageId);
        if (!activePage || !state.project) return state;

        const elementToMove = findElementById(activePage.rootElement, elementId);
        if (!elementToMove || elementToMove.id === activePage.rootElement.id) return state;

        const past = [...state.history.past, state.project];
        const future: Project[] = [];

        let newRoot = deleteNode(activePage.rootElement, elementId);

        newRoot = updateTree(newRoot, newParentId, (parentNode) => {
            const newChildren = [...parentNode.children];
            const safeIndex = index < 0 ? newChildren.length : Math.min(index, newChildren.length);
            newChildren.splice(safeIndex, 0, elementToMove);
            return { ...parentNode, children: newChildren };
        });

        const updatedPages = state.project.pages.map(p => 
            p.id === state.activePageId ? { ...p, rootElement: newRoot } : p
        );

        return { 
            project: { ...state.project, pages: updatedPages },
            history: { past, future }
        };
    });
  },

  selectParent: (id) => {
    set(state => {
      const activePage = state.project?.pages.find(p => p.id === state.activePageId);
      if (!activePage) return state;
      
      const parent = findParentById(activePage.rootElement, id);
      if (parent) return { selectedElementId: parent.id, multiSelectedIds: [parent.id] };
      return state;
    });
  },

  toggleLock: (id) => {
    set(state => {
      const activePage = state.project?.pages.find(p => p.id === state.activePageId);
      if (!activePage || !state.project) return state;

      const past = [...state.history.past, state.project];
      const newRoot = updateTree(activePage.rootElement, id, (node) => ({
        ...node,
        locked: !node.locked
      }));

      const updatedPages = state.project.pages.map(p => 
        p.id === state.activePageId ? { ...p, rootElement: newRoot } : p
      );

      return {
        project: { ...state.project, pages: updatedPages },
        history: { past, future: [] }
      };
    });
  },

  toggleVisibility: (id) => {
    set(state => {
      const activePage = state.project?.pages.find(p => p.id === state.activePageId);
      if (!activePage || !state.project) return state;

      const past = [...state.history.past, state.project];
      const newRoot = updateTree(activePage.rootElement, id, (node) => ({
        ...node,
        hidden: !node.hidden
      }));

      const updatedPages = state.project.pages.map(p => 
        p.id === state.activePageId ? { ...p, rootElement: newRoot } : p
      );

      return {
        project: { ...state.project, pages: updatedPages },
        history: { past, future: [] }
      };
    });
  },

  groupSelectedElements: () => {
    set(state => {
      const ids = state.multiSelectedIds;
      if (ids.length < 2) return state;
      const activePage = state.project?.pages.find(p => p.id === state.activePageId);
      if (!activePage || !state.project) return state;

      const firstParent = findParentById(activePage.rootElement, ids[0]);
      if (!firstParent) return state;

      const allShareParent = ids.every(id => {
        const p = findParentById(activePage.rootElement, id);
        return p && p.id === firstParent.id;
      });

      if (!allShareParent) return state; 

      const past = [...state.history.past, state.project];

      const groupFrame: BuilderElement = {
        id: generateId(),
        type: 'frame',
        children: [],
        props: {
          style: {
            position: 'relative',
            padding: '10px',
            border: '1px dashed #ccc',
            display: 'flex',
            gap: '10px'
          }
        }
      };

      const childrenToGroup: BuilderElement[] = [];
      ids.forEach(id => {
        const el = findElementById(activePage.rootElement, id);
        if (el) childrenToGroup.push(deepClone(el));
      });

      groupFrame.children = childrenToGroup;

      let newRoot = activePage.rootElement;
      ids.forEach(id => { newRoot = deleteNode(newRoot, id); });
      newRoot = insertChild(newRoot, firstParent.id, groupFrame);

      const updatedPages = state.project.pages.map(p => 
        p.id === state.activePageId ? { ...p, rootElement: newRoot } : p
      );

      return {
        project: { ...state.project, pages: updatedPages },
        selectedElementId: groupFrame.id,
        multiSelectedIds: [groupFrame.id],
        history: { past, future: [] }
      };
    });
  },

  alignSelectedElements: (type) => {
    get().multiSelectedIds.forEach(id => {
       const el = document.getElementById(id);
       if(!el) return;
    });
    
    const update: any = {};
    if (type === 'left') update.textAlign = 'left';
    if (type === 'center') update.textAlign = 'center';
    if (type === 'right') update.textAlign = 'right';
    
    if (type === 'top') update.alignItems = 'flex-start';
    if (type === 'middle') update.alignItems = 'center';
    if (type === 'bottom') update.alignItems = 'flex-end';

    get().multiSelectedIds.forEach(id => {
      get().updateElementProps(id, { style: update });
    });
  },

  toggleAutoLayout: (id) => {
    set(state => {
      const activePage = state.project?.pages.find(p => p.id === state.activePageId);
      if (!activePage || !state.project) return state;
      const el = findElementById(activePage.rootElement, id);
      if(!el) return state;

      const isFlex = el.props.style?.display === 'flex';
      const newStyle: React.CSSProperties = isFlex ? {
         display: 'block'
      } : {
         display: 'flex',
         flexDirection: 'row',
         gap: '10px',
         alignItems: 'center',
         padding: '10px',
         flexWrap: 'wrap'
      };

      const newChildren = isFlex ? el.children : el.children.map(c => ({
         ...c,
         props: { ...c.props, style: { ...c.props.style, position: 'relative' as const, left: 'auto', top: 'auto' } }
      }));
      
      const past = [...state.history.past, state.project];
      const newRoot = updateTree(activePage.rootElement, id, (node) => ({
        ...node,
        children: newChildren,
        props: { ...node.props, style: { ...node.props.style, ...newStyle } }
      }));

      const updatedPages = state.project.pages.map(p => 
        p.id === state.activePageId ? { ...p, rootElement: newRoot } : p
      );

      return { 
        project: { ...state.project, pages: updatedPages },
        history: { past, future: [] }
      };
    });
  },

  copyElement: (id) => {
    const { project, activePageId } = get();
    const activePage = project?.pages.find(p => p.id === activePageId);
    if (!activePage) return;
    
    const el = findElementById(activePage.rootElement, id);
    if (el) {
      set({ clipboard: deepClone(el) });
    }
  },

  pasteElement: (parentId) => {
    const { clipboard, addCustomElement } = get();
    if (!clipboard) return;
    const toPaste = deepClone(clipboard);
    addCustomElement(parentId, toPaste);
  },

  undo: () => {
    set(state => {
      if (state.history.past.length === 0) return state;
      
      const previous = state.history.past[state.history.past.length - 1];
      const newPast = state.history.past.slice(0, -1);
      
      if (!state.project) return state;

      return {
        project: previous,
        history: {
          past: newPast,
          future: [state.project, ...state.history.future]
        }
      };
    });
  },

  redo: () => {
    set(state => {
      if (state.history.future.length === 0) return state;

      const next = state.history.future[0];
      const newFuture = state.history.future.slice(1);

      if (!state.project) return state;

      return {
        project: next,
        history: {
          past: [...state.history.past, state.project],
          future: newFuture
        }
      };
    });
  }
}));