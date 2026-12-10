import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { useTheme } from 'react-native-paper';

export default function SkeletonLoader() {
  const theme = useTheme();
  const [pulseAnim] = useState(() => new Animated.Value(0.3));

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.8,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [pulseAnim]);

  return (
    <View style={[styles.card, { backgroundColor: theme.colors.elevation.level1 }]}>
      <Animated.View
        style={[styles.cover, { opacity: pulseAnim, backgroundColor: theme.colors.outlineVariant }]}
      />
      <View style={styles.content}>
        <Animated.View
          style={[
            styles.title,
            { opacity: pulseAnim, backgroundColor: theme.colors.outlineVariant },
          ]}
        />
        <Animated.View
          style={[
            styles.subtitle,
            { opacity: pulseAnim, backgroundColor: theme.colors.outlineVariant },
          ]}
        />
        <View style={styles.features}>
          <Animated.View
            style={[
              styles.feat,
              { opacity: pulseAnim, backgroundColor: theme.colors.outlineVariant },
            ]}
          />
          <Animated.View
            style={[
              styles.feat,
              { opacity: pulseAnim, backgroundColor: theme.colors.outlineVariant },
            ]}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
    height: 280,
  },
  cover: {
    height: 180,
    width: '100%',
  },
  content: {
    padding: 16,
  },
  title: {
    height: 18,
    width: '40%',
    borderRadius: 4,
    marginBottom: 8,
  },
  subtitle: {
    height: 14,
    width: '70%',
    borderRadius: 4,
    marginBottom: 12,
  },
  features: {
    flexDirection: 'row',
  },
  feat: {
    height: 12,
    width: 60,
    borderRadius: 4,
    marginRight: 16,
  },
});
