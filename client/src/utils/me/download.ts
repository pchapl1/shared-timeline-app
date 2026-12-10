// "Download my memories": everything you added, as a JSON file with links
// to your photos, handed to the share sheet (save to Files, AirDrop, email).

import { Alert, Platform, Share } from 'react-native';

import { exportMyData } from '@/services/me';

export async function downloadMyData() {
  try {
    const data = await exportMyData();
    const text = JSON.stringify(data, null, 2);
    if (Platform.OS === 'web') {
      const blob = new Blob([text], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'timelines-export.json';
      link.click();
      return;
    }
    await Share.share({ title: 'Timelines export', message: text });
  } catch {
    Alert.alert('Could not download', 'Please try again in a moment.');
  }
}
