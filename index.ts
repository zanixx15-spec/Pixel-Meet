import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

serve(async () => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const fcmServerKey = Deno.env.get("FCM_SERVER_KEY");

  const { data: rows, error } = await supabase
    .from("pet_stats")
    .select(`
      pet_id, hunger, happiness, energy, peak_happiness_minutes, last_calculated_at,
      pets!inner(id, name, user_id, users!inner(id, push_token, last_notified_at))
    `);

  if (error || !rows) {
    return new Response(JSON.stringify({ error }), { status: 500 });
  }

  const now = Date.now();

  for (const r of rows) {
    const lastCalc = new Date(r.last_calculated_at).getTime();
    const elapsedHours = Math.max(0, (now - lastCalc) / (1000 * 60 * 60));
    if (elapsedHours < 0.05) continue;

    const hungerDecay = 4.5 * elapsedHours;
    const energyDecay = 3.0 * elapsedHours;
    let happyDecayRate = 3.5;

    if (r.hunger < 40 || r.energy < 40) happyDecayRate = 8.0;
    if (r.happiness >= 95) happyDecayRate = 10.0;

    const newHunger = Math.max(0, Number((r.hunger - hungerDecay).toFixed(2)));
    const newEnergy = Math.max(0, Number((r.energy - energyDecay).toFixed(2)));
    const newHappiness = Math.max(0, Number((r.happiness - happyDecayRate * elapsedHours).toFixed(2)));

    const addedPeakMinutes = r.happiness >= 95 ? Math.round(elapsedHours * 60) : 0;

    await supabase
      .from("pet_stats")
      .update({
        hunger: newHunger,
        energy: newEnergy,
        happiness: newHappiness,
        peak_happiness_minutes: r.peak_happiness_minutes + addedPeakMinutes,
        last_calculated_at: new Date(now).toISOString(),
      })
      .eq("pet_id", r.pet_id);

    const userObj = r.pets.users;
    const lastNotified = userObj.last_notified_at ? new Date(userObj.last_notified_at).getTime() : 0;
    const fourHoursMs = 4 * 60 * 60 * 1000;

    if (newHappiness <= 35 && userObj.push_token && now - lastNotified > fourHoursMs && fcmServerKey) {
      await fetch("https://fcm.googleapis.com/fcm/send", {
        method: "POST",
        headers: {
          Authorization: `key=${fcmServerKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: userObj.push_token,
          notification: {
            title: `${r.pets.name} မပျော်တော့ဘူး! (${Math.round(newHappiness)}%)`,
            body: `${r.pets.name} လေး ဝမ်းနည်းနေပြီ — ဝင်ပြီး ဂရုစိုက်ပေးလိုက်ပါဦး!`,
          },
          data: { route: "/pet" },
        }),
      });

      await supabase
        .from("users")
        .update({ last_notified_at: new Date(now).toISOString() })
        .eq("id", userObj.id);
    }
  }

  return new Response(JSON.stringify({ ok: true, processed: rows.length }), {
    headers: { "Content-Type": "application/json" },
  });
});
