# Cyberpunk RED Companion // Backend Architecture

This directory contains everything related to backend, authentication, and database services.

## Directory Structure
- `supabaseClient.ts`: Initializes and exports the Supabase client using credentials from `.env`.
- `auth/AuthContext.tsx`: React Context providing user login, sign-up, session state, and guest bypass.
- `database/supabase_schema.sql`: Ready-to-run PostgreSQL schema script for Supabase SQL Editor.

## How to Set Up the Database
1. Go to your [Supabase Dashboard](https://supabase.com/dashboard).
2. Click **SQL Editor** on the left menu.
3. Click **New query**, paste the contents of `database/supabase_schema.sql`, and click **Run**.
4. This creates:
   - `public.profiles`: Stores player operative handles.
   - `public.characters`: Stores saved character sheets, roles, stats, and skills.
   - An automatic trigger that creates a profile whenever a new user signs up.
