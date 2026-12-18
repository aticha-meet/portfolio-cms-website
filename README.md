# Aticha Portfolio

ใช้ pnpm 10.12.4 กับ Turborepo 2 และ Node.js 24 โดยมี PostgreSQL เป็นฐานข้อมูล

| Workspace | URL ในเครื่อง | หน้าที่ |
| --- | --- | --- |
| apps/web | http://localhost:3000 | Next.js SSR, Axios, ไทยที่ / และอังกฤษที่ /en |
| apps/admin | http://localhost:3001 | Next.js, Axios, Tiptap และ Google OAuth |
| apps/api | http://localhost:3002/site | Express, Prisma 6 และ Supabase Storage |
| shared | | แบบข้อมูล Zod และตัวอย่างสำหรับพัฒนา |

## เริ่มจากเครื่องใหม่ด้วย PowerShell

เปิด Docker Desktop แล้วรันจากรากโปรเจกต์ คัดลอกไฟล์ตัวอย่างเฉพาะเมื่อยังไม่มีไฟล์ตั้งค่า

```powershell
if (!(Test-Path apps/api/.env)) { Copy-Item apps/api/.env.example apps/api/.env }
if (!(Test-Path apps/admin/.env.local)) { Copy-Item apps/admin/.env.example apps/admin/.env.local }
pnpm install --frozen-lockfile
docker compose up -d --wait db
pnpm generate
pnpm --filter api migrate
pnpm dev
```

เปิด CMS ด้วย localhost ตาม URL ในตาราง โหมดสาธิตใช้ได้กับ API บน loopback และฐานข้อมูลในเครื่องที่ระบุในไฟล์ตัวอย่างเท่านั้น ผู้ใช้เครื่องเดียวกันสามารถแก้ไขข้อมูลทดลองได้ ปิด LOCAL_DEMO และ NEXT_PUBLIC_LOCAL_DEMO ก่อนใช้ข้อมูลจริง ห้ามเปิดพอร์ตสาธารณะหรือแชร์ผ่าน tunnel ขณะใช้โหมดนี้ ไฟล์สาธิตอยู่ใน apps/api/.local และข้อมูลอยู่ใน Docker volume ของ aticha-portfolio

- ใช้ `pnpm check` เพื่อตรวจ TypeScript และ `pnpm build` เพื่อบิลด์ทุกแอป
- ใช้ `pnpm exec turbo run dev --filter=web` เมื่อต้องการเปิดเฉพาะเว็บที่มี API รันอยู่แล้ว
- หากแก้ Prisma schema ให้หยุด API ก่อนรัน `pnpm generate` บน Windows และสร้าง migration สำหรับการเปลี่ยน schema
- ใช้ `docker compose stop db` เพื่อพักฐานข้อมูลโดยยังเก็บข้อมูลไว้
- หากต้องการรันทุกบริการใน Docker ให้หยุด pnpm dev ก่อน ตั้งค่า Supabase ตามด้านล่างในไฟล์ .env ที่ราก แล้วใช้ `docker compose --profile app up --build` โดยวิธีนี้ใช้ฐานข้อมูล Docker และ Google Login จริง ไม่มีโหมดสาธิต และใช้ Next dev สำหรับทดสอบ

## จัดการเนื้อหา

1. แก้ชื่อ รูปหน้าแรก สายงาน คำแนะนำตัวสั้นและ Resume ที่เมนูโปรไฟล์ ช่องภาษาไทยและอังกฤษที่ว่างจะอ้างอิงอีกภาษา เมื่อมี Resume ปุ่มดาวน์โหลดจะแทนปุ่มดูโปรเจกต์
   - เมนูเกี่ยวกับฉัน ใช้กรอกประวัติ การศึกษา รูปด้านขวา หมวด Tech Stack และไทม์ไลน์
   - เมนูติดต่อ ใช้แก้ข้อความชวนติดต่อ อีเมล GitHub และลิงก์โซเชียล ปุ่มเขียนอีเมลเปิดแอปอีเมลของผู้เยี่ยมชม
   - ใช้ `pnpm --filter api seed:profile` เมื่อต้องการเพิ่มตัวอย่างประวัติ การศึกษา และข้อมูลติดต่อในฐานข้อมูล Docker โหมดสาธิต สคริปต์เติมช่องที่ว่างและต่อข้อความจาก Hello World เปลี่ยนข้อมูลสมมติรวมทั้ง aticha@example.com ก่อนเผยแพร่
