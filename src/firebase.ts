import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// ==========================================
// FIREBASE CONFIGURATION GUIDE
// ==========================================
// AI Studio has automatically provisioned a database instance for the development preview.
// If you are deploying this application on Netlify or custom hosting, you can replace 
// the object below with your own Firebase Web Project configuration credentials.
// ==========================================
const customFirebaseConfig = {
  apiKey: "AIzaSyC_wSXu2AEfgAHB1_L3DeX9GT7fc-oEu8g",
  authDomain: "sumeyraturgay.firebaseapp.com",
  projectId: "sumeyraturgay",
  storageBucket: "sumeyraturgay.firebasestorage.app",
  messagingSenderId: "156386512893",
  appId: "1:156386512893:web:0a57ded5be36cb19075394",
  firestoreDatabaseId: undefined
};

// Auto-fallback load of development config for the instant preview in AI Studio
import appletConfig from '../firebase-applet-config.json';

const isCustomConfig = !!customFirebaseConfig.apiKey && customFirebaseConfig.apiKey.trim() !== "";

const activeConfig = isCustomConfig ? {
  apiKey: customFirebaseConfig.apiKey,
  authDomain: customFirebaseConfig.authDomain,
  projectId: customFirebaseConfig.projectId,
  storageBucket: customFirebaseConfig.storageBucket,
  messagingSenderId: customFirebaseConfig.messagingSenderId,
  appId: customFirebaseConfig.appId,
  firestoreDatabaseId: customFirebaseConfig.firestoreDatabaseId || undefined
} : appletConfig;

const app = initializeApp(activeConfig);
export const db = activeConfig.firestoreDatabaseId 
  ? getFirestore(app, activeConfig.firestoreDatabaseId)
  : getFirestore(app);
export const auth = getAuth(app);

// Standard error handling mechanism demanded by the firebase-integration skill
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous
    },
    operationType,
    path
  };
  console.error('Firestore Action Failed: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
