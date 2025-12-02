import React, { useEffect, useState } from 'react';
import { HashRouter, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { Editor } from './pages/Editor/Editor';
import { LiveSite } from './pages/LiveSite';
import { ProfilePage } from './pages/Profile';
import { useEditorStore } from './store/editorStore';
import { auth, googleProvider } from './services/firebase';
import { signInWithPopup, signOut, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { DeleteConfirmationModal } from './components/DeleteConfirmationModal';
import { Project, BuilderElement } from './types';
import { LOGO_SRC } from './constants';

// --- TEMPLATES DATA ---
const TEMPLATE_LANDING: BuilderElement = {
  id: 'tmpl_landing_root',
  type: 'body',
  children: [
    {
      id: 'sec_nav',
      type: 'section',
      children: [
        {
          id: 'row_nav',
          type: 'row',
          children: [
            { id: 'logo', type: 'heading', children: [], props: { text: 'Startup.io', style: { fontSize: '24px', fontWeight: 'bold' } } },
            { id: 'btn_nav', type: 'button', children: [], props: { text: 'Get Started', style: { backgroundColor: '#4f46e5', color: 'white', borderRadius: '6px' } } }
          ],
          props: { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: '1200px', margin: '0 auto', flexWrap: 'wrap' } }
        }
      ],
      props: { style: { padding: '20px', borderBottom: '1px solid #eee' } }
    },
    {
      id: 'sec_hero',
      type: 'section',
      children: [
        { id: 'hero_h1', type: 'heading', children: [], props: { text: 'Build Something Amazing', style: { fontSize: '48px', textAlign: 'center', marginBottom: '20px' } } },
        { id: 'hero_p', type: 'text', children: [], props: { text: 'Launch your next idea in minutes with our powerful builder.', style: { fontSize: '20px', textAlign: 'center', color: '#666', maxWidth: '600px', margin: '0 auto 40px' } } },
        { id: 'hero_btn', type: 'button', children: [], props: { text: 'Start Building Now', style: { display: 'block', margin: '0 auto', padding: '15px 30px', fontSize: '18px', backgroundColor: '#111', color: 'white', borderRadius: '50px' } } }
      ],
      props: { style: { padding: '100px 20px', backgroundColor: '#f9fafb' } }
    }
  ],
  props: { style: { minHeight: '100vh', backgroundColor: '#fff', display: 'flex', flexDirection: 'column' } }
};

const TEMPLATE_PORTFOLIO: BuilderElement = {
  id: 'tmpl_port_root',
  type: 'body',
  children: [
    {
      id: 'sec_header',
      type: 'section',
      children: [
        { id: 'port_img', type: 'image', children: [], props: { src: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&h=400&fit=crop', style: { width: '150px', height: '150px', borderRadius: '50%', objectFit: 'cover', margin: '0 auto 20px' } } },
        { id: 'port_name', type: 'heading', children: [], props: { text: 'Alex Designer', style: { fontSize: '32px', textAlign: 'center' } } },
        { id: 'port_role', type: 'text', children: [], props: { text: 'Product Designer & Developer', style: { textAlign: 'center', color: '#666', marginBottom: '20px' } } },
        { 
          id: 'socials', 
          type: 'row', 
          children: [
             { id: 'soc1', type: 'button', children: [], props: { text: 'Twitter', style: { backgroundColor: '#1da1f2', color: 'white', fontSize: '12px' } } },
             { id: 'soc2', type: 'button', children: [], props: { text: 'LinkedIn', style: { backgroundColor: '#0077b5', color: 'white', fontSize: '12px' } } }
          ],
          props: { style: { display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' } }
        }
      ],
      props: { style: { padding: '80px 20px', backgroundColor: '#fff' } }
    },
    {
      id: 'sec_work',
      type: 'section',
      children: [
        { id: 'work_h', type: 'heading', children: [], props: { text: 'Selected Work', style: { marginBottom: '40px' } } },
        {
          id: 'work_grid',
          type: 'row',
          children: [
            { id: 'w1', type: 'frame', children: [{id:'wi1', type:'image', children:[], props:{src:'https://picsum.photos/400/300?1'}}, {id:'wt1', type:'text', children:[], props:{text:'Project Alpha', style:{fontWeight:'bold', marginTop:'10px'}}}], props: { style: { flex: '1 1 300px', padding: '10px', border:'1px solid #eee' } } },
            { id: 'w2', type: 'frame', children: [{id:'wi2', type:'image', children:[], props:{src:'https://picsum.photos/400/300?2'}}, {id:'wt2', type:'text', children:[], props:{text:'Project Beta', style:{fontWeight:'bold', marginTop:'10px'}}}], props: { style: { flex: '1 1 300px', padding: '10px', border:'1px solid #eee' } } }
          ],
          props: { style: { display: 'flex', gap: '20px', flexWrap: 'wrap' } }
        }
      ],
      props: { style: { padding: '60px 20px', maxWidth: '1000px', margin: '0 auto' } }
    }
  ],
  props: { style: { minHeight: '100vh', backgroundColor: '#fff', display: 'flex', flexDirection: 'column' } }
};

const DASHBOARD_TEMPLATES = [
  { id: 'blank', name: 'Blank Canvas', icon: 'add_box', root: undefined },
  { id: 'landing', name: 'SaaS Landing', icon: 'web', root: TEMPLATE_LANDING },
  { id: 'portfolio', name: 'Portfolio', icon: 'person', root: TEMPLATE_PORTFOLIO },
];

// --- LANDING PAGE COMPONENTS ---

const FeatureCard = ({ icon, title, desc }: { icon: string, title: string, desc: string }) => (
  <div className="bg-theme-card p-8 rounded-3xl hover:-translate-y-2 transition-transform duration-300 border border-transparent hover:border-gray-200 dark:hover:border-gray-700">
    <div className="w-14 h-14 bg-white dark:bg-gray-700 rounded-2xl flex items-center justify-center shadow-sm mb-6">
      <span className="material-icons text-indigo-600 dark:text-indigo-400 text-3xl">{icon}</span>
    </div>
    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">{title}</h3>
    <p className="text-gray-500 dark:text-gray-400 leading-relaxed text-sm font-medium">{desc}</p>
  </div>
);

const StepCard = ({ number, title, desc }: { number: string, title: string, desc: string }) => (
  <div className="flex flex-col items-center text-center relative z-10">
    <div className="w-16 h-16 bg-black dark:bg-white text-white dark:text-black rounded-full flex items-center justify-center text-2xl font-black mb-6 shadow-xl">
      {number}
    </div>
    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{title}</h3>
    <p className="text-gray-500 dark:text-gray-400 max-w-xs text-sm">{desc}</p>
  </div>
);

const Landing = () => {
  const user = useEditorStore(state => state.user);
  
  return (
    <div className="min-h-screen bg-[var(--bg-color)] transition-colors font-sans">
      {/* Navigation */}
      <nav className="fixed w-full z-50 bg-[var(--bg-color)]/80 backdrop-blur-md border-b border-gray-100 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <img src={LOGO_SRC} alt="Codiium" className="w-8 h-8 theme-logo" />
            <span className="font-extrabold text-2xl tracking-tight text-gray-900 dark:text-white">Codiium</span>
          </div>
          <div className="flex gap-4 items-center">
             <a href="#features" className="hidden md:block text-sm font-semibold text-gray-600 dark:text-gray-300 hover:text-black dark:hover:text-white mr-4">Features</a>
             <a href="#how-it-works" className="hidden md:block text-sm font-semibold text-gray-600 dark:text-gray-300 hover:text-black dark:hover:text-white mr-4">How it works</a>
            {user ? (
              <Link to="/dashboard" className="bg-black dark:bg-white dark:text-black text-white px-6 py-2.5 rounded-[50px] font-bold text-sm hover:scale-105 transition-transform shadow-lg shadow-indigo-500/20">Dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="text-sm font-bold text-gray-900 dark:text-white hover:text-indigo-600 px-4">Log In</Link>
                <Link to="/signup" className="bg-black dark:bg-white dark:text-black text-white px-6 py-2.5 rounded-[50px] font-bold text-sm hover:scale-105 transition-transform">Sign Up Free</Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="pt-40 pb-20 px-6 text-center relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-indigo-50 dark:bg-indigo-900/20 rounded-full blur-3xl -z-10 opacity-50"></div>
        
        <div className="max-w-5xl mx-auto animate-slide-up">
          <div className="inline-block px-4 py-1.5 rounded-full bg-gray-100 dark:bg-gray-800 text-indigo-600 dark:text-indigo-400 text-xs font-bold uppercase tracking-widest mb-6 border border-gray-200 dark:border-gray-700">
            v2.0 Now Available
          </div>
          <h1 className="text-6xl md:text-8xl font-black text-gray-900 dark:text-white tracking-tighter mb-8 leading-[0.9]">
             Build the web.<br />
             <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">Without limits.</span>
          </h1>
          <p className="text-xl md:text-2xl text-gray-500 dark:text-gray-400 max-w-2xl mx-auto mb-12 font-medium leading-relaxed">
            The professional website builder that combines the power of code with the speed of visual editing. Powered by Gemini AI.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4 mb-20">
            <Link to={user ? "/dashboard" : "/signup"} className="inline-flex items-center justify-center gap-2 bg-black dark:bg-white dark:text-black text-white px-10 py-5 rounded-[50px] text-lg font-bold shadow-2xl hover:scale-105 transition-all hover:shadow-indigo-500/30">
              Start Building Free
              <span className="material-icons text-sm">arrow_forward</span>
            </Link>
             <a href="#demo" className="inline-flex items-center justify-center gap-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700 px-10 py-5 rounded-[50px] text-lg font-bold hover:bg-gray-50 dark:hover:bg-gray-700 transition-all">
              <span className="material-icons text-sm">play_circle_outline</span>
              Watch Demo
            </a>
          </div>
          
          <div className="relative mx-auto max-w-6xl">
             <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-color)] via-transparent to-transparent z-10 h-full"></div>
             <img src="https://picsum.photos/1600/900" alt="Editor UI" className="rounded-2xl shadow-2xl border-4 border-gray-900/5 dark:border-white/10" />
          </div>
        </div>
      </header>

      {/* Logos */}
      <section className="py-10 border-y border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
         <div className="max-w-7xl mx-auto px-6 text-center">
            <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-8">Trusted by next-gen teams</p>
            <div className="flex flex-wrap justify-center gap-12 opacity-50 grayscale hover:grayscale-0 transition-all duration-500">
               {/* Placeholders for logos */}
               <div className="h-8 w-32 bg-gray-400 rounded"></div>
               <div className="h-8 w-32 bg-gray-400 rounded"></div>
               <div className="h-8 w-32 bg-gray-400 rounded"></div>
               <div className="h-8 w-32 bg-gray-400 rounded"></div>
               <div className="h-8 w-32 bg-gray-400 rounded"></div>
            </div>
         </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-32 px-6">
        <div className="max-w-7xl mx-auto">
           <div className="text-center mb-20">
              <h2 className="text-4xl md:text-5xl font-black text-gray-900 dark:text-white mb-6">Everything you need.</h2>
              <p className="text-xl text-gray-500 dark:text-gray-400 max-w-2xl mx-auto">
                 Codiium brings the power of a full-stack engineering team into a single visual interface.
              </p>
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              <FeatureCard 
                icon="auto_awesome"
                title="AI Assistant"
                desc="Generate entire sections, write copy, or fix layout issues instantly with Gemini Pro integration."
              />
              <FeatureCard 
                icon="drag_indicator"
                title="Visual Canvas"
                desc="Drag and drop components with pixel-perfect precision. Control flexbox and grid visually."
              />
              <FeatureCard 
                icon="code"
                title="Clean Export"
                desc="Export production-ready React + Tailwind code. No proprietary lock-in. You own the code."
              />
              <FeatureCard 
                icon="devices"
                title="Responsive Mode"
                desc="Design for Desktop, Tablet, and Mobile simultaneously with our multi-view editor."
              />
              <FeatureCard 
                icon="palette"
                title="Design System"
                desc="Global styles for colors, fonts, and spacing ensure consistency across your entire project."
              />
               <FeatureCard 
                icon="speed"
                title="Real-time Collab"
                desc="Share your project link and let your team preview changes instantly. (Coming Soon)"
              />
           </div>
        </div>
      </section>

      {/* How it Works */}
      <section id="how-it-works" className="py-32 bg-gray-900 text-white relative overflow-hidden">
         <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
         <div className="max-w-7xl mx-auto px-6 relative z-10">
            <h2 className="text-4xl md:text-5xl font-black text-center mb-24">From Idea to Live in 3 Steps</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-12 relative">
               {/* Connecting Line */}
               <div className="hidden md:block absolute top-8 left-[16%] right-[16%] h-0.5 bg-gray-700 -z-0"></div>

               <StepCard 
                  number="1"
                  title="Choose or Generate"
                  desc="Start with a blank canvas, a template, or ask AI to generate a layout for you."
               />
               <StepCard 
                  number="2"
                  title="Customize Visually"
                  desc="Tweak styles, content, and interactions using the powerful properties panel."
               />
               <StepCard 
                  number="3"
                  title="Export & Ship"
                  desc="Get clean HTML/CSS or React code and deploy to your favorite host."
               />
            </div>
         </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 px-6">
         <div className="max-w-5xl mx-auto bg-indigo-600 rounded-[3rem] p-12 md:p-24 text-center text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-10 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-black opacity-10 rounded-full blur-3xl transform -translate-x-1/2 translate-y-1/2"></div>
            
            <h2 className="text-4xl md:text-6xl font-black mb-8 relative z-10">Ready to build better?</h2>
            <p className="text-xl text-indigo-100 max-w-2xl mx-auto mb-12 relative z-10">
               Join thousands of designers and developers building with Codiium today. No credit card required.
            </p>
            <Link to="/signup" className="inline-block bg-white text-indigo-900 px-12 py-5 rounded-[50px] text-lg font-bold shadow-xl hover:scale-105 transition-transform relative z-10">
               Get Started for Free
            </Link>
         </div>
      </section>

      {/* Footer */}
      <footer className="bg-theme-card border-t border-gray-200 dark:border-gray-800 pt-20 pb-10 px-6">
         <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
            <div className="col-span-1 md:col-span-1">
               <div className="flex items-center gap-2 mb-6">
                  <img src={LOGO_SRC} alt="Codiium" className="w-6 h-6 theme-logo" />
                  <span className="font-bold text-xl text-gray-900 dark:text-white">Codiium</span>
               </div>
               <p className="text-sm text-gray-500 dark:text-gray-400">
                  The visual development platform for the AI era.
               </p>
            </div>
            
            <div>
               <h4 className="font-bold text-gray-900 dark:text-white mb-6">Product</h4>
               <ul className="space-y-4 text-sm text-gray-500 dark:text-gray-400">
                  <li><a href="#" className="hover:text-indigo-600">Editor</a></li>
                  <li><a href="#" className="hover:text-indigo-600">AI Assistant</a></li>
                  <li><a href="#" className="hover:text-indigo-600">Templates</a></li>
               </ul>
            </div>
            
            <div>
               <h4 className="font-bold text-gray-900 dark:text-white mb-6">Resources</h4>
               <ul className="space-y-4 text-sm text-gray-500 dark:text-gray-400">
                  <li><a href="#" className="hover:text-indigo-600">Documentation</a></li>
                  <li><a href="#" className="hover:text-indigo-600">Blog</a></li>
                  <li><a href="#" className="hover:text-indigo-600">Community</a></li>
               </ul>
            </div>
            
            <div>
               <h4 className="font-bold text-gray-900 dark:text-white mb-6">Company</h4>
               <ul className="space-y-4 text-sm text-gray-500 dark:text-gray-400">
                  <li><a href="#" className="hover:text-indigo-600">About</a></li>
                  <li><a href="#" className="hover:text-indigo-600">Careers</a></li>
                  <li><a href="#" className="hover:text-indigo-600">Legal</a></li>
               </ul>
            </div>
         </div>
         
         <div className="max-w-7xl mx-auto pt-8 border-t border-gray-200 dark:border-gray-800 flex flex-col md:flex-row justify-between items-center text-xs text-gray-400">
            <p>&copy; 2024 Codiium Inc. All rights reserved.</p>
            <div className="flex gap-6 mt-4 md:mt-0">
               <a href="#" className="hover:text-gray-900 dark:hover:text-white">Twitter</a>
               <a href="#" className="hover:text-gray-900 dark:hover:text-white">GitHub</a>
               <a href="#" className="hover:text-gray-900 dark:hover:text-white">Discord</a>
            </div>
         </div>
      </footer>
    </div>
  );
};

const LoginPage = () => {
  const navigate = useNavigate();
  const setUser = useEditorStore(state => state.setUser);
  const [error, setError] = useState('');
  
  // Email Auth State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      navigate('/dashboard');
    } catch (err: any) {
       console.error(err);
       let msg = err.message.replace('Firebase: ', '');
       if (err.code === 'auth/invalid-credential') msg = "Invalid email or password.";
       if (err.code === 'auth/email-already-in-use') msg = "Email already in use. Try logging in.";
       if (err.code === 'auth/weak-password') msg = "Password should be at least 6 characters.";
       if (err.code === 'auth/operation-not-allowed') msg = "Email login is currently disabled for this project.";
       setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      navigate('/dashboard');
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/unauthorized-domain') {
        setError(`Domain not authorized by Firebase. Click 'Continue as Guest' below to try the app anyway.`);
      } else {
        setError("Failed to sign in. " + err.message);
      }
    }
  };

  const handleGuestLogin = () => {
    setUser({
      uid: 'guest_user',
      email: 'guest@demo.com',
      displayName: 'Guest Builder',
      photoURL: '',
      isGuest: true
    });
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[var(--bg-color)] flex items-center justify-center p-4 transition-colors font-sans">
      <div className="bg-theme-card p-10 rounded-3xl shadow-2xl w-full max-w-md text-center border border-gray-100 dark:border-gray-700">
        <img src={LOGO_SRC} alt="Codiium" className="w-12 h-12 theme-logo mx-auto mb-6" />
        <h2 className="text-3xl font-bold mb-3 text-gray-900 dark:text-white">Welcome back</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-8">{isSignUp ? 'Create an account to start building' : 'Sign in to manage your projects'}</p>
        
        {error && <div className="mb-6 text-red-500 text-xs bg-red-50 dark:bg-red-900/20 p-3 rounded-lg text-left font-medium border border-red-100 dark:border-red-900/30">{error}</div>}

        {/* Email/Password Form */}
        <form onSubmit={handleEmailAuth} className="space-y-4 mb-8 text-left">
          <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wider">Email</label>
              <input 
                type="email" 
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-black dark:focus:ring-white outline-none transition-all dark:text-white"
                placeholder="you@example.com"
              />
          </div>
          <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wider">Password</label>
              <input 
                type="password" 
                required
                minLength={6}
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-black dark:focus:ring-white outline-none transition-all dark:text-white"
                placeholder="••••••••"
              />
          </div>
          <button 
            type="submit"
            disabled={loading}
            className="w-full bg-black dark:bg-white dark:text-black text-white py-3.5 rounded-[50px] font-bold hover:scale-[1.02] transition-transform disabled:opacity-50 mt-2"
          >
            {loading ? 'Processing...' : (isSignUp ? 'Sign Up with Email' : 'Log In')}
          </button>
          
          <div className="text-center text-xs pt-2">
            <button 
              type="button" 
              onClick={() => { setIsSignUp(!isSignUp); setError(''); }}
              className="text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white font-medium hover:underline transition-colors"
            >
              {isSignUp ? 'Already have an account? Log In' : 'Need an account? Sign Up'}
            </button>
          </div>
        </form>

        <div className="relative mb-8">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200 dark:border-gray-700"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-4 bg-white dark:bg-gray-800 text-gray-400 text-xs font-medium uppercase tracking-widest">Or continue with</span>
          </div>
        </div>

        <button 
          onClick={handleGoogleLogin}
          className="w-full bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-white py-3 rounded-[50px] font-bold hover:bg-gray-50 dark:hover:bg-gray-600 flex items-center justify-center gap-3 transition-colors mb-4"
        >
          <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="w-5 h-5" />
          Google
        </button>

        <button 
          onClick={handleGuestLogin}
          className="w-full bg-gray-100 dark:bg-gray-700/50 text-gray-600 dark:text-gray-400 py-3 rounded-[50px] font-bold hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-sm"
        >
          Continue as Guest
        </button>
      </div>
    </div>
  );
};

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, projectsList, fetchUserProjects, createNewProject, duplicateProject, isLoading, deleteProject, isOfflineMode } = useEditorStore();
  const [isCreating, setIsCreating] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOrder, setSortOrder] = useState<'date' | 'name'>('date');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchUserProjects();
    }
  }, [user]);

  // Close menus on click outside
  useEffect(() => {
    const closeMenu = () => setOpenMenuId(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  const handleCreate = async (templateId?: string) => {
    setIsCreating(true);
    try {
      const template = DASHBOARD_TEMPLATES.find(t => t.id === templateId)?.root;
      const id = await createNewProject(templateId === 'blank' ? "My New Site" : `My ${DASHBOARD_TEMPLATES.find(t => t.id === templateId)?.name || 'Site'}`, template);
      navigate(`/editor/${id}`);
    } catch (e) {
      console.error(e);
      alert("Error creating project");
    } finally {
      setIsCreating(false);
    }
  };

  const handleDuplicate = async (e: React.MouseEvent, projectId: string) => {
      e.stopPropagation();
      setOpenMenuId(null);
      await duplicateProject(projectId);
  };

  const handleDeleteConfirm = async () => {
    if (projectToDelete) {
        await deleteProject(projectToDelete.id);
        setProjectToDelete(null);
    }
  };

  const handleLogout = async () => {
    if (user?.isGuest) {
        useEditorStore.getState().setUser(null);
    } else {
        await signOut(auth);
    }
    navigate('/');
  };

  // Filter and Sort Logic
  const filteredProjects = projectsList
    .filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()))
    .sort((a, b) => {
        if (sortOrder === 'date') {
            return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        } else {
            return a.name.localeCompare(b.name);
        }
    });

  return (
    <div className="min-h-screen bg-[var(--bg-color)] transition-colors font-sans">
      <nav className="bg-theme-card border-b dark:border-gray-700 px-8 py-5 flex justify-between items-center sticky top-0 z-10 shadow-sm">
        <Link to="/" className="flex items-center gap-2 group">
             <img src={LOGO_SRC} alt="Codiium" className="w-8 h-8 theme-logo group-hover:scale-110 transition-transform" />
             <span className="font-bold text-xl text-gray-900 dark:text-white tracking-tight">Codiium</span>
        </Link>
        <div className="flex items-center gap-6">
          <div 
             className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 p-2 rounded-xl transition-all" 
             onClick={() => navigate('/profile')} 
             title="Manage Profile"
          >
             <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 p-[2px]">
               <div className="w-full h-full rounded-full bg-white dark:bg-gray-800 overflow-hidden relative">
                   {user?.photoURL ? (
                     <img src={user.photoURL} alt="Avatar" className="w-full h-full object-cover" />
                   ) : (
                     <div className="w-full h-full flex items-center justify-center text-indigo-700 dark:text-indigo-300 font-bold text-xs">{user?.displayName?.[0] || 'U'}</div>
                   )}
               </div>
             </div>
             <div className="flex flex-col items-start mr-2">
               <span className="text-sm font-bold text-gray-800 dark:text-white leading-none mb-1">{user?.displayName || 'User'}</span>
               {user?.isGuest ? (
                   <span className="text-[10px] text-gray-500 bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded-full font-medium">Guest</span>
               ) : (
                   <span className="text-[10px] text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 px-1.5 py-0.5 rounded-full font-medium">Pro Plan</span>
               )}
             </div>
          </div>
          <button onClick={handleLogout} className="text-gray-400 hover:text-red-500 transition-colors" title="Logout">
              <span className="material-icons">logout</span>
          </button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-12">
        {/* Templates Section */}
        <div className="mb-12">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Start with a template</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
                {DASHBOARD_TEMPLATES.map(t => (
                    <button 
                        key={t.id}
                        onClick={() => handleCreate(t.id)}
                        disabled={isCreating}
                        className="flex flex-col items-start group text-left"
                    >
                        <div className="w-full aspect-[4/3] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl flex items-center justify-center mb-3 group-hover:border-indigo-500 group-hover:shadow-lg transition-all overflow-hidden relative">
                            <span className="material-icons text-4xl text-gray-300 dark:text-gray-600 group-hover:text-indigo-500 transition-colors">{t.icon}</span>
                            {/* Overlay */}
                            <div className="absolute inset-0 bg-indigo-600/0 group-hover:bg-indigo-600/5 transition-colors"></div>
                        </div>
                        <span className="text-sm font-bold text-gray-700 dark:text-gray-300 group-hover:text-indigo-600 transition-colors">{t.name}</span>
                    </button>
                ))}
            </div>
        </div>

        <div className="w-full border-t border-gray-200 dark:border-gray-800 mb-10"></div>

        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-end md:items-center mb-8 gap-4">
            <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight mb-1">Your Projects</h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">Manage your websites and prototypes.</p>
            </div>
        </div>

        {/* Filters & Search */}
        <div className="flex flex-col sm:flex-row gap-4 mb-10 bg-theme-card p-2 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
            <div className="flex-1 relative group">
                <span className="material-icons absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors">search</span>
                <input 
                    type="text" 
                    placeholder="Search projects..." 
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 bg-transparent outline-none text-gray-700 dark:text-gray-200 font-medium"
                />
            </div>
            <div className="flex items-center gap-3 border-l dark:border-gray-700 pl-4 pr-4">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Sort By</span>
                <select 
                    value={sortOrder} 
                    onChange={(e) => setSortOrder(e.target.value as any)}
                    className="bg-gray-50 dark:bg-gray-700/50 text-sm font-bold text-gray-700 dark:text-white outline-none cursor-pointer py-2 px-3 rounded-lg border-none hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                    <option value="date">Last Edited</option>
                    <option value="name">Name (A-Z)</option>
                </select>
            </div>
        </div>

        {isLoading && projectsList.length === 0 ? (
          <div className="text-center py-32 text-gray-400 animate-pulse">
              <span className="material-icons text-4xl mb-4 opacity-50">hourglass_empty</span>
              <p>Loading your projects...</p>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="text-center py-32 bg-theme-card rounded-3xl border-2 border-dashed border-gray-200 dark:border-gray-700">
            <div className="w-16 h-16 bg-gray-50 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                 <span className="material-icons text-gray-400 text-2xl">folder_off</span>
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No projects found</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-sm mx-auto">
                {searchTerm ? `No results for "${searchTerm}"` : "Create your first website to get started building something amazing."}
            </p>
            {!searchTerm && (
                <button onClick={() => handleCreate('blank')} className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline">Create New Project</button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredProjects.map(p => (
              <div 
                key={p.id} 
                onClick={() => navigate(`/editor/${p.id}`)} 
                className="bg-theme-card rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden cursor-pointer hover:shadow-xl hover:-translate-y-1 transition-all group relative duration-300"
              >
                {/* Thumbnail */}
                <div className="h-48 bg-gray-100 dark:bg-gray-900 relative flex items-center justify-center text-gray-300 dark:text-gray-600 overflow-hidden">
                  {p.thumbnail ? (
                    <img src={p.thumbnail} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-gray-50 to-gray-200 dark:from-gray-800 dark:to-gray-900 flex items-center justify-center">
                         <span className="material-icons text-5xl opacity-20">web_asset</span>
                    </div>
                  )}
                  {/* Overlay on hover */}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors" />
                  
                  {/* Menu Button */}
                  <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                       <button 
                        onClick={(e) => { e.stopPropagation(); setOpenMenuId(openMenuId === p.id ? null : p.id); }}
                        className="p-2 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 rounded-full shadow-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-all"
                      >
                        <span className="material-icons text-sm">more_horiz</span>
                      </button>
                      
                      {openMenuId === p.id && (
                          <div className="absolute top-full right-0 mt-2 w-40 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-100 dark:border-gray-700 py-1 z-20 animate-fade-in origin-top-right">
                              <button 
                                onClick={(e) => handleDuplicate(e, p.id)}
                                className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2"
                              >
                                  <span className="material-icons text-sm">content_copy</span>
                                  Duplicate
                              </button>
                              <button 
                                onClick={(e) => { e.stopPropagation(); setProjectToDelete(p); setOpenMenuId(null); }}
                                className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2"
                              >
                                  <span className="material-icons text-sm">delete</span>
                                  Delete
                              </button>
                          </div>
                      )}
                  </div>
                </div>
                
                {/* Info */}
                <div className="p-6">
                  <h3 className="font-bold text-lg text-gray-900 dark:text-white truncate mb-1">{p.name}</h3>
                  <div className="flex justify-between items-center mt-3">
                      <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">
                        {new Date(p.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                      <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-1 rounded-md">
                        v1.0
                      </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      
      {projectToDelete && (
        <DeleteConfirmationModal 
            projectName={projectToDelete.name}
            onConfirm={handleDeleteConfirm}
            onCancel={() => setProjectToDelete(null)}
            isDeleting={isLoading}
        />
      )}
    </div>
  );
};

const App: React.FC = () => {
  const setUser = useEditorStore(state => state.setUser);
  const user = useEditorStore(state => state.user);
  const theme = useEditorStore(state => state.theme);
  const [init, setInit] = useState(false);

  // Theme Logic
  useEffect(() => {
    const root = window.document.documentElement;
    const body = window.document.body;
    
    // Remove previous classes
    root.classList.remove('light', 'dark');
    body.classList.remove('light-theme', 'dark-theme');
    
    let activeTheme = theme;
    if (theme === 'system') {
      activeTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    // Apply Tailwind class
    root.classList.add(activeTheme);
    // Apply User's CSS Variable theme class
    body.classList.add(`${activeTheme}-theme`);

  }, [theme]);

  useEffect(() => {
    // If we are already logged in as guest, don't wait for firebase
    if (user?.isGuest) {
        setInit(true);
        return;
    }

    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) {
        setUser({
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || user.email?.split('@')[0] || 'User',
          photoURL: user.photoURL || undefined
        });
      } else {
        setUser(null);
      }
      setInit(true);
    });
    return () => unsub();
  }, [setUser]);

  if (!init) return <div className="min-h-screen flex items-center justify-center text-gray-500 bg-[var(--bg-color)] font-sans">Loading Codiium...</div>;

  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<LoginPage />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/editor/:projectId" element={<Editor />} />
        {/* NEW ROUTE FOR LIVE SITE */}
        <Route path="/site/:projectId" element={<LiveSite />} />
      </Routes>
    </HashRouter>
  );
};

export default App;