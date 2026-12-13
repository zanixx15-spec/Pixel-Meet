import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView, StyleSheet, Alert } from 'react-native';
import * as Linking from 'expo-linking';
import { PastelPet3DView } from '../src/components/Pet3DView';
import { syncPetToHomeWidget } from '../src/widgets/widgetTaskHandler';
import { supabase } from '../src/lib/supabase';

export default function HomeScreen() {
  const [tab, setTab] = useState<'pet' | 'ai' | 'tasks' | 'rank'>('pet');
  const [petName] = useState('Pixel');
  const [hunger, setHunger] = useState(74);
  const [happiness, setHappiness] = useState(68);
  const [energy, setEnergy] = useState(82);
  const [palette, setPalette] = useState({ body: '#FFD1DC', accent: '#B5EAD7', eyes: '#2D2D2D' });

  const [tasks, setTasks] = useState<{ id: string; title: string; done: boolean }[]>([
    { id: '1', title: 'Complete 25m Focus Session', done: false },
    { id: '2', title: 'Organize daily goals', done: false },
  ]);
  const [newTask, setNewTask] = useState('');
  const [focusSec, setFocusSec] = useState(25 * 60);
  const [focusRunning, setFocusRunning] = useState(false);

  const [aiMode, setAiMode] = useState<'chat' | 'writing' | 'translation' | 'tasks'>('chat');
  const [aiInput, setAiInput] = useState('');
  const [aiReply, setAiReply] = useState('မင်္ဂလာပါ! Pixel ပါ — ဘာကူညီပေးရမလဲ? ✨');

  const [leaders] = useState([
    { username: 'sakura_dev', pet_name: 'Pixel', current_happiness: 99.5, level: 12 },
    { username: 'pixel_leo', pet_name: 'Mochi', current_happiness: 97.2, level: 10 },
  ]);

  const url = Linking.useURL();
  useEffect(() => {
    if (!url) return;
    if (url.includes('feed')) handleFeed();
    if (url.includes('focus')) {
      setTab('tasks');
      setFocusRunning(true);
    }
    if (url.includes('ai')) setTab('ai');
  }, [url]);

  useEffect(() => {
    if (!focusRunning) return;
    const id = setInterval(() => {
      setFocusSec((prev) => {
        if (prev <= 1) {
          setFocusRunning(false);
          boostHappiness(10, true);
          Alert.alert('🎉 Focus Complete!', 'Pixel Happiness & XP boosted!');
          return 25 * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [focusRunning]);

  useEffect(() => {
    syncPetToHomeWidget({
      petName,
      happiness,
      hunger,
      energy,
      moodEmoji: happiness >= 80 ? '🥰' : happiness <= 35 ? '🥺' : '🐰',
    });
  }, [petName, happiness, hunger, energy]);

  const boostHappiness = (amount: number, taskBonus = false) => {
    const doneTasks = tasks.filter((t) => t.done).length;
    let maxAllowed = 85;
    if (hunger >= 80 && energy >= 75) {
      maxAllowed = doneTasks >= 2 || taskBonus ? 100 : 95;
    }
    setHappiness((h) => Math.min(maxAllowed, Number((h + (h > 85 ? amount * 0.35 : amount)).toFixed(1))));
  };

  const handleFeed = () => {
    setHunger((h) => Math.min(100, h + 18));
    boostHappiness(7);
  };

  const handlePet = () => {
    boostHappiness(5);
  };

  const toggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === id && !t.done) {
          boostHappiness(9, true);
          return { ...t, done: true };
        }
        return t;
      })
    );
  };

  const addTask = () => {
    if (!newTask.trim()) return;
    setTasks((prev) => [...prev, { id: Date.now().toString(), title: newTask.trim(), done: false }]);
    setNewTask('');
  };

  const sendAiPrompt = async () => {
    if (!aiInput.trim()) return;
    setAiReply('စဉ်းစားနေပါတယ်... ✨');
    try {
      const { data, error } = await supabase.functions.invoke('ai-assistant', {
        body: { mode: aiMode, prompt: aiInput },
      });
      if (error) throw error;
      setAiReply(data.reply);
      boostHappiness(3);
    } catch {
      setAiReply(`[${aiMode.toUpperCase()}] Supabase Edge Function ချိတ်ဆက်ပြီးပါက AI အဖြေ တိုက်ရိုက်ပေါ်ပါမည်။`);
    }
    setAiInput('');
  };

  const mood = energy < 20 ? 'sleep' : happiness >= 80 ? 'happy' : happiness <= 35 ? 'sad' : 'idle';

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <Text style={styles.header}>✨ Meet {petName} — 3D Companion</Text>

      <PastelPet3DView palette={palette} mood={mood} />

      <View style={styles.statsCard}>
        <Text style={styles.statText}>💖 Happiness: {happiness}% (100% requires full Hunger, Energy & Tasks)</Text>
        <Text style={styles.statText}>🍓 Hunger: {hunger}%   |   ⚡ Energy: {energy}%</Text>
      </View>

      <View style={styles.tabRow}>
        {(['pet', 'ai', 'tasks', 'rank'] as const).map((t) => (
          <TouchableOpacity key={t} style={[styles.tabBtn, tab === t && styles.tabActive]} onPress={() => setTab(t)}>
            <Text style={styles.tabLabel}>{t.toUpperCase()}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'pet' && (
        <View style={styles.card}>
          <View style={styles.row}>
            <TouchableOpacity style={styles.actionBtn} onPress={handleFeed}><Text style={styles.btnText}>🍓 Feed</Text></TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={handlePet}><Text style={styles.btnText}>🤍 Pet</Text></TouchableOpacity>
          </View>
          <Text style={styles.subTitle}>Pastel Theme Customization</Text>
          <View style={styles.row}>
            <TouchableOpacity style={[styles.swatch, { backgroundColor: '#FFD1DC' }]} onPress={() => setPalette({ body: '#FFD1DC', accent: '#B5EAD7', eyes: '#2D2D2D' })} />
            <TouchableOpacity style={[styles.swatch, { backgroundColor: '#C7CEEA' }]} onPress={() => setPalette({ body: '#C7CEEA', accent: '#FFDAC1', eyes: '#2D2D2D' })} />
            <TouchableOpacity style={[styles.swatch, { backgroundColor: '#E2F0CB' }]} onPress={() => setPalette({ body: '#E2F0CB', accent: '#FFB7B2', eyes: '#2D2D2D' })} />
          </View>
        </View>
      )}

      {tab === 'ai' && (
        <View style={styles.card}>
          <View style={styles.row}>
            {(['chat', 'writing', 'translation', 'tasks'] as const).map((m) => (
              <TouchableOpacity key={m} style={[styles.miniPill, aiMode === m && styles.tabActive]} onPress={() => setAiMode(m)}>
                <Text style={{ fontSize: 12, fontWeight: '600' }}>{m}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.replyBox}>{aiReply}</Text>
          <TextInput style={styles.input} placeholder="Ask Pixel AI anything..." value={aiInput} onChangeText={setAiInput} />
          <TouchableOpacity style={styles.actionBtn} onPress={sendAiPrompt}><Text style={styles.btnText}>Send to AI ✨</Text></TouchableOpacity>
        </View>
      )}

      {tab === 'tasks' && (
        <View style={styles.card}>
          <Text style={styles.subTitle}>⏱ Focus Timer: {Math.floor(focusSec / 60)}:{String(focusSec % 60).padStart(2, '0')}</Text>
          <TouchableOpacity style={styles.actionBtn} onPress={() => setFocusRunning(!focusRunning)}>
            <Text style={styles.btnText}>{focusRunning ? 'Pause Focus' : 'Start 25m Focus'}</Text>
          </TouchableOpacity>

          <Text style={[styles.subTitle, { marginTop: 14 }]}>📝 To-Do List (Complete 2+ for 100% Happiness)</Text>
          <View style={styles.row}>
            <TextInput style={[styles.input, { flex: 1, marginBottom: 0 }]} placeholder="New task..." value={newTask} onChangeText={setNewTask} />
            <TouchableOpacity style={styles.actionBtn} onPress={addTask}><Text style={styles.btnText}>+</Text></TouchableOpacity>
          </View>
          {tasks.map((item) => (
            <TouchableOpacity key={item.id} onPress={() => toggleTask(item.id)} style={styles.taskRow}>
              <Text style={{ textDecorationLine: item.done ? 'line-through' : 'none' }}>{item.done ? '✅' : '⬜'} {item.title}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {tab === 'rank' && (
        <View style={styles.card}>
          <Text style={styles.subTitle}>🏆 Top 1–10 Happiness Leaderboard</Text>
          {leaders.map((u, idx) => (
            <View key={u.username} style={styles.taskRow}>
              <Text style={{ fontWeight: '700' }}>#{idx + 1} @{u.username} ({u.pet_name}) — 💖 {u.current_happiness}%</Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF8FB', padding: 16, paddingTop: 46 },
  header: { fontSize: 20, fontWeight: '800', textAlign: 'center', color: '#3A2E39', marginBottom: 10 },
  statsCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 12, marginTop: 10 },
  statText: { fontSize: 13, fontWeight: '600', color: '#4A3B47', marginVertical: 2 },
  tabRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  tabBtn: { flex: 1, paddingVertical: 10, marginHorizontal: 3, borderRadius: 12, backgroundColor: '#F3E6EC', alignItems: 'center' },
  tabActive: { backgroundColor: '#FFD1DC' },
  tabLabel: { fontWeight: '700', fontSize: 12, color: '#3A2E39' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 14, marginTop: 12 },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 10 },
  actionBtn: { backgroundColor: '#FFD1DC', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center' },
  btnText: { fontWeight: '700', color: '#3A2E39' },
  subTitle: { fontWeight: '700', fontSize: 14, color: '#3A2E39', marginBottom: 8 },
  swatch: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: '#FFF' },
  miniPill: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10, backgroundColor: '#F3E6EC' },
  replyBox: { backgroundColor: '#FFF8FB', padding: 12, borderRadius: 12, marginBottom: 10, color: '#3A2E39' },
  input: { backgroundColor: '#F9F2F5', borderRadius: 12, padding: 10, marginBottom: 10 },
  taskRow: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F5EBF0' },
});
