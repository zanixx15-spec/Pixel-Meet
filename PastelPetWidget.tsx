import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';

export interface WidgetPetData {
  petName: string;
  happiness: number;
  hunger: number;
  energy: number;
  moodEmoji: string;
}

export function PastelPetWidget({
  petName = 'Pixel',
  happiness = 82,
  hunger = 75,
  energy = 88,
  moodEmoji = '🐰',
}: Partial<WidgetPetData>) {
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <FlexWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: '#FFF8FB',
        borderRadius: 20,
        padding: 14,
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: 'match_parent' }}>
        <FlexWidget style={{ flexDirection: 'column' }}>
          <TextWidget text={timeStr} style={{ fontSize: 22, fontWeight: 'bold', color: '#3A2E39' }} />
          <TextWidget text={dateStr} style={{ fontSize: 12, color: '#8A7988' }} />
        </FlexWidget>

        <FlexWidget
          style={{
            backgroundColor: '#FFD1DC',
            borderRadius: 14,
            paddingHorizontal: 10,
            paddingVertical: 6,
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          <TextWidget text={`${moodEmoji} ${petName}`} style={{ fontSize: 14, fontWeight: 'bold', color: '#3A2E39' }} />
        </FlexWidget>
      </FlexWidget>

      <FlexWidget
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          backgroundColor: '#FFFFFF',
          borderRadius: 12,
          padding: 8,
          width: 'match_parent',
        }}
      >
        <TextWidget text={`💖 ${Math.round(happiness)}%`} style={{ fontSize: 12, fontWeight: '600', color: '#D64576' }} />
        <TextWidget text={`🍓 ${Math.round(hunger)}%`} style={{ fontSize: 12, fontWeight: '600', color: '#E07A3F' }} />
        <TextWidget text={`⚡ ${Math.round(energy)}%`} style={{ fontSize: 12, fontWeight: '600', color: '#3D8B74' }} />
      </FlexWidget>

      <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between', width: 'match_parent' }}>
        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: 'mypet://feed' }}
          style={{ backgroundColor: '#FFD1DC', borderRadius: 10, paddingVertical: 6, paddingHorizontal: 12 }}
        >
          <TextWidget text="🍓 Feed" style={{ fontSize: 12, fontWeight: 'bold', color: '#3A2E39' }} />
        </FlexWidget>

        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: 'mypet://focus' }}
          style={{ backgroundColor: '#B5EAD7', borderRadius: 10, paddingVertical: 6, paddingHorizontal: 12 }}
        >
          <TextWidget text="⏱ Focus" style={{ fontSize: 12, fontWeight: 'bold', color: '#264D3E' }} />
        </FlexWidget>

        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: 'mypet://ai' }}
          style={{ backgroundColor: '#C7CEEA', borderRadius: 10, paddingVertical: 6, paddingHorizontal: 12 }}
        >
          <TextWidget text="✨ AI Chat" style={{ fontSize: 12, fontWeight: 'bold', color: '#2D3459' }} />
        </FlexWidget>
      </FlexWidget>
    </FlexWidget>
  );
}
