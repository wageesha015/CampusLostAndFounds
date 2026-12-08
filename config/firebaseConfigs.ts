
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Firebase configuration
const firebaseConfig = {

  apiKey: "AIzaSyAbG3xzP5VVFSCVH_gPEm-iPRfuvoCuShA",

  authDomain: "campuslostandfound-47bf5.firebaseapp.com",

  projectId: "campuslostandfound-47bf5",

  storageBucket: "campuslostandfound-47bf5.firebasestorage.app",

  messagingSenderId: "671559458312",

  appId: "1:671559458312:web:12b6dcc785c6ab9acdbbbd",

  measurementId: "G-S423RF69MD"

};


const app = initializeApp(firebaseConfig);


export const db = getFirestore(app);
