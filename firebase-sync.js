// Firebase giriş (e-posta/şifre) ve Firestore senkronu.
// Her kullanıcının verisi users/{uid}/data/app belgesinde tutulur.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const LOCAL_KEYS = ['namazTakip', 'konum', 'lastPage', 'fontScale', 'timesCache', 'city'];
let uid = null;
let pushTimer = null;

const configured = !firebaseConfig.apiKey.startsWith('BURAYA');

if (!configured) {
  window.cloud = {
    login: () => Promise.reject(new Error('Firebase ayarları yapılmadı.')),
    register: () => Promise.reject(new Error('Firebase ayarları yapılmadı.')),
    logout: () => {},
    push: () => {}
  };
  window.dispatchEvent(new CustomEvent('cloud-error', {
    detail: 'Firebase ayarları henüz yapılmadı (firebase-config.js dosyasını doldur).'
  }));
} else {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  const readLocal = key => { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } };
  const userRef = u => doc(db, 'users', u, 'data', 'app');

  function localPayload() {
    const tr = readLocal('namazTakip') || {};
    return {
      days: tr.days || {},
      kaza: tr.kaza || {},
      konum: readLocal('konum'),
      lastPage: readLocal('lastPage'),
      fontScale: readLocal('fontScale'),
      updatedAt: serverTimestamp()
    };
  }

  // Giriş yapılınca: bulutta veri varsa yerele indirilir, yoksa yerel veri buluta yüklenir.
  async function syncOnLogin(user) {
    uid = user.uid;
    try {
      const snap = await getDoc(userRef(uid));
      if (snap.exists()) {
        const d = snap.data();
        localStorage.setItem('namazTakip', JSON.stringify({ days: d.days || {}, kaza: d.kaza || {} }));
        if (d.konum) localStorage.setItem('konum', JSON.stringify(d.konum));
        if (d.lastPage) localStorage.setItem('lastPage', JSON.stringify(d.lastPage));
        if (d.fontScale) localStorage.setItem('fontScale', JSON.stringify(d.fontScale));
        window.dispatchEvent(new CustomEvent('cloud-pulled'));
      } else {
        await setDoc(userRef(uid), localPayload());
      }
    } catch (e) {
      console.warn('Senkron hatası, yerel veri kullanılıyor.', e);
    }
  }

  // Değişiklikleri kısa bir gecikmeyle buluta yazar (son yazan kazanır).
  function push() {
    if (!uid) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      setDoc(userRef(uid), localPayload(), { merge: true }).catch(e => console.warn('Yazma hatası', e));
    }, 700);
  }

  onAuthStateChanged(auth, async user => {
    if (user) {
      await syncOnLogin(user);
      window.dispatchEvent(new CustomEvent('cloud-ready', { detail: { email: user.email } }));
    } else {
      uid = null;
      window.dispatchEvent(new CustomEvent('cloud-out'));
    }
  });

  window.cloud = {
    login: (email, pass) => signInWithEmailAndPassword(auth, email, pass),
    register: (email, pass) => createUserWithEmailAndPassword(auth, email, pass),
    logout: async () => {
      await signOut(auth);
      LOCAL_KEYS.forEach(k => localStorage.removeItem(k));
      location.reload();
    },
    push
  };
}
