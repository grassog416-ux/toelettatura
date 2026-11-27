# Animal World Catania — Website & Management Portal

Web application for **Animal World** (pet grooming salon & pet accessories shop in Catania, Italy), featuring a mobile-first Italian public website, 24/7 online booking system, and a private Italian admin dashboard (`/admin`) for bookings, customer cards (*Scheda Cliente*), and inventory management (*Inventario*).

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router
- **Backend / Database / Auth / Storage**: Supabase (PostgreSQL, Row Level Security, Supabase Auth, Supabase Storage)
- **Hosting**: Vercel (`vercel.json` included)

## Setup Instructions

### 1. Create a Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new project (choose a European region such as Frankfurt or Milan for Italy).
2. Open the **SQL Editor** in your Supabase dashboard.
3. Paste the entire contents of `supabase/schema.sql` and run it. This creates all tables, indexes, triggers, RLS policies, RPC functions (`get_available_slots`, `create_booking`), the `gallery` storage bucket, and initial seed data.

### 2. Create the Admin User
1. In the Supabase dashboard, go to **Authentication → Users** and click **Add user → Create new user**.
2. Enter the owner's email and a strong password (confirm auto-confirm email if creating manually).
3. Copy the new user's UUID (`user_id`), then run the following SQL in the **SQL Editor**:
   ```sql
   INSERT INTO public.admin_users (user_id, role)
   VALUES ('<PASTE_USER_UUID_HERE>', 'admin');
   ```
4. The owner can now log in at `/area-riservata`.

### 3. Configure Environment Variables
Copy `.env.example` to `.env` (for local development) and add your Supabase credentials:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```
> **Security note**: Never place `service_role` keys in any `VITE_` variable or frontend file.

### 4. Local Development
```bash
npm install
npm run dev
```

### 5. Deploy to Vercel
1. Push this repository to GitHub/GitLab/Bitbucket and import it into Vercel.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in **Project Settings → Environment Variables**.
3. Deploy — `vercel.json` handles SPA client routing automatically.
