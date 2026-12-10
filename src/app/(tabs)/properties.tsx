import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator, Platform, Pressable } from 'react-native';
import {
  Text,
  Searchbar,
  Chip,
  useTheme,
  Button,
  Portal,
  Modal,
  TextInput,
  IconButton,
  FAB,
} from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import PropertyCard from '@/components/PropertyCard';
import SkeletonLoader from '@/components/SkeletonLoader';
import Toast from 'react-native-toast-message';
import { useSaveSearch } from '@/api/savedSearches';
import { useGetProperties } from '@/api/properties';
import { useAuthStore } from '@/store/authStore';

interface Property {
  id: number;
  title: string;
  price: number;
  location: string;
  type: string;
  purpose: string;
  image: string;
  latitude: number;
  longitude: number;
  bedrooms?: number;
  bathrooms?: number;
  toilets?: number;
}

const SUGGESTIONS = [
  { name: 'All' },
  { name: 'Maitama' },
  { name: 'Wuse 2' },
  { name: 'Gwarinpa' },
  { name: 'Garki' },
  { name: 'Duplex' },
  { name: 'Flat' },
];

export default function PropertiesScreen() {
  const theme = useTheme();
  const { user } = useAuthStore();
  const params = useLocalSearchParams() as any;
  const [searchQuery, setSearchQuery] = useState(params.query || '');
  const [filterVisible, setFilterVisible] = useState(false);
  const [selectedType, setSelectedType] = useState<string | null>(params.type || null);
  const [selectedPurpose, setSelectedPurpose] = useState<string | null>(params.purpose || null);
  const [maxPrice, setMaxPrice] = useState(params.maxPrice || '');

  useEffect(() => {
    if (params.query !== undefined) setSearchQuery(params.query || '');
    if (params.type !== undefined) setSelectedType(params.type || null);
    if (params.purpose !== undefined) setSelectedPurpose(params.purpose || null);
    if (params.maxPrice !== undefined) setMaxPrice(params.maxPrice || '');
  }, [params]);

  // Pull-to-refresh & pagination states
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  // Dynamic Query from real database feed
  const { data: serverProperties, isLoading, refetch } = useGetProperties();
  const saveSearchMutation = useSaveSearch();

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refetch();
      Toast.show({
        type: 'success',
        text1: 'Feed Updated',
        text2: 'Latest property listings successfully retrieved.',
      });
    } catch {
      Toast.show({
        type: 'error',
        text1: 'Refresh Failed',
        text2: 'Unable to connect to live server.',
      });
    } finally {
      setRefreshing(false);
    }
  };

  const handleLoadMore = () => {
    if (loadingMore) return;
    setLoadingMore(true);
    setTimeout(() => {
      setLoadingMore(false);
    }, 1000);
  };

  const handleSaveSearch = () => {
    saveSearchMutation.mutate(
      {
        location: searchQuery.trim() || undefined,
        property_type: selectedType ? selectedType.toLowerCase() : undefined,
        max_price: maxPrice ? parseFloat(maxPrice) : undefined,
      },
      {
        onSuccess: () => {
          Toast.show({
            type: 'success',
            text1: 'Search Saved',
            text2:
              'Alerts successfully activated! You will receive push notifications for matching listings.',
          });
        },
        onError: (err: any) => {
          Toast.show({
            type: 'error',
            text1: 'Failed to Save Search',
            text2: err?.message || 'Could not save search. Please try again.',
          });
        },
      },
    );
  };

  // Map server records cleanly to frontend properties interface
  const propertiesList: Property[] = (serverProperties || []).map((p: any) => ({
    id: p.id,
    title: p.title,
    price: Number(p.price),
    location: p.address || `${p.area}, ${p.city}` || 'Abuja',
    type: p.type || 'apartment',
    purpose: p.purpose || 'rent',
    image: p.main_image || p.image_url || p.image || '',
    latitude: Number(p.latitude) || 9.0765,
    longitude: Number(p.longitude) || 7.3986,
    bedrooms: p.bedrooms,
    bathrooms: p.bathrooms,
    toilets: p.toilets,
  }));

  const filteredProperties = propertiesList.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.location.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = !selectedType || item.type.toLowerCase() === selectedType.toLowerCase();
    const matchesPurpose =
      !selectedPurpose || item.purpose.toLowerCase() === selectedPurpose.toLowerCase();
    const matchesPrice = !maxPrice || item.price <= parseFloat(maxPrice);

    return matchesSearch && matchesType && matchesPurpose && matchesPrice;
  });

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header Filters */}
      <View style={styles.searchWrapper}>
        <Button
          icon="tune"
          mode="contained-tonal"
          onPress={() => setFilterVisible(true)}
          style={[styles.filterButton, { flex: 1, height: 48, justifyContent: 'center', margin: 0 }]}
        >
          Filters
        </Button>
      </View>

      {/* Suggestion Quick Chips */}
      <View style={styles.suggestionChips}>
        <FlatList
          data={SUGGESTIONS}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.name}
          renderItem={({ item }) => {
            const isAll = item.name === 'All';
            const isActive = isAll ? (searchQuery === '') : (searchQuery.toLowerCase() === item.name.toLowerCase());
            return (
              <Pressable
                onPress={() => {
                  if (isAll) {
                    setSearchQuery('');
                  } else {
                    setSearchQuery(isActive ? '' : item.name);
                  }
                }}
                style={[
                  styles.categoryButton,
                  {
                    borderColor: theme.colors.primary,
                    backgroundColor: isActive ? theme.colors.primary : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.categoryText,
                    {
                      color: isActive ? '#ffffff' : theme.colors.primary,
                    },
                  ]}
                >
                  {item.name}
                </Text>
              </Pressable>
            );
          }}
        />
      </View>

      <FlatList
        data={filteredProperties}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        initialNumToRender={4}
        maxToRenderPerBatch={4}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        ListEmptyComponent={
          isLoading || refreshing ? (
            <View style={{ paddingVertical: 32 }}>
              <SkeletonLoader />
              <SkeletonLoader />
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Text variant="titleMedium" style={{ color: theme.colors.outline }}>
                No properties matched your criteria
              </Text>
            </View>
          )
        }
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator size="small" color={theme.colors.primary} style={{ margin: 16 }} />
          ) : null
        }
        renderItem={({ item }) => (
          <PropertyCard
            property={item}
            onPress={() => router.push(`/property/${item.id}?referrer=properties`)}
          />
        )}
      />

      {/* Filter Modal Dialog */}
      <Portal>
        <Modal
          visible={filterVisible}
          onDismiss={() => setFilterVisible(false)}
          contentContainerStyle={[styles.modal, { backgroundColor: theme.colors.elevation.level3 }]}
        >
          <Text variant="headlineSmall" style={{ fontWeight: 'bold', marginBottom: 16 }}>
            Filter Listings
          </Text>

          <Text variant="titleMedium" style={styles.modalSub}>
            Purpose
          </Text>
          <View style={styles.modalRow}>
            {['Rent', 'Sale', 'Shortlet'].map((p) => {
              const isActive = selectedPurpose === p;
              return (
                <Pressable
                  key={p}
                  onPress={() => setSelectedPurpose(isActive ? null : p)}
                  style={[
                    styles.categoryButton,
                    {
                      borderColor: isActive ? theme.colors.primary : theme.colors.outlineVariant,
                      backgroundColor: isActive ? theme.colors.primary : 'transparent',
                      marginBottom: 8,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: isActive ? '#ffffff' : theme.colors.onSurfaceVariant,
                      fontWeight: 'bold',
                      fontSize: 13,
                    }}
                  >
                    {p}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text variant="titleMedium" style={styles.modalSub}>
            Property Type
          </Text>
          <View style={styles.modalRow}>
            {[
              'Duplex',
              'Bungalow',
              'Apartment',
              'Land',
              'Commercial',
              'Warehouse',
              'Shop',
              'Office Space',
              'Terrace',
              'Flat',
            ].map((t) => {
              const isActive = selectedType === t;
              return (
                <Pressable
                  key={t}
                  onPress={() => setSelectedType(isActive ? null : t)}
                  style={[
                    styles.categoryButton,
                    {
                      borderColor: isActive ? theme.colors.primary : theme.colors.outlineVariant,
                      backgroundColor: isActive ? theme.colors.primary : 'transparent',
                      marginBottom: 8,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: isActive ? '#ffffff' : theme.colors.onSurfaceVariant,
                      fontWeight: 'bold',
                      fontSize: 13,
                    }}
                  >
                    {t}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <TextInput
            label="Maximum Price (₦)"
            value={maxPrice}
            onChangeText={setMaxPrice}
            keyboardType="numeric"
            style={styles.modalInput}
          />

          <View style={[styles.modalRow, { justifyContent: 'flex-end', marginTop: 24 }]}>
            <Button
              onPress={() => {
                setSelectedPurpose(null);
                setSelectedType(null);
                setMaxPrice('');
                setFilterVisible(false);
              }}
              style={{ marginRight: 8 }}
            >
              Reset
            </Button>
            <Button mode="contained" onPress={() => setFilterVisible(false)}>
              Apply Filters
            </Button>
          </View>
        </Modal>
      </Portal>

      <FAB
        icon="plus"
        label="List Property"
        onPress={() => {
          if (!user) {
            router.push('/(auth)/login');
          } else {
            router.push('/property/create');
          }
        }}
        style={[
          styles.fab,
          {
            backgroundColor: theme.colors.primary,
          },
        ]}
        color="#ffffff"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  searchbar: {
    flex: 1,
    height: 48,
    borderRadius: 8,
  },
  filterButton: {
    marginLeft: 8,
    height: 48,
    justifyContent: 'center',
    borderRadius: 8,
  },
  suggestionChips: {
    paddingLeft: 16,
    paddingBottom: 8,
  },
  chip: {
    marginRight: 8,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
    height: 38,
    justifyContent: 'center',
  },
  categoryIcon: {
    marginRight: 6,
  },
  categoryText: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  saveSearchBtn: {
    marginLeft: 8,
    borderRadius: 8,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 64,
  },
  modal: {
    padding: 24,
    margin: 20,
    borderRadius: 16,
  },
  modalSub: {
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  modalRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  modalSelectBtn: {
    marginRight: 8,
    marginBottom: 8,
  },
  modalInput: {
    marginTop: 16,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 16,
    borderRadius: 28,
    zIndex: 999,
  },
});
