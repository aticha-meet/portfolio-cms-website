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

## โครงสร้างข้อมูลและการย้ายเวอร์ชันเดิม

ฐานข้อมูลมี 16 ตารางใน schema `public` และตารางประวัติ `_prisma_migrations` ที่ Prisma ดูแล เปิด RLS บนตารางแอปและให้ CMS กับ Portfolio อ่านเขียนผ่าน API

| ข้อมูล | ตาราง |
| --- | --- |
| โปรไฟล์ ช่องทางติดต่อ และประวัติ | `profiles`, `contacts`, `timelines` |
| กลุ่ม Tech Stack และทักษะ | `skill_groups`, `skills` |
| ผลงานสามประเภท เนื้อหาไทยและอังกฤษ หมวดหมู่ | `entries`, `entry_translations`, `categories` |
| แท็ก เทคโนโลยีที่เลือก และผลงานที่เกี่ยวข้อง | `tags`, `entry_tags`, `entry_skills`, `entry_relations` |
| ข้อมูลไฟล์และรูปของผลงาน | `media`, `entry_media` |
| การจัดหน้าและการตั้งค่าเว็บไซต์ | `sections`, `site_settings` |

- หยุด API เดิมแล้วรัน `pnpm generate` จากนั้นเลือก `pnpm --filter api migrate` สำหรับ Docker หรือ `pnpm --filter api cloud:migrate` สำหรับ Supabase คำสั่งนี้รันทั้ง Prisma migrations และ `prisma/normalize.ts` ให้ใช้ครบทั้งสองขั้นตอนก่อนเปิด API ใหม่
- ถ้าพบข้อมูลเดิม สคริปต์สำรองเป็น JSON ใน `apps/api/.backups/` แล้วแปลงข้อมูลและอ่านกลับมาเทียบใน transaction เดียวกัน เมื่อผ่านจึงเก็บตารางเดิมไว้ใน schema `portfolio_legacy` สำเนานี้เก็บข้อมูล ณ เวลาย้ายเท่านั้น เก็บไฟล์สำรองเป็นส่วนตัว
- ทดสอบกับฐาน Docker ที่เปิดอยู่ด้วย `pnpm --filter api test:relational` ข้อมูลทดสอบจะถูก rollback เมื่อจบ
- เทคโนโลยีชื่อเดียวกันอยู่ใน Tech Stack ได้หนึ่งกลุ่มและใช้ร่วมกันได้หลายผลงาน การถอดออกจากกลุ่มยังคงความสัมพันธ์กับผลงานเดิม แท็กแยกจากเทคโนโลยีที่เลือกใน CMS
- เก็บไฟล์ใน bucket ส่วนตัว แยก `profile/`, `projects/`, `experience/`, `activities/`, `gallery/` และ `resumes/` ตามการใช้งาน โฟลเดอร์จะปรากฏเมื่อมีไฟล์แรก ฐานข้อมูลเก็บ URL คงที่ ส่วน API สร้างลิงก์ชั่วคราวเมื่ออ่านข้อมูล

## จัดการเนื้อหา

1. แก้ชื่อ รูปหน้าแรก สายงาน คำแนะนำตัวสั้นและ Resume ที่เมนูโปรไฟล์ ช่องภาษาไทยและอังกฤษที่ว่างจะอ้างอิงอีกภาษา เมื่อมี Resume ปุ่มดาวน์โหลดจะแทนปุ่มดูโปรเจกต์
   - เมนูเกี่ยวกับฉัน ใช้กรอกประวัติ การศึกษา รูปด้านขวา และไทม์ไลน์ ส่วนเมนู Tech Stack ใช้จัดกลุ่มเทคโนโลยีให้เลือกตอนเขียนผลงาน
   - เมนูติดต่อ ใช้แก้ข้อความชวนติดต่อ อีเมล GitHub และลิงก์โซเชียล ปุ่มเขียนอีเมลเปิดแอปอีเมลของผู้เยี่ยมชม
   - ใช้ `pnpm --filter api seed:profile` เมื่อต้องการเพิ่มตัวอย่างประวัติ การศึกษา และข้อมูลติดต่อในฐานข้อมูล Docker โหมดสาธิต สคริปต์เติมช่องที่ว่างและต่อข้อความจาก Hello World เปลี่ยนข้อมูลสมมติรวมทั้ง aticha@example.com ก่อนเผยแพร่
