PRIVATE — SETUP GUIDE

Is folder mein ye files hain:
- index.html: login aur chat screen
- style.css: responsive dark design
- app.js: Firebase login, messaging, blue ticks, temporary cleanup
- firebase-config.js: Firebase web config aur allowed UIDs
- firestore.rules: database access rules

IMPORTANT:
1) Firebase Console mein Authentication → Sign-in method → Email/Password enable karo.
2) Authentication → Users mein dono accounts banao. Dono ke email/password yahin set honge.
3) Dono accounts ki UID copy karo.
4) firebase-config.js mein Firebase Web App config aur dono UIDs paste karo.
5) firestore.rules mein bhi wahi dono UIDs paste karke Firestore Rules publish karo.
6) Folder ko VS Code mein open karo. index.html par right-click → Open with Live Server.
7) Live Server ka URL browser mein open karo.

SECURITY:
- Password kabhi JavaScript file, GitHub code, ya Firestore document mein mat likhna.
- Firebase config web app ke liye hota hai; asli access control Firestore Rules aur Authentication se hota hai.
- Sirf do allowed UIDs ko rules mein rakho.
- GitHub Pages par repository public ho sakti hai; private code ki zarurat ho to hosting/access model alag se choose karo.

IMPORTANT PRIVACY / BEHAVIOUR LIMITATIONS:
- This starter clears the shared room on login, logout, and page reload, and attempts cleanup on tab close.
- Browser tab-close cleanup is best-effort only: browsers can stop a page before an asynchronous database delete completes.
- Because the room is cleared on a new login/reload, an offline recipient may lose messages before reading them. This conflicts with guaranteed offline delivery.
- Blue double ticks indicate that the receiving account opened the message. Messages are not instantly deleted after the tick in this starter, so the tick remains visible. If you require deletion immediately after reading, the tick may disappear along with the message.
- For reliable offline delivery AND deletion only after reading, we need a per-user delivery/receipt design and a clearly chosen expiry rule.

TEST:
A. Login with account 1 in one browser and account 2 in another.
B. Send a test message and check single/double ticks.
C. Test logout and reload only after confirming the current deletion policy.
D. Check Firestore Rules before sharing the link.

This is a starter project. Replace placeholders before use.
