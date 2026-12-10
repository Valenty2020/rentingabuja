import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Card, IconButton, Text, useTheme } from 'react-native-paper';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

import { useDeleteSavedSearch, useGetSavedSearches, useSaveSearch } from '@/api/savedSearches';
import { useAuthStore } from '@/store/authStore';
import { useModerationStore } from '@/store/moderationStore';

interface Property {
  id: number;
  title: string;
  price: number;
  location: string;
  type: string;
  purpose: string;
  image: string;
  is_featured?: boolean;
  bedrooms?: number;
  bathrooms?: number;
  toilets?: number;
}

interface PropertyCardProps {
  property: Property;
  onPress: () => void;
}

export default function PropertyCard({ property, onPress }: PropertyCardProps) {
  const theme = useTheme();
  const isReported = useModerationStore((state) => state.isReported(property.id, 'property'));

  // Saved Searches API integration for inline bookmarking
  const { user } = useAuthStore();
  const { data: savedSearches } = useGetSavedSearches();
  const saveSearchMutation = useSaveSearch();
  const deleteSavedSearchMutation = useDeleteSavedSearch();

  const matchedSavedSearch = (savedSearches || []).find(
    (s) => Number(s.property_id) === Number(property.id),
  );
  const isSaved = !!matchedSavedSearch;

  const handleSaveListing = (e: any) => {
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
            text1: 'Listing Removed',
            text2: 'Removed from your saved properties.',
          });
        },
        onError: (err: any) => {
          Toast.show({
            type: 'error',
            text1: 'Failed to Remove Listing',
            text2: err?.message || 'Please try again.',
          });
        },
      });
    } else {
      saveSearchMutation.mutate(
        {
          property_id: Number(property.id),
          location: property.location,
          property_type: property.type,
          max_price: property.price,
        },
        {
          onSuccess: () => {
            Toast.show({
              type: 'success',
              text1: 'Listing Bookmarked',
              text2: 'Successfully saved to your profile!',
            });
          },
          onError: (err: any) => {
            Toast.show({
              type: 'error',
              text1: 'Failed to Bookmark Listing',
              text2: err?.message || 'Please try again.',
            });
          },
        },
      );
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0,
    }).format(value);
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
        onPress={handleSaveListing}
        style={{
          position: 'absolute',
          top: 8,
          right: 8,
          margin: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.4)',
          zIndex: 10,
        }}
      />
      {property.image ? (
        <Image
          source={{ uri: property.image }}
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
          <IconButton icon="home-city-outline" size={36} iconColor={theme.colors.outline} />
        </View>
      )}
      <View style={styles.badgeContainer}>
        <View style={[styles.badge, { backgroundColor: theme.colors.primary }]}>
          <Text style={styles.badgeText}>{property.purpose.toUpperCase()}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: theme.colors.secondary, marginLeft: 6 }]}>
          <Text style={styles.badgeText}>{property.type.toUpperCase()}</Text>
        </View>
        {property.is_featured && (
          <View style={[styles.badge, { backgroundColor: '#00D084', marginLeft: 6 }]}>
            <Text style={styles.badgeText}>⚡ SPONSORED</Text>
          </View>
        )}
        {isReported && (
          <View style={[styles.badge, { backgroundColor: '#FF3B30', marginLeft: 6 }]}>
            <Text style={styles.badgeText}>🚨 SCAM ALERT</Text>
          </View>
        )}
      </View>
      <Card.Content style={styles.cardContent}>
        <View style={styles.priceRow}>
          <Text
            variant="headlineSmall"
            style={[styles.price, { color: theme.colors.primary, flexShrink: 1 }]}
            numberOfLines={2}
          >
            {formatCurrency(property.price)}
          </Text>
          {property.purpose === 'rent' ? (
            <Text variant="bodySmall" style={{ color: theme.colors.outline, marginLeft: 2 }}>
              / year
            </Text>
          ) : null}
        </View>
        <Text variant="titleMedium" style={styles.title} numberOfLines={1}>
          {property.title}
        </Text>
        <Text variant="bodyMedium" style={{ color: theme.colors.outline }}>
          📍 {property.location}
        </Text>
        <View
          style={[
            styles.features,
            { borderTopColor: theme.colors.outlineVariant, alignItems: 'center', flexWrap: 'wrap' },
          ]}
        >
          {property.bedrooms ? (
            <>
              <Ionicons
                name="bed"
                size={14}
                color={theme.colors.primary}
                style={{ marginRight: 4 }}
              />
              <Text variant="bodySmall" style={styles.featureText}>
                {property.bedrooms} Beds
              </Text>
            </>
          ) : null}

          {property.bathrooms ? (
            <>
              <MaterialCommunityIcons
                name="shower"
                size={14}
                color={theme.colors.primary}
                style={{ marginRight: 4, marginLeft: property.bedrooms ? 8 : 0 }}
              />
              <Text variant="bodySmall" style={styles.featureText}>
                {property.bathrooms} Baths
              </Text>
            </>
          ) : null}

          {property.toilets ? (
            <>
              <MaterialCommunityIcons
                name="toilet"
                size={14}
                color={theme.colors.primary}
                style={{ marginRight: 4, marginLeft: (property.bedrooms || property.bathrooms) ? 8 : 0 }}
              />
              <Text variant="bodySmall" style={styles.featureText}>
                {property.toilets} Toilets
              </Text>
            </>
          ) : null}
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
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 4,
  },
  price: {
    fontWeight: 'bold',
  },
  title: {
    fontWeight: 'bold',
    marginTop: 4,
  },
  features: {
    flexDirection: 'row',
    marginTop: 12,
    borderTopWidth: 1,
    paddingTop: 8,
  },
  featureText: {
    marginRight: 16,
    fontWeight: 'bold',
  },
});
