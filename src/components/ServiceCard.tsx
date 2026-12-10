import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Avatar, Card, IconButton, Text, useTheme } from 'react-native-paper';
import Toast from 'react-native-toast-message';

import { useDeleteSavedSearch, useGetSavedSearches, useSaveSearch } from '@/api/savedSearches';
import { useAuthStore } from '@/store/authStore';

interface Service {
  id: number;
  title: string;
  providerName: string;
  category: string;
  pricing: string;
  location: string;
  avatar: string;
  image_url: string;
  is_verified?: boolean;
}

interface ServiceCardProps {
  service: Service;
  onPress: () => void;
}

export default function ServiceCard({ service, onPress }: ServiceCardProps) {
  const theme = useTheme();
  const { user } = useAuthStore();
  const { data: savedSearches } = useGetSavedSearches();
  const saveSearchMutation = useSaveSearch();
  const deleteSavedSearchMutation = useDeleteSavedSearch();

  const matchedSavedSearch = (savedSearches || []).find(
    (s) => Number(s.service_id) === Number(service.id),
  );
  const isSaved = !!matchedSavedSearch;

  const handleSaveService = (e: any) => {
    e.stopPropagation();

    if (!user) {
      router.push('/(auth)/login');
      return;
    }

    if (isSaved && matchedSavedSearch) {
      deleteSavedSearchMutation.mutate(matchedSavedSearch.id, {
        onSuccess: () => {
          Toast.show({
            type: 'success',
            text1: 'Service Removed',
            text2: 'Removed from your saved services.',
          });
        },
        onError: (err: any) => {
          Toast.show({
            type: 'error',
            text1: 'Failed to Remove Service',
            text2: err?.message || 'Please try again.',
          });
        },
      });
    } else {
      saveSearchMutation.mutate(
        {
          service_id: Number(service.id),
          location: service.location,
          property_type: service.category,
        },
        {
          onSuccess: () => {
            Toast.show({
              type: 'success',
              text1: 'Service Saved',
              text2: 'Successfully saved to your profile!',
            });
          },
          onError: (err: any) => {
            Toast.show({
              type: 'error',
              text1: 'Failed to Save Service',
              text2: err?.message || 'Please try again.',
            });
          },
        },
      );
    }
  };

  return (
    <Card
      mode="contained"
      style={[
        styles.card,
        {
          backgroundColor: 'transparent',
          borderWidth: 1.5,
          borderColor: theme.colors.primary,
          elevation: 0,
          shadowOpacity: 0,
          shadowOffset: { width: 0, height: 0 },
          shadowRadius: 0,
        },
      ]}
      onPress={onPress}
    >
      <IconButton
        icon={isSaved ? 'heart' : 'heart-outline'}
        iconColor={isSaved ? '#E53E3E' : '#ffffff'}
        size={24}
        onPress={handleSaveService}
        style={{
          position: 'absolute',
          top: 8,
          right: 8,
          margin: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.4)',
          zIndex: 10,
        }}
      />
      {service.image_url ? (
        <Image
          source={{ uri: service.image_url }}
          style={styles.cardCover}
          contentFit="cover"
          transition={0}
          cachePolicy="memory-disk"
        />
      ) : (
        <View
          style={[
            styles.cardCover,
            {
              backgroundColor: theme.colors.elevation.level2,
              justifyContent: 'center',
              alignItems: 'center',
            },
          ]}
        >
          <IconButton icon="tools" size={36} iconColor={theme.colors.outline} />
        </View>
      )}
      <View style={styles.badgeContainer}>
        <View style={[styles.badge, { backgroundColor: theme.colors.secondary }]}>
          <Text style={styles.badgeText}>{service.category || 'Service'}</Text>
        </View>
      </View>
      <Card.Content style={styles.cardContent}>
        <Text
          variant="titleMedium"
          style={{ fontWeight: 'bold', flexShrink: 1 }}
          numberOfLines={2}
        >
          {service.pricing}
        </Text>
        <Text variant="bodyMedium" numberOfLines={1}>
          {service.title}
        </Text>
        <View style={[styles.locationProviderRow, { borderTopColor: theme.colors.outlineVariant }]}>
          <View style={styles.locationContainer}>
            <IconButton icon="map-marker-outline" size={16} style={styles.locationIcon} />
            <Text variant="bodySmall" style={{ color: theme.colors.outline }} numberOfLines={1}>
              {service.location}
            </Text>
          </View>
          {service.providerName && (
            <View style={styles.providerContainer}>
              {service.avatar ? (
                <Avatar.Image size={18} source={{ uri: service.avatar }} style={styles.providerAvatar} />
              ) : (
                <Avatar.Icon size={18} icon="account" style={styles.providerAvatar} />
              )}
              <Text variant="bodySmall" style={[styles.providerName, { color: theme.colors.outline }]} numberOfLines={1}>
                {service.providerName}
              </Text>
            </View>
          )}
        </View>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
    width: '100%',
  },
  cardCover: {
    height: 180,
  },
  badgeContainer: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 50,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  cardContent: {
    padding: 16,
  },
  locationProviderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
    borderTopWidth: 1,
    paddingTop: 8,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: -8,
    flexShrink: 1,
  },
  locationIcon: {
    margin: 0,
    padding: 0,
  },
  providerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  providerAvatar: {
    marginRight: 6,
  },
  providerName: {
    maxWidth: 130,
  },
});
