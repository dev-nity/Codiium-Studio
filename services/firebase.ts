import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCh2OLSWEIWoorQQYRt3hy2_0n8J3c_MiM",
  authDomain: "websocial-b6063.firebaseapp.com",
  databaseURL: "https://websocial-b6063-default-rtdb.firebaseio.com",
  projectId: "websocial-b6063",
  storageBucket: "websocial-b6063.appspot.com",
  messagingSenderId: "601256181755",
  appId: "1:601256181755:web:ba0a4be52b52c9eaedd55e",
  measurementId: "G-WJPB3PE24Y"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();