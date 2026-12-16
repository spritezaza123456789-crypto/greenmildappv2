-- GreenMind: โครงสร้างตารางสำหรับ Supabase (PostgreSQL)
-- เซิร์ฟเวอร์รันไฟล์นี้ให้อัตโนมัติทุกครั้งที่เริ่มทำงาน (ปลอดภัย รันซ้ำได้)
-- คุณจะนำไปวางใน Supabase > SQL Editor เองก็ได้เช่นกัน

create table if not exists users(
  id serial primary key,
  name text not null,
  email text unique not null,
  pw text not null,
  points int not null default 0,
  score int not null default 0,
  water int not null default 0,
  growth int not null default 0,
  trees int not null default 0,
  scans int not null default 0,
  created timestamptz not null default now()
);
create index if not exists u_score on users(score desc);

create table if not exists scans(
  id bigserial primary key,
  uid int not null references users(id) on delete cascade,
  cat text not null,
  hash text,
  day text not null,
  ts timestamptz not null default now()
);
create index if not exists s_uid_day on scans(uid, day);
create unique index if not exists s_uid_hash on scans(uid, hash) where hash is not null;

create table if not exists done(
  uid int not null references users(id) on delete cascade,
  mid text not null,
  day text not null,
  primary key(uid, mid, day)
);

-- สำคัญ: ปิดไม่ให้ใครอ่าน/เขียนตารางผ่าน API สาธารณะของ Supabase (anon key)
-- เซิร์ฟเวอร์ของเราเชื่อมต่อตรงด้วยรหัสผ่านฐานข้อมูล จึงไม่ได้รับผลกระทบ
alter table users enable row level security;
alter table scans enable row level security;
alter table done  enable row level security;

-- เพิ่มข้อมูลโปรไฟล์ (รันซ้ำได้ ใช้กับฐานข้อมูลเดิมที่สร้างไว้แล้วด้วย)
alter table users add column if not exists school text;
alter table users add column if not exists grade text;
alter table users add column if not exists avatar bytea;       -- รูปโปรไฟล์ JPEG ขนาดเล็ก
alter table users add column if not exists avatar_key text;    -- รหัสสุ่มใช้เป็นลิงก์รูป (เปลี่ยนทุกครั้งที่อัปโหลด)
create index if not exists u_akey on users(avatar_key);
