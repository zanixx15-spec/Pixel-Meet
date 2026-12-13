import React from 'react';
import { WidgetTaskHandlerProps, requestWidgetUpdate } from 'react-native-android-widget';
import { PastelPetWidget, WidgetPetData } from './PastelPetWidget';

export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED':
      props.renderWidget(<PastelPetWidget />);
      break;
    default:
      break;
  }
}

export async function syncPetToHomeWidget(data: WidgetPetData) {
  try {
    await requestWidgetUpdate({
      widgetName: 'PastelPetWidget',
      renderWidget: () => <PastelPetWidget {...data} />,
    });
  } catch (e) {
    console.log('Widget sync skipped (not on Android home screen yet):', e);
  }
}