2. ใช้ประสบการณ์สำหรับบทบาทและงานฝึกงาน ใช้โปรเจกต์สำหรับรายละเอียดสิ่งที่สร้าง ใช้กิจกรรมและรางวัลสำหรับการแข่งขัน แล้วเลือกเนื้อหาที่เกี่ยวข้องเพื่อเชื่อมการแข่งขันกับผลงาน
3. เปิดรายการใหม่หรือแบบร่าง ระบบจะบันทึกเมื่อหยุดแก้ไข 5 วินาที หรือกด Ctrl/Cmd + S กรอกชื่อเรื่องอย่างน้อยหนึ่งภาษาก่อนเผยแพร่ การแก้รายการที่ออนไลน์ต้องกดอัปเดตและเผยแพร่เอง หากต้องการเขียนร่างแยกจากรายการเดิม ใช้ปุ่มทำสำเนา การกู้คืนจากถังขยะจะกลับมาเป็นแบบร่าง
4. ลากจุดด้านซ้ายเพื่อจัดลำดับ ปักหมุดเพื่อให้ขึ้นก่อนบนหน้าแรก ใช้หมวดหมู่สำหรับตัวกรอง คั่นแท็กด้วยจุลภาค และเลือกเทคโนโลยีได้หลายรายการ เมนูจัดหน้าเว็บมีตัวอย่างเดสก์ท็อปและมือถือ เปิดปิด Hero และแอนิเมชันได้ การแก้หน้าตั้งค่าแต่ละหน้ามีปุ่มบันทึกของตัวเอง หากแก้สองแท็บพร้อมกัน API จะปฏิเสธ revision เก่าด้วย 409
5. โหมด Docker เก็บไฟล์ในเครื่อง โหมด Supabase ใช้ bucket ส่วนตัว API ออกลิงก์ชั่วคราวให้อ่านไฟล์ได้ 1 ชั่วโมง ผู้ที่ได้รับลิงก์สามารถอ่านได้จนหมดอายุ แม้จะเพิ่งถอนการเผยแพร่ ใช้ปุ่มคลังไฟล์เพื่อเลือกภาพ ถ้าลิงก์หมดอายุให้โหลดหน้าใหม่หลังบันทึกงาน หลีกเลี่ยงการแชร์ลิงก์ไฟล์ในแบบร่าง

## ใช้ Supabase จากเครื่องพัฒนา

ตัวแอปยังรันในเครื่องทั้งสามพอร์ต แยกข้อมูลบนคลาวด์จาก Docker อย่างอิสระ การแก้ไขใน CMS มีผลกับฐานที่เลือกทันที หยุดชุดเดิมด้วย Ctrl+C ก่อนสลับโหมด

| คำสั่ง | การใช้งาน |
| --- | --- |
| `pnpm dev:supabase` | Portfolio และ CMS ใช้ Supabase จริงพร้อม Google Login |
| `pnpm cloud:check` | ตรวจฐานข้อมูล สิทธิ์ Storage การเปิด Google และ UUID ของแอดมิน รหัสออก 2 หมายถึงยังตั้งค่า Google หรือแอดมินไม่ครบ |
| `pnpm dev` | โหมดพัฒนาเดิมกับ Docker ใช้ไฟล์ .env และ .env.local |

### ตั้งค่าครั้งแรกบนเครื่องใหม่