2. ใช้ประสบการณ์สำหรับบทบาทและงานฝึกงาน ใช้โปรเจกต์สำหรับรายละเอียดสิ่งที่สร้าง ใช้กิจกรรมและรางวัลสำหรับการแข่งขัน แล้วเลือกเนื้อหาที่เกี่ยวข้องเพื่อเชื่อมการแข่งขันกับผลงาน
3. กรอกชื่อเรื่องอย่างน้อยหนึ่งภาษา ปักหมุดเพื่อให้ขึ้นก่อนบนหน้าแรก และติ๊กเผยแพร่เมื่อพร้อม ใช้หมวดหมู่สำหรับตัวกรองและคั่นแท็กด้วยจุลภาค
4. จัดหน้าเว็บด้วยปุ่มขึ้นลงและช่องเปิดปิด เมนูและรายการสาธารณะจะเปลี่ยนตาม กดบันทึกทั้งหมดแล้วรีเฟรชเว็บ ข้อมูลจะบันทึกใน transaction เดียว หากแก้สองแท็บพร้อมกัน API จะปฏิเสธ revision เก่าด้วย 409
5. รูปและ PDF ที่อัปโหลดเข้าคลังมี URL สาธารณะ แม้บทความยังเป็นแบบร่าง หลีกเลี่ยงเอกสารส่วนตัว ไฟล์ที่เลิกใช้งานต้องลบแยกในคลังไฟล์

## Supabase และ Vercel

- สร้าง Supabase project เปิด Google ใน Authentication ตั้ง Google redirect URI ตาม callback ของ Supabase และเพิ่ม origin ของ CMS ในรายการ Redirect URLs ปิดช่องทางล็อกอินอื่นที่ไม่ใช้
- สร้าง bucket สาธารณะชื่อ `portfolio` จำกัด 10,000,000 ไบต์ต่อไฟล์ อนุญาต image/png, image/jpeg, image/webp และ application/pdf ไม่ให้สิทธิ์เขียนโดยตรงกับ anon หรือ authenticated ตัว API จะออก signed upload token ให้เจ้าของเท่านั้น
- ตั้งค่า apps/api ตาม .env.example โดยใช้ DATABASE_URL ของ transaction pooler สำหรับ runtime (กำหนด pgbouncer=true และ connection_limit ตามขนาดฐานข้อมูล) และ DIRECT_URL ของ direct หรือ session pooler สำหรับ migration ใช้ SUPABASE_URL, SUPABASE_SECRET_KEY, ADMIN_ORIGIN เป็น origin ของ CMS ไม่มี slash ท้าย และ ADMIN_USER_ID เป็น UUID ใน Auth Users ของบัญชี Google เจ้าของ ถ้ายังไม่มี ให้ล็อกอินครั้งแรกเพื่อสร้างผู้ใช้ก่อนแล้วตั้ง UUID และ redeploy API การเข้าถึงข้อมูลแอดมินจะถูกปฏิเสธจนตั้งค่าครบ
- รัน `pnpm --filter api migrate` ด้วย URL ของฐานเป้าหมายที่ตรวจแล้วก่อนเปิดใช้งาน ฐานข้อมูลใช้ RLS และ Prisma ติดต่อด้วย role ฝั่งเซิร์ฟเวอร์
- สร้าง 3 Vercel projects จาก repo เดียวกัน เปิดให้รวมไฟล์นอก Root Directory สำหรับ shared และ pnpm workspace เลือก Root Directory ตามตาราง ตั้ง apps/api เป็น Other ใช้ `pnpm vercel-build` กับ entry api/index.ts และ rewrite จาก vercel.json ส่วน apps/web และ apps/admin เลือก Next.js ใช้ `pnpm build` ใน workspace นั้น
- กำหนด API_URL ฝั่ง web เป็น URL ของ API และกำหนด NEXT_PUBLIC_API_URL, NEXT_PUBLIC_WEB_URL, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ฝั่ง admin ห้ามใช้ secret key ใน NEXT_PUBLIC_* ทั้งสองแอปใช้ API URL ที่ไม่มี slash ท้าย
- หากใช้ Docker ทั้งชุดในเครื่อง ให้ใส่ SUPABASE_URL, SUPABASE_SECRET_KEY, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, ADMIN_USER_ID ใน .env ที่รากและอนุญาต http://localhost:3001 ใน Supabase
- GitHub Actions ตรวจและบิลด์ทุก push / PR เลือกใช้ Vercel Git Integration หรือเปิด deploy hooks หลัง CI ผ่านตัวแปร VERCEL_HOOKS_ENABLED=true และ secrets DEPLOY_HOOK_API, DEPLOY_HOOK_WEB, DEPLOY_HOOK_CMS สำหรับ main เลือกวิธีเดียวเพื่อเลี่ยง deploy ซ้ำ

## API

GET /site, /profile, /projects, /categories สำหรับข้อมูลสาธารณะ GET และ PUT /admin/site สำหรับอ่านและบันทึกข้อมูลทั้งชุด POST /admin/upload สำหรับเตรียมอัปโหลด GET /admin/media และ DELETE /admin/media/:name สำหรับคลังไฟล์ ทุกเส้นทางใต้ /admin ตรวจ Bearer token ในโหมดจริง ข้อมูลทั้งชุดจำกัด 3 MB ส่วนไฟล์ส่งตรงไป Storage
