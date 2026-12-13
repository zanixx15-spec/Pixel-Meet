-- =====================================================================
-- 1. USERS TABLE & UNIQUE USERNAME CONSTRAINT (CASE-INSENSITIVE)
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL CHECK (char_length(username) >= 3 AND char_length(username) <= 20),
  email TEXT UNIQUE NOT NULL,
  push_token TEXT,
  last_notified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS users_username_unique_idx
  ON public.users (LOWER(username));

-- =====================================================================
-- 2. PETS TABLE (PASTEL 3D CUSTOMIZATION)
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.pets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Pixel',
  gender TEXT CHECK (gender IN ('male', 'female', 'neutral')) DEFAULT 'neutral',
  base_model TEXT NOT NULL DEFAULT 'pastel_creature_v1.glb',
  pastel_palette JSONB NOT NULL DEFAULT '{"body": "#FFD1DC", "accent": "#B5EAD7", "eyes": "#2D2D2D"}',
  equipped_items JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 3. PET STATS TABLE (100% HAPPINESS CHALLENGE + LEADERBOARD)
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.pet_stats (
  pet_id UUID PRIMARY KEY REFERENCES public.pets(id) ON DELETE CASCADE,
  hunger NUMERIC(5,2) NOT NULL DEFAULT 70.00 CHECK (hunger BETWEEN 0 AND 100),
  happiness NUMERIC(5,2) NOT NULL DEFAULT 60.00 CHECK (happiness BETWEEN 0 AND 100),
  energy NUMERIC(5,2) NOT NULL DEFAULT 80.00 CHECK (energy BETWEEN 0 AND 100),
  xp INTEGER NOT NULL DEFAULT 0,
  level INTEGER NOT NULL DEFAULT 1,
  peak_happiness_minutes INTEGER NOT NULL DEFAULT 0,
  care_streak_days INTEGER NOT NULL DEFAULT 0,
  last_calculated_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 4. PET INVENTORY
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.pet_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  item_code TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('hat', 'glasses', 'aura', 'toy', 'food')),
  quantity INTEGER NOT NULL DEFAULT 1,
  is_equipped BOOLEAN NOT NULL DEFAULT false,
  acquired_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 5. TASKS (TO-DO, CALENDAR, REMINDERS)
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  notes TEXT,
  due_at TIMESTAMPTZ,
  reminder_at TIMESTAMPTZ,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 6. FOCUS SESSIONS
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.focus_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  duration_sec INTEGER NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT false,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ
);

-- =====================================================================
-- 7. CHAT HISTORY (AI ASSISTANT)
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.chat_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  mode TEXT NOT NULL CHECK (mode IN ('chat', 'writing', 'translation', 'tasks')),
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 8. TOP 1-10 LEADERBOARD VIEW
-- =====================================================================
CREATE OR REPLACE VIEW public.top_happiness_leaderboard AS
SELECT
  u.username,
  p.name AS pet_name,
  p.pastel_palette,
  ROUND(ps.happiness, 1) AS current_happiness,
  ps.peak_happiness_minutes,
  ps.level,
  ROUND((ps.happiness * 0.5) + (ps.peak_happiness_minutes * 0.3) + (ps.care_streak_days * 5), 1) AS leaderboard_score
FROM public.pet_stats ps
JOIN public.pets p ON p.id = ps.pet_id
JOIN public.users u ON u.id = p.user_id
ORDER BY leaderboard_score DESC, ps.happiness DESC
LIMIT 10;

-- =====================================================================
-- 9. ROW LEVEL SECURITY (RLS)
-- =====================================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pet_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pet_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.focus_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Own user profile" ON public.users;
CREATE POLICY "Own user profile" ON public.users FOR ALL USING (auth.uid() = id);