1. คัดลอกตัวอย่างของ apps/api และ apps/admin ไปยัง `apps/api/.env.supabase` และ `apps/admin/.env.supabase` ตามลำดับ ตั้ง LOCAL_DEMO และ NEXT_PUBLIC_LOCAL_DEMO เป็น false ตรวจว่าไม่มีตัวแปรชื่อเดียวกันใน shell ที่อาจทับค่า ห้ามนำไฟล์ที่มีคีย์จริงเข้า Git
2. ใน API ใส่ SUPABASE_URL, SUPABASE_SECRET_KEY และ SUPABASE_BUCKET=portfolio ใน CMS ใส่ NEXT_PUBLIC_SUPABASE_URL และ NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ใช้ URL โปรเจกต์เดียวกัน
3. ใน API ตั้ง DIRECT_URL และ DATABASE_URL จากหน้า Connect ของโปรเจกต์ สำหรับเครื่องพัฒนาใช้ direct connection เมื่อรองรับ IPv6 เลือก Session pooler หากต้องใช้ IPv4 ใช้รหัสผ่านแบบ URL-encoded และเปิด TLS ด้วย sslmode=require และ sslaccept=strict หากใช้ใบรับรอง Supabase ให้เพิ่ม sslcert เป็นพาธเต็มของไฟล์ CA บนเครื่องนั้น
4. ตรวจปลายทางก่อนรัน `pnpm --filter api cloud:migrate` แล้วใช้ `pnpm --filter api cloud:check --init` เพื่อสร้าง bucket ส่วนตัวเมื่อยังไม่มี คำสั่งนี้ไม่เปลี่ยนค่า bucket เดิม
5. ถ้าต้องการคัดลอกจาก Docker ครั้งแรก ให้ใช้ `pnpm --filter api cloud:import` โดยเปิด Docker ไว้และตั้ง DIRECT_URL เป็น direct ของโปรเจกต์ สคริปต์สำรองข้อมูลใน `apps/api/.backups/` ตรวจ schema แล้วคัดลอกเฉพาะกรณีปลายทางว่าง และตรวจข้อมูลก่อน commit ถ้ามี URL ไฟล์ localhost ให้ย้ายไฟล์เหล่านั้นก่อน คำสั่งนี้ไม่ต้องรันซ้ำ
   - เมื่อมีข้อมูลแล้วและยังอ้างอิงรูปเดิมใน `apps/web/public` ให้ใช้ `pnpm --filter api cloud:images` ด้วย direct connection ระบบอัปโหลด `profile.webp` และ `0.webp` ถึง `2.webp` ดาวน์โหลดกลับมาเทียบทุกไบต์ แล้วเปลี่ยนลิงก์ในฐานข้อมูลเมื่อไฟล์ตรงกันเท่านั้น เก็บต้นฉบับไว้สำหรับโหมด Docker
