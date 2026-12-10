import { useGetFeaturedProperties, useGetProperties } from '@/api/properties';
import { useDeleteSavedSearch, useGetSavedSearches, useSaveSearch } from '@/api/savedSearches';
import { useGetTrendingServices } from '@/api/services';
import { useAuthStore } from '@/store/authStore';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View, Modal as RNModal } from 'react-native';
import {
  Avatar,
  Card,
  IconButton,
  Searchbar,
  Text,
  useTheme,
  TextInput,
  Button,
  Chip,
} from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { Ionicons } from '@expo/vector-icons';

interface Property {
  id: number;
  title: string;
  price: string;
  location: string;
  image: string;
  type: string;
  rawType: string;
  ownerName?: string;
  ownerImage?: string;
  bedrooms?: number;
  bathrooms?: number;
  toilets?: number;
}

const QUICK_SERVICES = [
  { id: '1', title: 'Plumbing', icon: 'water-pump', color: '#2196F3' },
  { id: '2', title: 'Electrical', icon: 'flash', color: '#FF9800' },
  { id: '3', title: 'Cleaning', icon: 'vacuum', color: '#4CAF50' },
  { id: '4', title: 'AC Services', icon: 'air-conditioner', color: '#00BCD4' },
  { id: '5', title: 'Gas Refill', icon: 'gas-cylinder', color: '#F44336' },
  { id: '6', title: 'Movers', icon: 'truck', color: '#9C27B0' },
];