DROP POLICY IF EXISTS "Own pet" ON public.pets;
CREATE POLICY "Own pet" ON public.pets FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Own pet stats" ON public.pet_stats;
CREATE POLICY "Own pet stats" ON public.pet_stats FOR ALL USING (
  pet_id IN (SELECT id FROM public.pets WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Own inventory" ON public.pet_inventory;
CREATE POLICY "Own inventory" ON public.pet_inventory FOR ALL USING (
  pet_id IN (SELECT id FROM public.pets WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Own tasks" ON public.tasks;
CREATE POLICY "Own tasks" ON public.tasks FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Own focus" ON public.focus_sessions;
CREATE POLICY "Own focus" ON public.focus_sessions FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Own chat" ON public.chat_history;
CREATE POLICY "Own chat" ON public.chat_history FOR ALL USING (auth.uid() = user_id);

-- =====================================================================
-- 10. 100% HAPPINESS CARE ACTION RPC
-- =====================================================================
CREATE OR REPLACE FUNCTION public.apply_pet_care_action(
  p_user_id UUID,
  p_action TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_pet_id UUID;
  v_hunger NUMERIC;
  v_happiness NUMERIC;
  v_energy NUMERIC;
  v_xp INT;
  v_tasks_done_today INT;
  v_focus_done_today INT;
  v_delta_happy NUMERIC := 0;
  v_max_allowed_happy NUMERIC := 85.0;
BEGIN
  SELECT p.id, ps.hunger, ps.happiness, ps.energy, ps.xp
  INTO v_pet_id, v_hunger, v_happiness, v_energy, v_xp
  FROM public.pets p
  JOIN public.pet_stats ps ON ps.pet_id = p.id
  WHERE p.user_id = p_user_id;

  IF v_pet_id IS NULL THEN
    RETURN jsonb_build_object('error', 'Pet not found');
  END IF;

  SELECT COUNT(*) INTO v_tasks_done_today
  FROM public.tasks
  WHERE user_id = p_user_id AND is_completed = true AND created_at >= CURRENT_DATE;

  SELECT COUNT(*) INTO v_focus_done_today
  FROM public.focus_sessions
  WHERE user_id = p_user_id AND completed = true AND started_at >= CURRENT_DATE;

  IF v_hunger >= 80 AND v_energy >= 75 THEN
    v_max_allowed_happy := 95.0;
    IF (v_tasks_done_today >= 2 OR v_focus_done_today >= 1) THEN
      v_max_allowed_happy := 100.0;
    END IF;
  END IF;

  IF p_action = 'feed' THEN
    v_hunger := LEAST(100, v_hunger + 22);
    v_delta_happy := CASE WHEN v_happiness < 80 THEN 8 ELSE 2 END;
    v_xp := v_xp + 10;
  ELSIF p_action = 'pet' THEN
    v_delta_happy := CASE WHEN v_happiness < 85 THEN 6 ELSE 1.5 END;
    v_xp := v_xp + 5;
  ELSIF p_action = 'ai_chat' THEN
    v_delta_happy := CASE WHEN v_happiness < 85 THEN 3 ELSE 0.5 END;
    v_xp := v_xp + 8;
  ELSIF p_action = 'task_done' OR p_action = 'focus_done' THEN
    v_energy := GREATEST(0, v_energy - 5);
    v_delta_happy := CASE WHEN v_happiness < 90 THEN 12 ELSE 4 END;
    v_xp := v_xp + 25;
  END IF;

  v_happiness := LEAST(v_max_allowed_happy, GREATEST(0, v_happiness + v_delta_happy));

  UPDATE public.pet_stats
  SET
    hunger = v_hunger,
    happiness = v_happiness,
    energy = v_energy,
    xp = v_xp,
    level = GREATEST(1, (v_xp / 100) + 1),
    last_calculated_at = now()
  WHERE pet_id = v_pet_id;

  RETURN jsonb_build_object(
    'hunger', v_hunger,
    'happiness', v_happiness,
    'energy', v_energy,
    'xp', v_xp,
    'max_allowed_happy', v_max_allowed_happy
  );
END;
$$;
