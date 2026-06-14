# คู่มือติดตั้ง Youhap คำนวณค่าเดินทาง ลงมือถือ Android

คู่มือนี้พาคุณตั้งแต่นำโค้ดขึ้นออนไลน์ จนติดตั้งแอปเป็นไอคอนบนหน้าจอมือถือ
Android ได้จริง

> ศัพท์ในหน้าจอ Vercel / Render / GitHub เป็นภาษาอังกฤษ คู่มือนี้จึงคงชื่อปุ่ม
> และช่องตั้งค่าไว้เป็นภาษาอังกฤษ เพื่อให้กดตามได้ตรง ๆ

---

## ภาพรวม — อะไรไปอยู่ที่ไหน

```
มือถือ Android (Chrome / PWA)
        │  เรียกผ่าน https
        ▼
Frontend (เว็บแอป)  →  Backend (ตัวกลาง)  →  OpenRouteService
   อยู่บน Vercel          อยู่บน Render          (แผนที่ + เส้นทาง)
                       เก็บ ORS_API_KEY
                       เก็บประวัติ/ตั้งค่า (SQLite)
```

- **Frontend** = หน้าจอที่ใช้งานจริง ติดตั้งลงมือถือได้ (PWA) → วางบน **Vercel**
- **Backend** = ตัวกลางที่ถือกุญแจ ORS และฐานข้อมูล → วางบน **Render**
- ทั้งสองที่ให้ **HTTPS ฟรีอัตโนมัติ** ซึ่งจำเป็นต่อ GPS และการติดตั้ง PWA

---

## สิ่งที่ต้องเตรียม (ทำครั้งเดียว)