export default function HomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const [searchModalVisible, setSearchModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState<'properties' | 'services'>('properties');
  const [searchLocation, setSearchLocation] = useState('');
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [selectedPurpose, setSelectedPurpose] = useState<string | null>(null);
  const [maxPrice, setMaxPrice] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const { data: serverFeatured } = useGetFeaturedProperties();
  const { data: serverAll } = useGetProperties();
  const { data: trendingServices } = useGetTrendingServices();

  // Saved Searches API integration for inline bookmarking
  const { user } = useAuthStore();
  const { data: savedSearches } = useGetSavedSearches();
  const saveSearchMutation = useSaveSearch();
  const deleteSavedSearchMutation = useDeleteSavedSearch();

  const handleSaveListing = (item: any, e: any) => {
    e.stopPropagation();

    if (!user) {
      router.push('/(auth)/login');
      return;
    }

    const matchedSavedSearch = (savedSearches || []).find(
      (s) => Number(s.property_id) === Number(item.id),
    );

    if (matchedSavedSearch) {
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
          property_id: Number(item.id),
          location: item.location,
          property_type: item.rawType,
          max_price: item.rawPrice,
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

  const handleSaveService = (item: any, e: any) => {
    e.stopPropagation();

    if (!user) {
      router.push('/(auth)/login');
      return;
    }

    const matchedSavedSearch = (savedSearches || []).find(
      (s) => Number(s.service_id) === Number(item.id),
    );

    if (matchedSavedSearch) {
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
          service_id: Number(item.id),
          location: item.location || 'Abuja',
          property_type: item.category_name || 'Service',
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

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0,
    }).format(value);
  };

  const activeList =
    serverFeatured && serverFeatured.length > 0 ? serverFeatured : (serverAll || []).slice(0, 5);

  const featuredProperties = activeList.map((p: any) => ({
    id: p.id,
    title: p.title,
    price:
      formatCurrency(Number(p.price)) +
      (p.purpose === 'rent' ? ' / year' : p.purpose === 'shortlet' ? ' / day' : ''),
    rawPrice: Number(p.price),
    location: p.address || `${p.area}, ${p.city}` || 'Abuja',
    image: p.main_image || p.image_url || p.image || '',
    type: p.purpose === 'rent' ? 'For Rent' : p.purpose === 'shortlet' ? 'Shortlet' : 'For Sale',
    rawType: p.type || 'apartment',
    ownerName: p.owner_name,
    ownerImage: p.owner_image,
    bedrooms: p.bedrooms,
    bathrooms: p.bathrooms,
    toilets: p.toilets,
  }));

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar style="light" />

      {/* Blue Header & Search Container */}
      <View
        style={[
          styles.headerContainer,
          { backgroundColor: '#208AEF', paddingTop: insets.top > 0 ? insets.top : 12 },
        ]}
      >
        {/* Header Profile section */}
        <View style={styles.header}>
          <Image
            source={require('@/assets/images/ra-icon-removebg-preview.png')}
            style={styles.logoIcon}
            contentFit="contain"
          />
          <Pressable
            onPress={() => {
              if (!user) {
                router.push('/(auth)/login');
              } else {
                router.push('/(tabs)/profile');
              }
            }}
            style={{ marginRight: 4 }}
          >
            {user?.profile_image ? (
              <Avatar.Image
                size={38}
                source={{ uri: user.profile_image }}
                style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
              />
            ) : (
              <Avatar.Icon
                size={38}
                icon="account"
                color="#ffffff"
                style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
              />
            )}
          </Pressable>
        </View>

        {/* Searchbar wrapper */}
        <Pressable onPress={() => setSearchModalVisible(true)}>
          <View pointerEvents="none" style={styles.searchContainer}>
            <Searchbar
              placeholder="Search houses, service providers..."
              value=""
              onChangeText={() => {}}
              style={{ backgroundColor: '#ffffff' }}
              inputStyle={{ color: '#000000' }}
            />
          </View>
        </Pressable>
      </View>

      <ScrollView style={{ flex: 1 }}>
        {/* Services Grid Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Quick Services
            </Text>
            <Pressable onPress={() => router.push('/(tabs)/services')}>
              <Text style={{ color: theme.colors.primary, fontWeight: 'bold' }}>See All</Text>
            </Pressable>
          </View>
          <View style={styles.servicesGrid}>
            {QUICK_SERVICES.map((item) => (
              <Pressable
                key={item.id}
                style={[styles.serviceItem, { backgroundColor: theme.colors.elevation.level1 }]}
                onPress={() => router.push(`/(tabs)/services`)}
              >
                <View style={[styles.serviceIconBg, { backgroundColor: item.color + '18' }]}>
                  <IconButton
                    icon={item.icon}
                    size={26}
                    iconColor={item.color}
                    style={{ margin: 0 }}
                  />
                </View>
                <Text
                  variant="bodySmall"
                  numberOfLines={1}
                  style={{ textAlign: 'center', marginTop: 4 }}
                >
                  {item.title}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Featured Properties Carousel */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Featured Listings
            </Text>
            <Pressable onPress={() => router.push('/(tabs)/properties')}>
              <Text style={{ color: theme.colors.primary, fontWeight: 'bold' }}>See All</Text>
            </Pressable>
          </View>

          <FlatList
            data={featuredProperties}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={{ paddingRight: 16 }}
            renderItem={({ item }) => {
              const isSaved = (savedSearches || []).some(
                (s) => Number(s.property_id) === Number(item.id),
              );

              return (
                <Card
                  mode="contained"
                  style={[
                    styles.propertyCard,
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
                  onPress={() => router.push(`/property/${item.id}`)}
                >
                  <IconButton
                    icon={isSaved ? 'heart' : 'heart-outline'}
                    iconColor={isSaved ? '#E53E3E' : '#ffffff'}
                    size={24}
                    onPress={(e) => handleSaveListing(item, e)}
                    style={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      margin: 0,
                      backgroundColor: 'rgba(0, 0, 0, 0.4)',
                      zIndex: 10,
                    }}
                  />
                  {item.image ? (
                    <Image
                      source={{ uri: item.image }}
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
                      <IconButton
                        icon="home-city-outline"
                        size={36}
                        iconColor={theme.colors.outline}
                      />
                    </View>
                  )}
                  <View style={styles.badgeContainer}>
                    <View style={[styles.badge, { backgroundColor: theme.colors.primary }]}>
                      <Text style={styles.badgeText}>{item.type}</Text>
                    </View>
                  </View>
                  <Card.Content style={styles.cardContent}>
                    <Text
                      variant="titleMedium"
                      style={{ fontWeight: 'bold', flexShrink: 1 }}
                      numberOfLines={2}
                    >
                      {item.price}
                    </Text>
                    <Text variant="bodyMedium" numberOfLines={1}>
                      {item.title}
                    </Text>
                    <View style={styles.locationContainer}>
                      <IconButton icon="map-marker-outline" size={16} style={styles.locationIcon} />
                      <Text variant="bodySmall" style={{ color: theme.colors.outline }}>
                        {item.location}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                      <Ionicons
                        name="business"
                        size={12}
                        color={theme.colors.primary}
                        style={{ marginRight: 2 }}
                      />
                      <Text variant="bodySmall" style={{ fontSize: 10, marginRight: 6 }}>
                        {item.rawType.toUpperCase()}
                      </Text>
                      {item.bedrooms ? (
                        <>
                          <Ionicons
                            name="bed"
                            size={12}
                            color={theme.colors.primary}
                            style={{ marginRight: 2 }}
                          />
                          <Text variant="bodySmall" style={{ fontSize: 10, marginRight: 6 }}>
                            {item.bedrooms} Beds
                          </Text>
                        </>
                      ) : null}
                      {item.bathrooms ? (
                        <>
                          <Ionicons
                            name="water"
                            size={12}
                            color={theme.colors.primary}
                            style={{ marginRight: 2 }}
                          />
                          <Text variant="bodySmall" style={{ fontSize: 10 }}>
                            {item.bathrooms} Baths
                          </Text>
                        </>
                      ) : null}
                    </View>
                    {item.ownerName && (
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          marginTop: 8,
                          paddingTop: 8,
                        }}
                      >
                        {item.ownerImage ? (
                          <Avatar.Image size={20} source={{ uri: item.ownerImage }} />
                        ) : (
                          <Avatar.Icon size={20} icon="account" />
                        )}
                        <Text
                          variant="bodySmall"
                          style={{ marginLeft: 8, flex: 1 }}
                          numberOfLines={1}
                        >
                          {item.ownerName}
                        </Text>
                      </View>
                    )}
                  </Card.Content>
                </Card>
              );
            }}
          />
        </View>

        {/* Trending Services Section */}
        {trendingServices && trendingServices.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                Trending Services
              </Text>
              <Pressable onPress={() => router.push('/(tabs)/services')}>
                <Text style={{ color: theme.colors.primary, fontWeight: 'bold' }}>See All</Text>
              </Pressable>
            </View>

            <View style={{ flexDirection: 'column' }}>
              {trendingServices.slice(0, 5).map((item) => {
                const isServiceSaved = (savedSearches || []).some(
                  (s) => Number(s.service_id) === Number(item.id),
                );

                return (
                  <Card
                    key={item.id.toString()}
                    mode="contained"
                    style={[
                      styles.serviceCard,
                      {
                        backgroundColor: 'transparent',
                        borderWidth: 1.5,
                        borderColor: theme.colors.primary,
                        elevation: 0,
                        shadowOpacity: 0,
                        shadowOffset: { width: 0, height: 0 },
                        shadowRadius: 0,
                        width: '100%',
                        marginRight: 0,
                        marginBottom: 16,
                      },
                    ]}
                    onPress={() => router.push(`/service/${item.id}`)}
                  >
                    <IconButton
                      icon={isServiceSaved ? 'heart' : 'heart-outline'}
                      iconColor={isServiceSaved ? '#E53E3E' : '#ffffff'}
                      size={24}
                      onPress={(e) => handleSaveService(item, e)}
                      style={{
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        margin: 0,
                        backgroundColor: 'rgba(0, 0, 0, 0.4)',
                        zIndex: 10,
                      }}
                    />
                    {item.image_url ? (
                      <Image
                        source={{ uri: item.image_url }}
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
                        <Text style={styles.badgeText}>{item.category_name || 'Service'}</Text>
                      </View>
                    </View>
                    <Card.Content style={styles.cardContent}>
                      <Text
                        variant="titleMedium"
                        style={{ fontWeight: 'bold', flexShrink: 1 }}
                        numberOfLines={2}
                      >
                        {item.price_range}
                      </Text>
                      <Text variant="bodyMedium" numberOfLines={1}>
                        {item.title}
                      </Text>
                      <View style={styles.locationContainer}>
                        <IconButton
                          icon="map-marker-outline"
                          size={16}
                          style={styles.locationIcon}
                        />
                        <Text
                          variant="bodySmall"
                          style={{ color: theme.colors.outline }}
                          numberOfLines={1}
                        >
                          {item.location}
                        </Text>
                      </View>
                      {item.provider_name && (
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            marginTop: 8,
                            paddingTop: 8,
                          }}
                        >
                          {item.provider_image ? (
                            <Avatar.Image size={20} source={{ uri: item.provider_image }} />
                          ) : (
                            <Avatar.Icon size={20} icon="account" />
                          )}
                          <Text
                            variant="bodySmall"
                            style={{ marginLeft: 8, flex: 1 }}
                            numberOfLines={1}
                          >
                            {item.provider_name}
                          </Text>
                        </View>
                      )}
                    </Card.Content>
                  </Card>
                );
              })}
            </View>
          </View>
        )}

        {/* Bottom spacer accounting for safe area */}
        <View style={{ height: Math.max(40, insets.bottom) }} />
      </ScrollView>

      {/* Search Filter Modal Bottom Sheet */}
      <RNModal
        visible={searchModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSearchModalVisible(false)}
      >
        <View style={styles.bottomSheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setSearchModalVisible(false)} />
          <View
            style={[
              styles.bottomSheetCard,
              {
                backgroundColor: theme.colors.background,
                borderTopColor: theme.dark ? '#333333' : '#e0e0e0',
                paddingBottom: insets.bottom > 0 ? insets.bottom + 16 : 24,
              },
            ]}
          >
            <View style={styles.bottomSheetHeader}>
              <Text variant="titleLarge" style={styles.bottomSheetTitle}>
                Global Search Filters
              </Text>
              <IconButton
                icon="chevron-down"
                size={24}
                onPress={() => setSearchModalVisible(false)}
                style={{ margin: 0 }}
              />
            </View>

            <ScrollView
              contentContainerStyle={{ paddingVertical: 8 }}
              keyboardShouldPersistTaps="handled"
            >
              {/* Search query input */}
              <TextInput
                label="Search Keywords"
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="e.g. Duplex, Plumber, Wuse..."
                mode="outlined"
                style={styles.modalInput}
              />

              {/* Custom Selector for Properties vs Services */}
              <Text variant="titleSmall" style={{ fontWeight: 'bold', marginVertical: 8 }}>
                Category Type
              </Text>
              <View style={[styles.customSegmentedContainer, { justifyContent: 'flex-start', marginBottom: 12 }]}>
                <Pressable
                  onPress={() => setSearchType('properties')}
                  hitSlop={{ top: 10, bottom: 10, left: 5, right: 5 }}
                  style={[
                    styles.categoryButton,
                    {
                      borderColor: searchType === 'properties' ? theme.colors.primary : theme.colors.outlineVariant,
                      backgroundColor: searchType === 'properties' ? theme.colors.primary : 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: searchType === 'properties' ? '#ffffff' : theme.colors.onSurfaceVariant,
                      fontWeight: 'bold',
                      fontSize: 13,
                    }}
                  >
                    Properties
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setSearchType('services')}
                  hitSlop={{ top: 10, bottom: 10, left: 5, right: 5 }}
                  style={[
                    styles.categoryButton,
                    {
                      borderColor: searchType === 'services' ? theme.colors.primary : theme.colors.outlineVariant,
                      backgroundColor: searchType === 'services' ? theme.colors.primary : 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: searchType === 'services' ? '#ffffff' : theme.colors.onSurfaceVariant,
                      fontWeight: 'bold',
                      fontSize: 13,
                    }}
                  >
                    Services
                  </Text>
                </Pressable>
              </View>

              {/* Location Input */}
              <TextInput
                label="Location / Area"
                value={searchLocation}
                onChangeText={setSearchLocation}
                placeholder="e.g. Maitama, Gwarinpa, Wuse 2..."
                mode="outlined"
                style={styles.modalInput}
              />

              {/* Conditional search sub-filters */}
              {searchType === 'properties' ? (
                <>
                  <Text
                    variant="titleSmall"
                    style={{ fontWeight: 'bold', marginTop: 12, marginBottom: 8 }}
                  >
                    Property Purpose
                  </Text>
                  <View style={[styles.customSegmentedContainer, { justifyContent: 'flex-start', marginBottom: 12 }]}>
                    {['Rent', 'Sale', 'Shortlet'].map((p) => {
                      const isActive = selectedPurpose === p;
                      return (
                        <Pressable
                          key={p}
                          onPress={() => setSelectedPurpose(isActive ? null : p)}
                          hitSlop={{ top: 10, bottom: 10, left: 5, right: 5 }}
                          style={[
                            styles.categoryButton,
                            {
                              borderColor: isActive ? theme.colors.primary : theme.colors.outlineVariant,
                              backgroundColor: isActive ? theme.colors.primary : 'transparent',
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
                            {p === 'Rent' ? 'For Rent' : p === 'Sale' ? 'For Sale' : 'Shortlet'}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <Text
                    variant="titleSmall"
                    style={{ fontWeight: 'bold', marginTop: 12, marginBottom: 8 }}
                  >
                    Property Type
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={{ marginBottom: 12 }}
                  >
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
                    ].map((type) => {
                      const isActive = selectedType === type;
                      return (
                        <Pressable
                          key={type}
                          onPress={() => setSelectedType(isActive ? null : type)}
                          style={[
                            styles.categoryButton,
                            {
                              borderColor: isActive ? theme.colors.primary : theme.colors.outlineVariant,
                              backgroundColor: isActive ? theme.colors.primary : 'transparent',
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
                            {type}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>

                  <TextInput
                    label="Maximum Budget (₦)"
                    value={maxPrice}
                    onChangeText={setMaxPrice}
                    keyboardType="numeric"
                    mode="outlined"
                    placeholder="Enter maximum price limit"
                    style={styles.modalInput}
                  />
                </>
              ) : (
                <>
                  <Text
                    variant="titleSmall"
                    style={{ fontWeight: 'bold', marginTop: 12, marginBottom: 8 }}
                  >
                    Service Category
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={{ marginBottom: 12 }}
                  >
                    {['All', 'Plumbing', 'Electrical', 'Cleaning', 'AC Technicians', 'Movers'].map(
                      (category) => {
                        const isActive = selectedCategory === category;
                        return (
                          <Pressable
                            key={category}
                            onPress={() => setSelectedCategory(category)}
                            style={[
                              styles.categoryButton,
                              {
                                borderColor: isActive ? theme.colors.primary : theme.colors.outlineVariant,
                                backgroundColor: isActive ? theme.colors.primary : 'transparent',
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
                              {category}
                            </Text>
                          </Pressable>
                        );
                      },
                    )}
                  </ScrollView>
                </>
              )}
            </ScrollView>

            <View style={styles.bottomSheetActions}>
              <Button
                mode="outlined"
                onPress={() => {
                  setSearchQuery('');
                  setSearchLocation('');
                  setSelectedType(null);
                  setSelectedPurpose(null);
                  setMaxPrice('');
                  setSelectedCategory('All');
                }}
                style={{ marginRight: 8 }}
              >
                Reset
              </Button>
              <Button
                mode="contained"
                onPress={() => {
                  setSearchModalVisible(false);
                  setTimeout(() => {
                    if (searchType === 'properties') {
                      router.push({
                        pathname: '/(tabs)/properties',
                        params: {
                          query: searchQuery || searchLocation,
                          type: selectedType || '',
                          purpose: selectedPurpose || '',
                          maxPrice: maxPrice,
                        },
                      });
                    } else {
                      router.push({
                        pathname: '/(tabs)/services',
                        params: {
                          query: searchQuery || searchLocation,
                          category: selectedCategory === 'All' ? '' : selectedCategory,
                        },
                      });
                    }
                  }, 300);
                }}
              >
                Apply Filters & Search
              </Button>
            </View>
          </View>
        </View>
      </RNModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    paddingBottom: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  logoIcon: {
    width: 72,
    height: 66,
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  section: {
    marginTop: 16,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontWeight: 'bold',
  },
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  serviceItem: {
    width: '30%',
    alignItems: 'center',
    paddingVertical: 12,
    marginBottom: 12,
    borderRadius: 12,
  },
  serviceIconBg: {
    width: 52,
    height: 52,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  propertyCard: {
    width: 280,
    marginRight: 16,
    borderRadius: 16,
    overflow: 'hidden',
  },
  propertyCardContent: {
    padding: 12,
  },
  priceText: {
    fontWeight: 'bold',
    flexShrink: 1,
  },
  serviceCard: {
    width: 280,
    marginRight: 16,
    borderRadius: 16,
    overflow: 'hidden',
  },
  serviceCardContent: {
    padding: 12,
  },
  cardCover: {
    height: 150,
  },
  badgeContainer: {
    position: 'absolute',
    top: 12,
    left: 12,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  cardContent: {
    padding: 12,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: -8,
    marginTop: 4,
  },
  locationIcon: {
    margin: 0,
    padding: 0,
  },
  bottomSheetBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  bottomSheetCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    borderTopWidth: 1,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 5,
  },
  bottomSheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  bottomSheetTitle: {
    fontWeight: 'bold',
  },
  bottomSheetActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
    paddingTop: 12,
  },
  customSegmentedContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: 'transparent',
    marginBottom: 12,
  },
  customSegmentedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  customSegmentedLabel: {
    fontSize: 14,
  },
  modalInput: {
    marginBottom: 12,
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
});
