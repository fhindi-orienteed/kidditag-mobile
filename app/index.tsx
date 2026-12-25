import React from 'react';
import { View } from 'react-native';
import { Colors } from '../src/theme';

// RootNavigator in app/_layout.tsx handles routing to /onboarding, /(auth)/login, or /(tabs)
export default function Index() {
  return <View style={{ flex: 1, backgroundColor: Colors.bg }} />;
}
