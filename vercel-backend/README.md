# HUMU AI — Pure Node.js API Backend (`api/index.js` + `server.js`)

এই প্যাকেজটি সম্পূর্ণ **Plain Node.js (`.js`)** ফরম্যাটে তৈরি—কোনো TypeScript বা বিল্ড স্টেপ লাগবে না। আপনি এটি **Vercel** অথবা যেকোনো **Node.js সার্ভারে (Render / Railway / VPS / Local)** সরাসরি রান করতে পারবেন।

---

## অপশন ১: Vercel-এ রান করা (`api/index.js`)
1. ZIP ফাইলটি Extract করে GitHub-এ আপলোড করুন বা Vercel CLI ব্যবহার করুন।
2. [vercel.com](https://vercel.com)-এ **Add New Project** দিয়ে ফোল্ডার/রিপো সিলেক্ট করুন।
3. **Environment Variables**-এ যোগ করুন:
   - **Name**: `GEMINI_API_KEY`
   - **Value**: আপনার Gemini API Key (`https://aistudio.google.com/api-keys`)
4. **Deploy** চাপুন। পাওয়া URL-টি HUMU AI অ্যাপের **Settings > Hosted backup server (APK)**-এ বসান।

---

## অপশন ২: সাধারণ Node.js সার্ভারে রান করা (`server.js`)
Render, Railway, VPS বা পিসিতে চালাতে:
```bash
npm install
# .env ফাইলে GEMINI_API_KEY=your_key লিখুন অথবা হোস্টিং প্যানেলের Env Vars-এ দিন
npm start
```
এটি `server.js` দিয়ে সব REST API (`/api/chat`, `/api/jarvis`, `/api/tts`, `/api/weather`, ইত্যাদি) এবং রিয়েল-টাইম WebSocket Live Call (`/api/live`) একসাথে চালু করবে।
