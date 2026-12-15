/*
# Create tasks and events tables

1. New Tables
- `tasks`: user task list
  - `id` (uuid, primary key, auto-generated)
  - `title` (text, required) - short task name
  - `description` (text, optional) - longer details
  - `priority` (text, required, default 'medium') - one of high, medium, low
  - `due_date` (date, optional) - when the task is due
  - `category` (text, optional) - e.g. Work, Personal, Health
  - `status` (text, required, default 'pending') - one of pending, completed
  - `created_at`, `updated_at` (timestamps)
- `events`: calendar events
  - `id` (uuid, primary key, auto-generated)
  - `title` (text, required)
  - `description` (text, optional)
  - `event_date` (date, required)
  - `start_time` (time, required)
  - `end_time` (time, required)
  - `location` (text, optional)
  - `created_at` (timestamp)

2. Seed Data
- A small set of realistic sample tasks and events relative to the current date, only inserted if the table is empty.

3. Security
- Enable RLS on both tables.
- Grant SELECT/INSERT/UPDATE/DELETE to anon and authenticated (single-tenant demo app, no sign-in).
- Policies allow anon + authenticated full CRUD since data is intentionally shared within this single-user app.
*/

CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text DEFAULT '',
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('high','medium','low')),
  due_date date,
  category text DEFAULT 'General',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','completed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text DEFAULT '',
  event_date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  location text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON tasks TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON events TO anon, authenticated;

DROP POLICY IF EXISTS "tasks_select" ON tasks;
DROP POLICY IF EXISTS "tasks_insert" ON tasks;
DROP POLICY IF EXISTS "tasks_update" ON tasks;
DROP POLICY IF EXISTS "tasks_delete" ON tasks;
DROP POLICY IF EXISTS "events_select" ON events;
DROP POLICY IF EXISTS "events_insert" ON events;
DROP POLICY IF EXISTS "events_update" ON events;
DROP POLICY IF EXISTS "events_delete" ON events;

CREATE POLICY "tasks_select" ON tasks FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "tasks_insert" ON tasks FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "tasks_update" ON tasks FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "tasks_delete" ON tasks FOR DELETE TO anon, authenticated USING (true);

CREATE POLICY "events_select" ON events FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "events_insert" ON events FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "events_update" ON events FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "events_delete" ON events FOR DELETE TO anon, authenticated USING (true);

INSERT INTO tasks (title, description, priority, due_date, category, status)
SELECT * FROM (VALUES
  ('Prepare Q1 budget report', 'Gather figures from accounting and draft the summary deck.', 'high', CURRENT_DATE, 'Work', 'pending'),
  ('Book dentist appointment', 'Annual check-up, preferably an early morning slot.', 'medium', CURRENT_DATE + 2, 'Health', 'pending'),
  ('Review project proposal', 'Leave comments on the agency''s first draft.', 'high', CURRENT_DATE - 2, 'Work', 'pending'),
  ('Grocery run', 'Oat milk, spinach, salmon, coffee beans.', 'low', CURRENT_DATE + 1, 'Personal', 'pending'),
  ('Morning workout', '45 minutes, legs and core.', 'medium', CURRENT_DATE, 'Health', 'completed'),
  ('Pay electricity bill', 'Due before the 20th each month.', 'high', CURRENT_DATE + 4, 'Personal', 'pending'),
  ('Read 20 pages', 'Currently on "Deep Work", chapter 4.', 'low', CURRENT_DATE - 1, 'Personal', 'completed'),
  ('Team sync agenda', 'Collect status updates and draft the agenda doc.', 'medium', CURRENT_DATE + 3, 'Work', 'pending')
) AS seed(title, description, priority, due_date, category, status)
WHERE NOT EXISTS (SELECT 1 FROM tasks);

INSERT INTO events (title, description, event_date, start_time, end_time, location)
SELECT * FROM (VALUES
  ('Team stand-up', 'Daily sync with the product team.', CURRENT_DATE, '09:30'::time, '10:00'::time, 'Zoom'),
  ('Client presentation', 'Present the roadmap draft to Acme Corp.', CURRENT_DATE, '14:00'::time, '15:30'::time, 'Meeting room B'),
  ('Lunch with Sarah', 'Catch up on the merger news.', CURRENT_DATE + 1, '12:30'::time, '13:30'::time, 'Cafe Nero'),
  ('Quarterly review', 'Leadership review of Q4 results.', CURRENT_DATE + 2, '10:00'::time, '12:00'::time, 'Boardroom'),
  ('Yoga class', 'Weekly vinyasa session.', CURRENT_DATE + 3, '18:00'::time, '19:00'::time, 'Pure Fitness'),
  ('Dentist appointment', 'Annual check-up.', CURRENT_DATE + 5, '08:30'::time, '09:15'::time, 'Bright Smile Clinic'),
  ('Sprint planning', 'Plan the next two-week sprint.', CURRENT_DATE + 7, '11:00'::time, '12:30'::time, 'Zoom'),
  ('Conference talk rehearsal', 'Dry run of the keynote slides.', CURRENT_DATE + 9, '16:00'::time, '17:30'::time, 'Auditorium')
) AS seed(title, description, event_date, start_time, end_time, location)
WHERE NOT EXISTS (SELECT 1 FROM events);