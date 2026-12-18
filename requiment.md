# Project Requirements: Full-Stack Web Portfolio & CMS

## 1. Project Overview
พัฒนาเว็บไซต์ **Web Portfolio** ส่วนตัวแบบ Full-Stack สำหรับแสดงผลงานด้าน Software Development, IoT/Robotics, และงานวิจัย/การแข่งขัน โดยแยกส่วนหน้าบ้าน (Public), ระบบจัดการเนื้อหา (CMS Admin) และ Backend API ออกจากกัน เพื่อให้ง่ายต่อการดูแลรักษาและขยายสเกล

## 2. System Architecture (3-Service Architecture)
ระบบประกอบด้วย 3 บริการหลักที่ทำงานแยกส่วนกัน:
1. **Public Site (Frontend):** เว็บไซต์สาธารณะสำหรับผู้เยี่ยมชมและ HR/Recruiter (เน้นความเร็วในการโหลดและ SEO)
2. **CMS Admin (Admin Dashboard):** ระบบหลังบ้านสำหรับเจ้าของเว็บไซต์ในการเพิ่ม ลบ แก้ไขข้อมูลผลงาน โปรเจกต์ และรูปภาพ
3. **Backend API:** บริการจัดการ Business Logic, Authentication และติดต่อกับฐานข้อมูล

## 3. Tech Stack & Infrastructure
* **Frontend (Public & CMS):** Next.js / React (TypeScript)
* **Backend API:** Node.js / Express.js หรือ API Routes (TypeScript)
* **Database & Storage:** Supabase (PostgreSQL และ Storage สำหรับเก็บรูปภาพ/ไฟล์)
* **Containerization:** Docker, `Dockerfile`, และ `docker-compose.yml` สำหรับการทดสอบในเครื่องและ Deploy แบบ Container
* **Hosting / Cloud Migration Goal:** ย้ายจากการรันบน Local Server 24/7 ไปสู่ Cloud Hosting (พิจารณา Vercel / Netlify สำหรับฝั่ง Frontend และ Google Cloud Run หรือ Container Platform สำหรับฝั่ง API/Docker Services)
* **CI/CD:** GitHub Actions สำหรับการ Build และ Deploy อัตโนมัติ

## 4. Functional Requirements

### 4.1 Public Site (สำหรับบุคคลทั่วไป)
* **Hero & Profile Section:** แสดงข้อมูลส่วนตัว ประวัติการศึกษา ทักษะ (Tech Stack) และช่องทางการติดต่อ (เช่น GitHub: `aticha-meet`)
* **Projects / Portfolio Showcase:** 
  * แสดงรายการผลงานแบบ Grid/Card พร้อมรูปภาพปก ชื่อโปรเจกต์ คำอธิบายสั้นๆ และ Tags เทคโนโลยีที่ใช้
  * รองรับการกรองผลงานตามหมวดหมู่ (เช่น Web Development, IoT/Robotics, AI/Research)
  * หน้ารายละเอียดโปรเจกต์ (Project Detail) แสดงข้อมูลเชิงลึก สถาปัตยกรรมระบบ ลิงก์ GitHub / Demo และแกลเลอรีรูปภาพ
* **Experience & Achievements:** แสดงไทม์ไลน์ประสบการณ์ (เช่น การฝึกสอน, การฝึกงาน, รางวัลการแข่งขัน)
* **Resume / Contact:** ปุ่มดาวน์โหลดไฟล์ Resume และช่องทางการติดต่อ

### 4.2 CMS Admin (สำหรับผู้ดูแลระบบ)
* **Authentication:** ระบบเข้าสู่ระบบที่ปลอดภัย (เช่น Email/Password หรือ OAuth2 ผ่าน Supabase Auth) จำกัดสิทธิ์เฉพาะผู้ดูแลระบบ
* **CRUD Projects:** สามารถเพิ่ม แก้ไข ลบ และเปลี่ยนสถานะ (Draft / Published) ของโปรเจกต์ได้
* **Media Management:** อัปโหลดและจัดการรูปภาพหน้าปก/แกลเลอรีไปยัง Supabase Storage
* **Profile & Skills Management:** อัปเดตข้อมูลส่วนตัว ทักษะ และประสบการณ์ได้โดยไม่ต้องแก้ไขโค้ด

### 4.3 Backend API
* **Public Endpoints:** ดึงข้อมูลโปรเจกต์ที่สถานะเป็น Published, ข้อมูลโปรไฟล์, และหมวดหมู่
* **Protected Admin Endpoints:** API สำหรับ CRUD ข้อมูลและอัปโหลดไฟล์ โดยต้องตรวจสอบ JWT / Session Token ทุกครั้ง
* **Validation & Error Handling:** ตรวจสอบความถูกต้องของข้อมูลขาเข้า และส่ง HTTP Status Code / Error Message ที่เป็นมาตรฐาน

## 5. Non-Functional Requirements
* **Performance:** ใช้ SSR/SSG หรือ Caching ในหน้า Public Site เพื่อให้โหลดได้รวดเร็ว
* **Security:** ใช้ Environment Variables จัดการ Secret Keys, ปิดกั้นสิทธิ์การเขียนฐานข้อมูลจากฝั่ง Public (ใช้ RLS บน Supabase หรือผ่าน API เท่านั้น)
* **Maintainability:** โครงสร้างโปรเจกต์ชัดเจน รองรับการรันผ่าน Docker Compose บนเครื่อง Local ได้เหมือนกับ Production