6. ใน Google Auth Platform สร้าง OAuth Client ประเภท Web application ใช้ origin เป็น `http://localhost:3001` และ redirect URI เป็น `https://<project-ref>.supabase.co/auth/v1/callback` ใส่ Client ID และ Client Secret เฉพาะที่ Supabase Authentication → Providers → Google แล้วเปิดใช้งาน ตั้ง Site URL และ Redirect URLs ใน Supabase ให้กลับไปที่ `http://localhost:3001/`
7. เปิด `pnpm dev:supabase` แล้วเข้าผ่าน Google ครั้งแรกที่ [CMS](http://localhost:3001) ระบบยังไม่อนุญาตให้แก้ข้อมูลจนกว่าจะตั้ง ADMIN_USER_ID คัดลอก UUID ของบัญชีเจ้าของที่ตรวจสอบแล้วจาก Supabase Authentication → Users ใส่ในไฟล์ .env.supabase ของ API เริ่มคำสั่งใหม่และโหลด CMS ซ้ำ จากนั้นตรวจด้วย `pnpm cloud:check` ปิดช่องทางลงทะเบียนที่ไม่ได้ใช้หลังสร้างบัญชีเจ้าของแล้ว

## การตั้งค่าสำหรับ Vercel ภายหลัง

- สร้าง Supabase project เปิด Google ใน Authentication ตั้ง Google redirect URI ตาม callback ของ Supabase และเพิ่ม origin ของ CMS ในรายการ Redirect URLs ปิดช่องทางล็อกอินอื่นที่ไม่ใช้
- สร้าง bucket ส่วนตัวชื่อ `portfolio` จำกัด 10,000,000 ไบต์ต่อไฟล์ อนุญาต image/png, image/jpeg, image/webp และ application/pdf ไม่ให้สิทธิ์เขียนโดยตรงกับ anon หรือ authenticated ตัว API จะออก signed upload token ให้เจ้าของเท่านั้น
- ตั้งค่า apps/api ตาม .env.example โดยใช้ DATABASE_URL ของ transaction pooler สำหรับ runtime (กำหนด pgbouncer=true และ connection_limit ตามขนาดฐานข้อมูล) และ DIRECT_URL ของ direct หรือ session pooler สำหรับ migration ใช้ SUPABASE_URL, SUPABASE_SECRET_KEY, ADMIN_ORIGIN เป็น origin ของ CMS ไม่มี slash ท้าย และ ADMIN_USER_ID เป็น UUID ใน Auth Users ของบัญชี Google เจ้าของ ถ้ายังไม่มี ให้ล็อกอินครั้งแรกเพื่อสร้างผู้ใช้ก่อนแล้วตั้ง UUID และ redeploy API การเข้าถึงข้อมูลแอดมินจะถูกปฏิเสธจนตั้งค่าครบ
- รัน `pnpm --filter api migrate` ด้วย URL ของฐานเป้าหมายที่ตรวจแล้วก่อนเปิดใช้งาน ฐานข้อมูลใช้ RLS และ Prisma ติดต่อด้วย role ฝั่งเซิร์ฟเวอร์
- สร้าง 3 Vercel projects จาก repo เดียวกัน เปิดให้รวมไฟล์นอก Root Directory สำหรับ shared และ pnpm workspace เลือก Root Directory ตามตาราง ตั้ง apps/api เป็น Other ใช้ `pnpm vercel-build` กับ entry api/index.ts และ rewrite จาก vercel.json ส่วน apps/web และ apps/admin เลือก Next.js ใช้ `pnpm build` ใน workspace นั้น
- ฝั่ง web กำหนด API_URL เป็น URL ของ API และ NEXT_PUBLIC_ADMIN_URL เป็น origin ของ CMS สำหรับพรีวิว จากนั้นกำหนด NEXT_PUBLIC_API_URL, NEXT_PUBLIC_WEB_URL, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ฝั่ง admin ห้ามใช้ secret key ใน NEXT_PUBLIC_* ทั้งสองแอปใช้ API URL ที่ไม่มี slash ท้าย
- หากใช้ Docker ทั้งชุดในเครื่อง ให้ใส่ SUPABASE_URL, SUPABASE_SECRET_KEY, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, ADMIN_USER_ID ใน .env ที่รากและอนุญาต http://localhost:3001 ใน Supabase
- GitHub Actions ตรวจและบิลด์ทุก push / PR เลือกใช้ Vercel Git Integration หรือเปิด deploy hooks หลัง CI ผ่านตัวแปร VERCEL_HOOKS_ENABLED=true และ secrets DEPLOY_HOOK_API, DEPLOY_HOOK_WEB, DEPLOY_HOOK_CMS สำหรับ main เลือกวิธีเดียวเพื่อเลี่ยง deploy ซ้ำ

## API

GET /site, /profile, /projects, /categories สำหรับข้อมูลสาธารณะ GET /admin/site สำหรับอ่านและ PATCH /admin/site สำหรับบันทึกแต่ละคำสั่งพร้อม revision POST /admin/upload สำหรับเตรียมอัปโหลด POST /admin/media/complete สำหรับตรวจไฟล์และลงทะเบียนหลังอัปโหลดไป Supabase แล้ว ใช้ GET /admin/media และ DELETE /admin/media?path=<encoded-path> สำหรับคลังไฟล์ ทุกเส้นทางใต้ /admin ตรวจ Bearer token ในโหมดจริง แต่ละคำขอ JSON จำกัด 3 MB ส่วนไฟล์ส่งตรงไป Storage
