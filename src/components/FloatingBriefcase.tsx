import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { Badge, useTheme, IconButton } from 'react-native-paper';
import { router, useSegments } from 'expo-router';
import { useInspectionCartStore } from '@/store/inspectionCartStore';

export default function FloatingBriefcase() {
  const theme = useTheme();
  const segments = useSegments() as any;
  const items = useInspectionCartStore((state) => state.items);
  const cartCount = items.length;

  // Do not show floating briefcase if cart is empty
  if (cartCount === 0) {
    return null;
  }

  // Determine if we should hide the briefcase on specific screens
  const currentGroup = segments[0];
  const isProtectedSegment =
    currentGroup === '(auth)' ||
    currentGroup === 'inspection' ||
    currentGroup === 'booking' ||
    currentGroup === 'wallet';

  if (isProtectedSegment) {
    return null;
  }

  return (
    <View style={styles.floatingContainer}>
      <Pressable
        onPress={() => router.push('/inspection/book')}
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
      >
        <IconButton icon="briefcase-outline" iconColor="#ffffff" size={28} style={styles.icon} />
        <Badge style={[styles.badge, { backgroundColor: theme.colors.error }]}>{cartCount}</Badge>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  floatingContainer: {
    position: 'absolute',
    bottom: 90, // Positioned above the bottom navigation tabs
    right: 20,
    zIndex: 9999,
  },
  fab: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
  },
  icon: {
    margin: 0,
    padding: 0,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    fontWeight: 'bold',
    fontSize: 12,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
});