1. บัญชี **GitHub** — https://github.com (ใช้เก็บโค้ด)
2. บัญชี **Render** — https://render.com (สมัครด้วย GitHub ได้เลย)
3. บัญชี **Vercel** — https://vercel.com (สมัครด้วย GitHub ได้เลย)
4. **ORS_API_KEY** ของ OpenRouteService — มีอยู่แล้วในไฟล์ `backend/.env`
   (ถ้ายังไม่มี ขอฟรีที่ https://openrouteservice.org/dev/#/signup)
5. **Git** ติดตั้งบนคอมพิวเตอร์ — ตรวจด้วยคำสั่ง `git --version`

---

## ขั้นตอน 0 — นำโค้ดขึ้น GitHub

ตอนนี้โฟลเดอร์ยังไม่ใช่ git repo ทำตามนี้ (รันในโฟลเดอร์โปรเจกต์):

```bash
git init
git add .
git commit -m "Youhap transport calculator"
```

> ก่อน commit ตรวจว่ามีไฟล์ `.gitignore` (มีอยู่แล้ว) เพื่อไม่ให้ `.env` และ
> `node_modules` หลุดขึ้น GitHub — **ห้ามนำ ORS_API_KEY ขึ้น GitHub เด็ดขาด**

จากนั้นสร้าง repo เปล่าบน GitHub (เช่นชื่อ `youhap-transport`) แล้วเชื่อม:

```bash
git remote add origin https://github.com/<ชื่อคุณ>/youhap-transport.git
git branch -M main
git push -u origin main
```

---

## ขั้นตอน 1 — Deploy Backend บน Render

1. เข้า https://dashboard.render.com → **New +** → **Web Service**
2. เลือก repo `youhap-transport` ที่เพิ่ง push ขึ้นไป
3. ตั้งค่าดังนี้:

   | ช่อง | ค่าที่กรอก |
   |------|-----------|
   | **Name** | `youhap-backend` (ตั้งชื่ออะไรก็ได้) |
   | **Region** | `Singapore` (ใกล้ไทยที่สุด) |
   | **Branch** | `main` |
   | **Root Directory** | *(เว้นว่าง = ใช้ราก repo)* |
   | **Runtime** | `Node` |
   | **Build Command** | `npm install && npm run build --workspace=backend` |
   | **Start Command** | `npm run start --workspace=backend` |
   | **Instance Type** | `Free` (เริ่มต้นพอ) |

4. เลื่อนลงไปที่ **Environment Variables** → กด **Add Environment Variable**:

   | Key | Value |
   |-----|-------|
   | `ORS_API_KEY` | *(คีย์ ORS ของคุณ — คัดลอกจาก `backend/.env`)* |

   > ไม่ต้องตั้ง `PORT` — Render กำหนดให้เองและโค้ดอ่านค่าให้อัตโนมัติ

5. กด **Create Web Service** แล้วรอจน build เสร็จ (เห็นคำว่า **Live**)
6. **คัดลอก URL** ของ backend ที่ได้ เช่น
   `https://youhap-backend.onrender.com` — จะใช้ในขั้นตอนถัดไป
7. ทดสอบโดยเปิด `https://youhap-backend.onrender.com/api/health`
   ในเบราว์เซอร์ ต้องเห็น `{"ok":true}`

> **สำคัญเรื่องการเก็บข้อมูล:** Render แพ็กเกจ Free จะ **ล้างไฟล์ทุกครั้งที่
> deploy ใหม่** ทำให้ประวัติการเดินทางและ **ค่าตั้งจุดเริ่มต้น (เช่นพิกัดบ้าน
> ที่แก้ไว้)** หายได้ ถ้าต้องการให้ข้อมูลอยู่ถาวร ให้เพิ่ม **Persistent Disk**
> (ต้องเป็นแพ็กเกจเสียเงิน): ไปที่แท็บ **Disks** → **Add Disk** →
> ตั้ง **Mount Path** = `/var/data` แล้วเพิ่ม Environment Variable อีกตัว
> `DB_PATH` = `/var/data/youhap.sqlite`
> หากยังไม่อยากเสียเงิน ใช้ Free ได้ แต่ให้แก้พิกัดบ้านในแอปใหม่หลัง deploy
> แต่ละครั้ง

---

## ขั้นตอน 2 — Deploy Frontend บน Vercel

1. เข้า https://vercel.com/new → เลือก repo `youhap-transport`
2. ที่หน้า **Configure Project** ตั้งค่าดังนี้:

   | ช่อง | ค่าที่กรอก |
   |------|-----------|
   | **Framework Preset** | `Vite` |
   | **Root Directory** | *(เว้นไว้เป็นราก `./` — อย่าเลือก `frontend`)* |
   | **Build Command** | `npm run build --workspace=frontend` |
   | **Output Directory** | `frontend/dist` |
   | **Install Command** | `npm install` |

3. เปิดหัวข้อ **Environment Variables** เพิ่ม:

   | Key | Value |
   |-----|-------|
   | `VITE_API_BASE_URL` | URL ของ Render จากขั้นตอน 1 เช่น `https://youhap-backend.onrender.com` |

   > ใส่ให้ตรง ห้ามมี `/` ปิดท้าย

4. กด **Deploy** รอจนเสร็จ จะได้ URL เช่น `https://youhap-transport.vercel.app`
5. เปิด URL นี้บนคอมพิวเตอร์ก่อนเพื่อตรวจว่าเรียกแผนที่และคำนวณราคาได้

> ถ้าค้นหาที่อยู่แล้วไม่ขึ้นผล ให้กลับไปตรวจว่า `VITE_API_BASE_URL` ตรงกับ URL
> ของ Render และ backend ขึ้นสถานะ **Live**

---

## ขั้นตอน 3 — ติดตั้งลงมือถือ Android

1. เปิด **Google Chrome** บนมือถือ
2. พิมพ์ URL ของ Vercel เช่น `https://youhap-transport.vercel.app`
3. แตะปุ่มเมนู **⋮** (จุดสามจุดมุมขวาบน)
4. เลือก **"ติดตั้งแอป"** หรือ **"เพิ่มไปยังหน้าจอหลัก" (Add to Home screen)**
5. ยืนยัน → จะมีไอคอน Youhap โผล่บนหน้าจอหลักเหมือนแอปทั่วไป
6. เปิดแอปจากไอคอน ครั้งแรกแตะ **"ตำแหน่งปัจจุบัน"** ระบบจะถามสิทธิ์ GPS →
   เลือก **"อนุญาต / Allow"**

เสร็จแล้ว ใช้งานได้เหมือนแอปติดเครื่อง เปิดได้แม้สัญญาณอ่อน (มีช่อง
"ระยะทางด้วยตนเอง" เป็นตัวสำรอง)

---

## การอัปเดตแอปในอนาคต

แก้โค้ดในคอมพิวเตอร์แล้วสั่ง:

```bash
git add .
git commit -m "อธิบายสิ่งที่แก้"
git push
```

Render และ Vercel จะ **deploy เวอร์ชันใหม่ให้อัตโนมัติ** มือถือจะได้เวอร์ชัน
ล่าสุดเองเมื่อเปิดแอปครั้งถัดไป (PWA อัปเดตอัตโนมัติ)

---

## ข้อควรระวัง / แก้ปัญหา

| อาการ | สาเหตุ / วิธีแก้ |
|-------|----------------|
| เปิดแอปครั้งแรกหลังพักนาน ๆ แล้วช้า ~30–60 วิ | Render Free จะ "หลับ" เมื่อไม่มีคนใช้ ครั้งแรกที่เรียกจะปลุกเครื่อง รอสักครู่แล้วใช้ได้ปกติ |
| ประวัติ/ค่าตั้งจุดเริ่มต้นหายหลัง deploy | ดิสก์ Render Free ไม่ถาวร → เพิ่ม Persistent Disk + ตั้ง `DB_PATH` (ดูขั้นตอน 1) |
| ค้นหาที่อยู่ไม่ขึ้นผล | ตรวจ `VITE_API_BASE_URL` บน Vercel และสถานะ **Live** ของ backend |
| ไม่ขึ้นปุ่ม "ติดตั้งแอป" | ต้องเป็น **https** และเปิดด้วย **Chrome** (ไม่ใช่เบราว์เซอร์ในแอปอื่น เช่นในไลน์) |
| GPS ไม่ทำงาน | ต้องเป็น https + เปิดสิทธิ์ตำแหน่งให้ Chrome ในตั้งค่ามือถือ |

> **หมายเหตุไอคอนแอป:** ตอนนี้ยังไม่ได้ใส่ไอคอนของแอปเอง (manifest มี
> `icons: []`) Android จะติดตั้งได้แต่ใช้ไอคอนอัตโนมัติแบบเรียบ ๆ หากต้องการ
> โลโก้ Youhap สวย ๆ บนหน้าจอ บอกได้ เดี๋ยวเพิ่มไฟล์ไอคอน 192px/512px และ
> อัปเดต manifest ให้

---

## สรุปค่าตั้งสำคัญ (กันลืม)

| ที่ | ช่อง | ค่า |
|-----|------|-----|
| Render | Build Command | `npm install && npm run build --workspace=backend` |
| Render | Start Command | `npm run start --workspace=backend` |
| Render | Env `ORS_API_KEY` | คีย์ ORS ของคุณ |
| Render | Env `DB_PATH` *(ถ้ามี disk)* | `/var/data/youhap.sqlite` |
| Vercel | Build Command | `npm run build --workspace=frontend` |
| Vercel | Output Directory | `frontend/dist` |
| Vercel | Env `VITE_API_BASE_URL` | URL ของ Render (ไม่มี `/` ปิดท้าย) |
