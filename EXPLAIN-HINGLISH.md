# FlowBoard Project Management Tool — Simple Hinglish Explanation

Ye file sirf tumhare samajhne ke liye hai (interview/viva preparation). GitHub par daalna hai ya nahi, ye tum decide karna.

## Project kya hai?

Ye ek team ke kaam ko organise karne wala tool hai, Trello jaisa. Tum project bana sakte ho, usme tasks daal sakte ho, task kisi team member ko assign kar sakte ho, task ko "To Do" se "In Progress" aur "Done" column me move kar sakte ho, aur task par comments me discussion kar sakte ho.

Demo login: `demo@example.com` / `demo1234` — isse login karte hi ek ready demo project dikhega.

## 3 hisse samjho: Frontend, Backend, Database

### 1. Frontend (`public/index.html`)
- Ye browser me dikhne wala page hai: login form, project cards, 3 column wala kanban board.
- Ek hi HTML file me CSS (dark + gold premium design) aur JavaScript (saare buttons ka kaam) hai.
- Task ke neeche diye ← / → buttons se task dusre column me jaata hai. Desktop par task card ko drag karke dusre column me chhod sakte ho, aur har device par ← / → buttons bhi hain.
- Frontend data backend se `fetch()` call karke mangta hai, khud kuch store nahi karta (sirf login token `localStorage` me rakhta hai).

### 2. Backend (`server.js`, Express.js)
- Server `localhost:3002` par chalta hai aur API routes deta hai, jaise `POST /api/projects` (project banao), `PATCH /api/tasks/:id` (task ka status/assignee badlo).
- **Access control backend me hai:** tum sirf wahi projects dekh sakte ho jinke tum owner ya member ho. Koi dusra user tumhara project URL guess karke bhi nahi khol sakta, backend mana kar dega.
- Task delete sirf task banane wala (creator) ya project owner kar sakta hai. Ye check bhi backend me hota hai, sirf button chhupana kaafi nahi hota.
- Jab tum kisi ko task assign karte ho, backend use project ka member bhi bana deta hai taaki wo board dekh sake.

### 3. Database (`data/db.json`)
- Users, projects, tasks, comments, sessions — sab ek JSON file me save hote hain.
- Pehli baar server chalane par file khud banti hai aur demo user + demo project + 4 tasks seed ho jaate hain, taaki page khaali na dikhe.
- Har change (naya task, naya comment) par backend file dobara likh deta hai.

## Auth (Login/Register) kaise kaam karta hai?

- **Password kabhi plain text me save nahi hota.** Register par password `crypto.scrypt` se hash hota hai, saath me random "salt" milta hai. Database me sirf hash + salt jaata hai. Demo account ka password bhi isi tarah hashed save hota hai.
- Login success par server ek lamba random **token** deta hai. Frontend use `localStorage` me rakhta hai aur har request me `Authorization: Bearer <token>` header bhejta hai. Bina token ke koi project/task API kaam nahi karegi.

## Ek task ka full flow

1. Tum project kholte ho, frontend backend se us project ke tasks mangta hai.
2. "New Task" se task banate ho aur kisi ko assign karte ho.
3. Kaam shuru hone par "In Progress →" button dabate ho, backend status update kar deta hai.
4. Task par click karke comment likhte ho, team wahi discussion padhti hai.
5. Kaam khatam ho to task "Done" column me chala jaata hai aur project ki progress bar badh jaati hai.

## 5 Interview Lines (Simple English)

1. "I built a kanban project management tool using Node.js, Express, and vanilla JavaScript."
2. "Users can create projects, assign tasks to team members, and track work in three columns."
3. "Passwords are hashed with scrypt and a random salt, so they are never stored in plain text."
4. "The backend checks permissions, so users can only access projects they belong to."
5. "I used a JSON file as the database, seeded with a demo account on the first run."

## Naye features (23 Dec 2026 review ke baad)
- Har task ki priority hai: High (laal), Medium (peela), Low (neela). Due date bhi de sakte ho, date nikal jaye to "Overdue" laal dikhta hai.
- Board ke upar progress patti hai: kitne task done hue, kitne percent kaam hua.
- "Team Members" button se baad me bhi naye member jod sakte ho. Member ko pehle account banana padega.
- Apna banaya project delete bhi kar sakte ho (sirf owner). Dusre ka project delete nahi hoga, backend rok dega.
- Board par task search aur priority filter hai.
- Task kholne par title, description, priority, due date sab badal sakte ho.
- Security: koi task ke naam me galat code likhe to wo page par chalega nahi, sirf text dikhega (XSS protection).

## Live Demo link (GitHub Pages)
- Live link: https://mohanrathodmr.github.io/CodeAlpha_ProjectManagementTool/
- GitHub Pages par server (backend) nahi chalta, isliye wahan app **Live Demo mode** me chalta hai: upar gold "LIVE DEMO" badge dikhta hai, aur data sirf visitor ke browser (localStorage) me save hota hai. Demo login (demo@example.com / demo1234), projects, board, task banana/move/comment/delete, team member jodna — sab wahan bhi kaam karta hai.
- Asli full stack version ke liye `npm start` chalao: app khud backend pehchan leta hai aur real API use karta hai, demo mode nahi aata.
- Root wali `index.html` GitHub Pages ke liye hai, ye `public/index.html` ki copy hai. Dono ko hamesha ek jaisa rakho.
