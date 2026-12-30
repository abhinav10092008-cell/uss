import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore, collection, addDoc, query, orderBy, onSnapshot,
  serverTimestamp, doc, updateDoc, deleteDoc, getDocs, writeBatch
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig, allowedUids } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const roomRef = collection(db, "privateRoom", "twoUsers", "messages");

const $ = (id) => document.getElementById(id);
let stopMessages = null;
let currentUid = null;
let currentEmail = null;
let cleaning = false;

function showLogin() {
  $("loginView").classList.remove("hidden");
  $("chatView").classList.add("hidden");
}
function showChat() {
  $("loginView").classList.add("hidden");
  $("chatView").classList.remove("hidden");
}
function setStatus(message) { $("status").textContent = message; }

async function clearRoom() {
  if (cleaning) return;
  cleaning = true;
  try {
    const snapshot = await getDocs(roomRef);
    if (!snapshot.empty) {
      const batch = writeBatch(db);
      snapshot.docs.forEach((item) => batch.delete(item.ref));
      await batch.commit();
    }
  } finally {
    cleaning = false;
  }
}

function renderMessage(item) {
  const data = item.data();
  const wrap = document.createElement("div");
  wrap.className = "bubble" + (data.senderUid === currentUid ? " mine" : "");
  const body = document.createElement("div");
  body.textContent = data.text || "";
  const meta = document.createElement("span");
  meta.className = "meta";
  const time = data.createdAt?.toDate ? data.createdAt.toDate().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}) : "";
  const tick = data.senderUid === currentUid ? (data.seenByOther ? " · ✓✓" : " · ✓") : "";
  meta.textContent = time + tick;
  wrap.append(body, meta);
  $("messages").appendChild(wrap);
}

function watchMessages() {
  if (stopMessages) stopMessages();
  const q = query(roomRef, orderBy("createdAt", "asc"));
  stopMessages = onSnapshot(q, async (snapshot) => {
    $("messages").replaceChildren();
    for (const item of snapshot.docs) {
      const data = item.data();
      if (data.senderUid !== currentUid && !data.seenByOther) {
        // Mark the incoming message as seen; sender sees blue double ticks.
        await updateDoc(doc(db, "privateRoom", "twoUsers", "messages", item.id), {
          seenByOther: true,
          seenAt: serverTimestamp()
        }).catch(console.error);
      }
      renderMessage(item);
    }
    $("messages").scrollTop = $("messages").scrollHeight;
    setStatus(navigator.onLine ? "Connected" : "Offline — messages may not send");
  }, (error) => {
    console.error(error);
    setStatus("Chat connection error. Check Firebase settings and rules.");
  });
}

$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  $("loginError").textContent = "";
  $("loginButton").disabled = true;
  try {
    const credential = await signInWithEmailAndPassword(auth, $("email").value.trim(), $("password").value);
    if (!allowedUids.includes(credential.user.uid)) {
      await signOut(auth);
      throw new Error("This account is not one of the two allowed accounts.");
    }
    // Clear the previous temporary session's messages before entering.
    
    $("loginForm").reset();
  } catch (error) {
    $("loginError").textContent = error.message;
  } finally {
    $("loginButton").disabled = false;
  }
});

$("messageForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = $("messageInput").value.trim();
  if (!text || !currentUid) return;
  $("sendButton").disabled = true;
  try {
    await addDoc(roomRef, {
      text,
      senderUid: currentUid,
      senderEmail: currentEmail,
      seenByOther: false,
      createdAt: serverTimestamp()
    });
    $("messageInput").value = "";
  } catch (error) {
    setStatus("Could not send. Check your connection and Firebase rules.");
    console.error(error);
  } finally {
    $("sendButton").disabled = false;
  }
});

async function leaveChat() {
  if (stopMessages) { stopMessages(); stopMessages = null; }
  try { await clearRoom(); } catch (error) { console.error(error); }
  try { await signOut(auth); } catch (error) { console.error(error); }
  currentUid = null;
  currentEmail = null;
  $("loginForm").reset();
  showLogin();
}

$("logoutButton").addEventListener("click", leaveChat);

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    currentUid = null;
    currentEmail = null;
    showLogin();
    return;
  }
  if (!allowedUids.includes(user.uid)) {
    await signOut(auth);
    $("loginError").textContent = "This account is not allowed.";
    showLogin();
    return;
  }
  currentUid = user.uid;
  currentEmail = user.email || "";
  $("accountLabel").textContent = currentEmail;
  // A reload starts a fresh temporary chat session and clears old messages.
  await clearRoom();
  showChat();
  watchMessages();
});

// Best-effort cleanup when the page is being hidden. Browsers may terminate
// a page before asynchronous Firestore operations finish; this is not guaranteed.

window.addEventListener("beforeunload", () => {
  $("email").value = "";
  $("password").value = "";
});
window.addEventListener("online", () => setStatus("Connected"));
window.addEventListener("offline", () => setStatus("Offline — messages may not send"));
