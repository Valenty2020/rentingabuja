import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Alert,
  ScrollView,
  Pressable,
  Modal as RNModal,
} from 'react-native';
import LogoPreloader from '@/components/LogoPreloader';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Text,
  Card,
  Button,
  SegmentedButtons,
  useTheme,
  IconButton,
  TextInput,
  Chip,
} from 'react-native-paper';
import Toast from 'react-native-toast-message';
import * as DocumentPicker from 'expo-document-picker';
import {
  useGetProperties,
  useUpdateProperty,
  useDeleteProperty,
  useBoostProperty,
  useAddPropertyImage,
} from '@/api/properties';
import { useGetServices, useUpdateService, useDeleteService } from '@/api/services';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuthStore } from '@/store/authStore';

// Fallback Mock data for dashboard population
export default function MyListingsDashboard() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { referrer } = useLocalSearchParams();
  const [mode, setMode] = useState<'properties' | 'services'>('properties');
  const [filter, setFilter] = useState<'active' | 'pending' | 'rejected'>('active');

  const { user } = useAuthStore();

  // Modal control states
  const [editProperty, setEditProperty] = useState<any | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editType, setEditType] = useState<
    | 'duplex'
    | 'bungalow'
    | 'apartment'
    | 'land'
    | 'commercial'
    | 'warehouse'
    | 'shop'
    | 'office space'
    | 'terrace'
    | 'flat'
  >('duplex');
  const [editPurpose, setEditPurpose] = useState<'sale' | 'rent' | 'shortlet'>('rent');
  const [editState, setEditState] = useState('FCT');
  const [editCity, setEditCity] = useState('Abuja');
  const [editArea, setEditArea] = useState('Maitama');
  const [editAddress, setEditAddress] = useState('');
  const [editBedrooms, setEditBedrooms] = useState('0');
  const [editBathrooms, setEditBathrooms] = useState('0');
  const [editToilets, setEditToilets] = useState('0');
  const [editCategoryId, setEditCategoryId] = useState('1');
  const [editLocation, setEditLocation] = useState('Maitama, Abuja');
  const [editImages, setEditImages] = useState<{ uri: string; name: string; type: string }[]>([]);

  const [boostPropertyId, setBoostPropertyId] = useState<number | null>(null);
  const [isEditMinimized, setIsEditMinimized] = useState(false);
  const [isBoostMinimized, setIsBoostMinimized] = useState(false);

  // TanStack queries & mutations
  const {
    data: serverProperties,
    isLoading: isLoadingProperties,
    refetch: refetchProperties,
  } = useGetProperties({ user_id: user?.id });
  const {
    data: serverServices,
    isLoading: isLoadingServices,
    refetch: refetchServices,
  } = useGetServices({ user_id: user?.id });

  const updateMutation = useUpdateProperty();
  const deleteMutation = useDeleteProperty();
  const boostMutation = useBoostProperty();
  const addPropertyImageMutation = useAddPropertyImage();

  const updateServiceMutation = useUpdateService();
  const deleteServiceMutation = useDeleteService();

  const isLoading = isLoadingProperties || isLoadingServices;

  const handlePickEditImages = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'image/*',
        multiple: true,
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const picked = result.assets.map((asset) => {
          let filename = asset.name || 'edit_image.jpg';
          const parts = filename.split('.');
          const ext = parts.length > 1 ? parts.pop()?.toLowerCase() : '';
          const validExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
          if (!ext || !validExtensions.includes(ext)) {
            const mimeExt = asset.mimeType?.split('/')[1] || 'jpg';
            filename = `${filename}.${mimeExt === 'jpeg' ? 'jpg' : mimeExt}`;
          }
          return {
            uri: asset.uri,
            name: filename,
            type: asset.mimeType || 'image/jpeg',
          };
        });
        setEditImages([...editImages, ...picked]);
      }
    } catch {
      Toast.show({
        type: 'error',
        text1: 'Picker Error',
        text2: 'Failed to browse files from device.',
      });
    }
  };

  const handleEditOpen = (item: any) => {
    setBoostPropertyId(null);
    setIsBoostMinimized(false);
    setEditProperty(item);
    setEditTitle(item.title);
    setEditDescription(item.description || 'Premium listing details.');
    setEditImages([]);
    setIsEditMinimized(false);
    if (mode === 'properties') {
      setEditPrice(String(item.price));
      setEditType(item.type || 'duplex');
      setEditPurpose(item.purpose || 'rent');
      setEditState(item.state || 'FCT');
      setEditCity(item.city || 'Abuja');
      setEditArea(item.area || 'Maitama');
      setEditAddress(item.address || '');
      setEditBedrooms(String(item.bedrooms || '0'));
      setEditBathrooms(String(item.bathrooms || '0'));
      setEditToilets(String(item.toilets || '0'));
    } else {
      setEditPrice(item.price_range || '');
      setEditCategoryId(item.category_id ? String(item.category_id) : '1');
      setEditLocation(item.location || 'Maitama, Abuja');
    }
  };

  const handleEditSave = async () => {
    if (!editProperty) return;
    if (!editTitle || !editPrice) {
      Toast.show({
        type: 'error',
        text1: 'Required Fields',
        text2: 'Please fill in the title and price.',
      });
      return;
    }

    try {
      if (mode === 'properties') {
        await updateMutation.mutateAsync({
          id: editProperty.id,
          data: {
            title: editTitle,
            price: Number(editPrice),
            description: editDescription,
            type: editType,
            purpose: editPurpose,
            state: editState,
            city: editCity,
            area: editArea,
            address: editAddress,
            bedrooms: Number(editBedrooms || 0),
            bathrooms: Number(editBathrooms || 0),
            toilets: Number(editToilets || 0),
          },
        });

        // Upload images one by one if selected
        if (editImages.length > 0) {
          for (const img of editImages) {
            const imageFile = {
              uri: img.uri,
              name: img.name,
              type: img.type,
            };
            await addPropertyImageMutation.mutateAsync({
              propertyId: editProperty.id,
              imageFile,
            });
          }
        }
        refetchProperties();
      } else {
        const imageFiles =
          editImages.length > 0
            ? editImages.map((img) => ({
                uri: img.uri,
                name: img.name,
                type: img.type,
              }))
            : undefined;

        await updateServiceMutation.mutateAsync({
          id: editProperty.id,
          data: {
            title: editTitle,
            price_range: editPrice,
            description: editDescription,
            category_id: Number(editCategoryId),
            location: editLocation,
          },
          imageFiles,
        });
        refetchServices();
      }

      Toast.show({
        type: 'success',
        text1: 'Listing Updated',
        text2: 'Your listing fields and images have been successfully synchronized.',
      });
      setEditProperty(null);
    } catch {
      Toast.show({
        type: 'error',
        text1: 'Update Failed',
        text2: 'Could not sync listing updates.',
      });
    }
  };

  const handleDeletePress = (id: number) => {
    Alert.alert(
      'Delete Listing',
      `Are you absolutely sure you want to delete this ${mode === 'properties' ? 'property' : 'service'}? This action is permanent and cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              if (mode === 'properties') {
                await deleteMutation.mutateAsync(id);
                refetchProperties();
              } else {
                await deleteServiceMutation.mutateAsync(id);
                refetchServices();
              }
              Toast.show({
                type: 'success',
                text1: 'Listing Deleted',
                text2: 'Listing removed successfully.',
              });
            } catch {
              Toast.show({
                type: 'error',
                text1: 'Delete Failed',
                text2: 'Failed to delete listing.',
              });
            }
          },
        },
      ],
    );
  };

  const handleBoostSelect = async (tier: 'featured' | 'top_search' | 'homepage') => {
    if (!boostPropertyId) return;

    try {
      await boostMutation.mutateAsync({
        propertyId: boostPropertyId,
        type: tier,
      });

      Toast.show({
        type: 'success',
        text1: 'Boost Activated!',
        text2: `Successfully promoted listing to ${tier.replace('_', ' ').toUpperCase()} tier!`,
      });
      setBoostPropertyId(null);
      refetchProperties();
    } catch {
      Toast.show({
        type: 'error',
        text1: 'Boost Failed',
        text2: 'Could not activate listing promotion.',
      });
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0,
    }).format(value);
  };

  // Map server listings directly, removing mock dashboard data fallbacks completely
  const rawListings =
    mode === 'properties'
      ? (serverProperties || []).map((p) => ({
          ...p,
          is_verified: p.is_verified ?? true,
        }))
      : (serverServices || []).map((s) => ({
          ...s,
          is_verified: s.is_verified ?? true,
          price: Number(s.price_range?.replace(/\D/g, '')) || 0,
        }));

  // Filter listings based on tab states
  const filteredListings = rawListings.filter((item) => {
    if (filter === 'active') return item.is_verified;
    if (filter === 'pending') return !item.is_verified;
    return false; // Mock rejected listings as empty feed for this layout
  });

  // Calculate high-fidelity metrics from database
  const activeCount = rawListings.filter((i) => i.is_verified).length;
  const pendingCount = rawListings.filter((i) => !i.is_verified).length;
  const featuredCount =
    mode === 'properties' ? rawListings.filter((i: any) => i.is_featured).length : 0;

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.colors.background }]}>
        <LogoPreloader size={60} />
        <Text style={{ marginTop: 12 }}>Loading listings dashboard...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header bar with Back button and Title */}
      <View
        style={[
          styles.headerBar,
          {
            paddingTop: insets.top + 8,
            backgroundColor: 'transparent',
          },
        ]}
      >
        <IconButton
          icon="chevron-left"
          size={24}
          iconColor={theme.colors.primary}
          onPress={() => {
            if (referrer === 'profile') {
              router.replace('/(tabs)/profile');
            } else if (referrer === 'properties') {
              router.replace('/(tabs)/properties');
            } else if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/(tabs)/profile');
            }
          }}
          style={{ margin: 0 }}
        />
        <Text variant="titleLarge" style={{ fontWeight: 'bold', marginLeft: 8 }}>
          My Listings Dashboard
        </Text>
      </View>

      {/* Segmented Mode Control (Properties vs Services) */}
      <View style={styles.modeWrapper}>
        <View style={[styles.customSegmentedContainer, { backgroundColor: theme.colors.elevation.level1, borderRadius: 24, padding: 4 }]}>
          <Pressable
            onPress={() => {
              setMode('properties');
              setFilter('active');
            }}
            style={[
              styles.customSegmentedButton,
              {
                borderRadius: 20,
                backgroundColor: mode === 'properties' ? theme.colors.primary : 'transparent',
              },
            ]}
          >
            <IconButton
              icon="home-city"
              size={18}
              iconColor={mode === 'properties' ? '#ffffff' : theme.colors.outline}
              style={{ margin: 0, marginRight: 6 }}
            />
            <Text
              style={[
                styles.customSegmentedLabel,
                mode === 'properties'
                  ? { color: '#ffffff', fontWeight: 'bold' }
                  : { color: theme.colors.outline },
              ]}
            >
              Properties
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setMode('services');
              setFilter('active');
            }}
            style={[
              styles.customSegmentedButton,
              {
                borderRadius: 20,
                backgroundColor: mode === 'services' ? theme.colors.primary : 'transparent',
              },
            ]}
          >
            <IconButton
              icon="tools"
              size={18}
              iconColor={mode === 'services' ? '#ffffff' : theme.colors.outline}
              style={{ margin: 0, marginRight: 6 }}
            />
            <Text
              style={[
                styles.customSegmentedLabel,
                mode === 'services'
                  ? { color: '#ffffff', fontWeight: 'bold' }
                  : { color: theme.colors.outline },
              ]}
            >
              Services
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Analytics Card Row */}
      <View style={styles.analyticsRow}>
        <Card style={[styles.analyticsCard, { backgroundColor: 'transparent' }]} mode="contained">
          <Card.Content style={styles.analyticsContent}>
            <Text variant="bodyMedium" style={{ color: theme.colors.primary }}>
              Active
            </Text>
            <Text variant="headlineMedium" style={styles.metricsValue}>
              {activeCount}
            </Text>
          </Card.Content>
        </Card>

        <Card style={[styles.analyticsCard, { backgroundColor: 'transparent' }]} mode="contained">
          <Card.Content style={styles.analyticsContent}>
            <Text variant="bodyMedium" style={{ color: '#FF9500' }}>
              Pending
            </Text>
            <Text variant="headlineMedium" style={styles.metricsValue}>
              {pendingCount}
            </Text>
          </Card.Content>
        </Card>

        <Card style={[styles.analyticsCard, { backgroundColor: 'transparent' }]} mode="contained">
          <Card.Content style={styles.analyticsContent}>
            <Text variant="bodyMedium" style={{ color: '#00D084' }}>
              Featured
            </Text>
            <Text variant="headlineMedium" style={styles.metricsValue}>
              {featuredCount}
            </Text>
          </Card.Content>
        </Card>
      </View>

      {/* Segmented Filter Control */}
      <View style={styles.filterWrapper}>
        <View style={[styles.customSegmentedContainer, { backgroundColor: theme.colors.elevation.level1, borderRadius: 24, padding: 4 }]}>
          <Pressable
            onPress={() => setFilter('active')}
            hitSlop={{ top: 10, bottom: 10, left: 5, right: 5 }}
            style={[
              styles.customSegmentedButton,
              {
                borderRadius: 20,
                backgroundColor: filter === 'active' ? theme.colors.primary : 'transparent',
              },
            ]}
          >
            <Text
              style={[
                styles.customSegmentedLabel,
                filter === 'active'
                  ? { color: '#ffffff', fontWeight: 'bold' }
                  : { color: theme.colors.outline },
              ]}
            >
              Active
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setFilter('pending')}
            hitSlop={{ top: 10, bottom: 10, left: 5, right: 5 }}
            style={[
              styles.customSegmentedButton,
              {
                borderRadius: 20,
                backgroundColor: filter === 'pending' ? theme.colors.primary : 'transparent',
              },
            ]}
          >
            <Text
              style={[
                styles.customSegmentedLabel,
                filter === 'pending'
                  ? { color: '#ffffff', fontWeight: 'bold' }
                  : { color: theme.colors.outline },
                ]}
              >
              Pending
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setFilter('rejected')}
            hitSlop={{ top: 10, bottom: 10, left: 5, right: 5 }}
            style={[
              styles.customSegmentedButton,
              {
                borderRadius: 20,
                backgroundColor: filter === 'rejected' ? theme.colors.primary : 'transparent',
              },
            ]}
          >
            <Text
              style={[
                styles.customSegmentedLabel,
                filter === 'rejected'
                  ? { color: '#ffffff', fontWeight: 'bold' }
                  : { color: theme.colors.outline },
              ]}
            >
              Rejected
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Listings Feed */}
      <FlatList
        data={filteredListings}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 80 }]}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <IconButton
              icon={mode === 'properties' ? 'home-alert' : 'tools'}
              size={48}
              iconColor={theme.colors.primary}
            />
            <Text variant="titleMedium" style={{ color: theme.colors.outline }}>
              No {mode === 'properties' ? 'properties' : 'services'} listed under this tab
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Card style={[styles.itemCard, { backgroundColor: 'transparent' }]} mode="contained">
            <Card.Content>
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text variant="titleMedium" style={{ fontWeight: 'bold' }}>
                    {item.title}
                  </Text>
                  <Text variant="bodyMedium" style={{ color: theme.colors.outline, marginTop: 2 }}>
                    📍 {(item as any).location || (item as any).area || (item as any).city} •{' '}
                    {mode === 'properties'
                      ? formatCurrency((item as any).price)
                      : (item as any).price_range}
                  </Text>
                </View>
                <IconButton
                  icon="calendar"
                  size={20}
                  iconColor={theme.colors.primary}
                  style={styles.pollIcon}
                />
                <Text
                  variant="labelLarge"
                  style={{ fontWeight: 'bold', color: theme.colors.primary }}
                >
                  {new Date(item.created_at).toLocaleDateString()}
                </Text>
              </View>

              {/* Action Buttons Row */}
              <View style={styles.actionsRow}>
                <Button
                  mode="outlined"
                  icon="pencil-outline"
                  onPress={() => handleEditOpen(item)}
                  style={[
                    styles.actionBtn,
                    { flex: mode === 'properties' && item.is_verified ? 0.31 : 0.48 },
                  ]}
                >
                  Edit
                </Button>
                <Button
                  mode="outlined"
                  icon="trash-can-outline"
                  onPress={() => handleDeletePress(item.id)}
                  style={[
                    styles.actionBtn,
                    { flex: mode === 'properties' && item.is_verified ? 0.31 : 0.48 },
                  ]}
                  textColor="#FF3B30"
                >
                  Delete
                </Button>
                {mode === 'properties' && item.is_verified && (
                  <Button
                    mode="contained"
                    icon="rocket-launch-outline"
                    onPress={() => {
                      setEditProperty(null);
                      setIsEditMinimized(false);
                      setBoostPropertyId(item.id);
                      setIsBoostMinimized(false);
                    }}
                    style={[styles.actionBtn, { backgroundColor: theme.colors.secondary }]}
                  >
                    Boost
                  </Button>
                )}
              </View>
            </Card.Content>
          </Card>
        )}
      />

      {/* Create Listing Floating button */}
      <View style={[styles.fabContainer, { bottom: insets.bottom + 16 }]}>
        <Button
          mode="contained"
          icon="plus"
          onPress={() => {
            if (mode === 'properties') {
              router.push('/property/create');
            } else {
              router.push('/service/create?referrer=profile');
            }
          }}
          style={styles.createBtn}
        >
          {mode === 'properties' ? 'Create Property Listing' : 'Create Service Listing'}
        </Button>
      </View>

      {/* Edit Property Details Bottom Sheet Modal */}
      <RNModal
        visible={!!editProperty && !isEditMinimized}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setEditProperty(null)}
      >
        <View style={styles.bottomSheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setIsEditMinimized(true)} />
          <View
            style={[
              styles.bottomSheetCard,
              {
                backgroundColor: theme.colors.background,
                borderTopColor: theme.dark ? '#333333' : '#e0e0e0',
              },
            ]}
          >
            <View style={styles.bottomSheetHeader}>
              <Text variant="titleLarge" style={styles.bottomSheetTitle}>
                {mode === 'properties' ? 'Edit Property Listing' : 'Edit Service Listing'}
              </Text>
              <IconButton
                icon="chevron-down"
                size={24}
                onPress={() => setIsEditMinimized(true)}
                style={{ margin: 0 }}
              />
            </View>
            <ScrollView contentContainerStyle={{ paddingVertical: 8 }}>
              <TextInput
                label="Listing Title"
                value={editTitle}
                onChangeText={setEditTitle}
                style={styles.input}
                mode="outlined"
              />
              <TextInput
                label={mode === 'properties' ? 'Price (₦)' : 'Price Range'}
                value={editPrice}
                onChangeText={setEditPrice}
                keyboardType={mode === 'properties' ? 'numeric' : 'default'}
                style={styles.input}
                mode="outlined"
              />
              <TextInput
                label="Description details"
                value={editDescription}
                onChangeText={setEditDescription}
                style={styles.input}
                mode="outlined"
                multiline
                numberOfLines={3}
              />

              <Text
                variant="titleSmall"
                style={{ marginTop: 12, marginBottom: 8, fontWeight: 'bold' }}
              >
                Add New Images ({editImages.length} selected)
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 }}>
                {editImages.map((img, index) => (
                  <Chip
                    key={index}
                    icon="image"
                    onClose={() => setEditImages(editImages.filter((_, i) => i !== index))}
                    style={{ marginRight: 6, marginBottom: 6 }}
                  >
                    {img.name.length > 15 ? img.name.substring(0, 12) + '...' : img.name}
                  </Chip>
                ))}
              </View>
              <Button
                mode="outlined"
                icon="image-plus"
                onPress={handlePickEditImages}
                style={{ marginBottom: 12 }}
              >
                Choose Images
              </Button>

              {mode === 'properties' ? (
                <>
                  <Text
                    variant="titleSmall"
                    style={{ marginTop: 12, marginBottom: 8, fontWeight: 'bold' }}
                  >
                    Property Type
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 }}>
                    {[
                      'duplex',
                      'bungalow',
                      'apartment',
                      'land',
                      'commercial',
                      'warehouse',
                      'shop',
                      'office space',
                      'terrace',
                      'flat',
                    ].map((t) => (
                      <Chip
                        key={t}
                        selected={editType === t}
                        onPress={() => setEditType(t as any)}
                        style={{ marginRight: 6, marginBottom: 6 }}
                        showSelectedOverlay
                      >
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                      </Chip>
                    ))}
                  </View>

                  <Text variant="titleSmall" style={{ marginBottom: 8, fontWeight: 'bold' }}>
                    Listing Purpose
                  </Text>
                  <SegmentedButtons
                    value={editPurpose}
                    onValueChange={(val: any) => setEditPurpose(val)}
                    buttons={[
                      { value: 'rent', label: 'Rent' },
                      { value: 'sale', label: 'Sale' },
                      { value: 'shortlet', label: 'Shortlet' },
                    ]}
                    style={{ marginBottom: 12 }}
                  />

                  <TextInput
                    label="State"
                    value={editState}
                    onChangeText={setEditState}
                    style={styles.input}
                    mode="outlined"
                  />
                  <TextInput
                    label="City"
                    value={editCity}
                    onChangeText={setEditCity}
                    style={styles.input}
                    mode="outlined"
                  />

                  <Text
                    variant="titleSmall"
                    style={{ marginTop: 12, marginBottom: 8, fontWeight: 'bold' }}
                  >
                    District Area
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 }}>
                    {['Maitama', 'Wuse 2', 'Gwarinpa', 'Garki', 'Asokoro', 'Jabi'].map((area) => (
                      <Chip
                        key={area}
                        selected={editArea === area}
                        onPress={() => setEditArea(area)}
                        style={{ marginRight: 6, marginBottom: 6 }}
                        showSelectedOverlay
                      >
                        {area}
                      </Chip>
                    ))}
                  </View>

                  <TextInput
                    label="Full Street Address"
                    value={editAddress}
                    onChangeText={setEditAddress}
                    style={styles.input}
                    mode="outlined"
                  />

                  <Text
                    variant="titleSmall"
                    style={{ marginTop: 12, marginBottom: 8, fontWeight: 'bold' }}
                  >
                    Rooms Specifications
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                    <View style={{ flex: 1 }}>
                      <TextInput
                        label="Bedrooms"
                        value={editBedrooms}
                        onChangeText={setEditBedrooms}
                        keyboardType="numeric"
                        mode="outlined"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <TextInput
                        label="Bathrooms"
                        value={editBathrooms}
                        onChangeText={setEditBathrooms}
                        keyboardType="numeric"
                        mode="outlined"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <TextInput
                        label="Toilets"
                        value={editToilets}
                        onChangeText={setEditToilets}
                        keyboardType="numeric"
                        mode="outlined"
                      />
                    </View>
                  </View>
                </>
              ) : (
                <>
                  <Text
                    variant="titleSmall"
                    style={{ marginTop: 12, marginBottom: 8, fontWeight: 'bold' }}
                  >
                    Service Category
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 }}>
                    {[
                      { id: '1', name: 'Plumbing' },
                      { id: '2', name: 'Electrical' },
                      { id: '3', name: 'Cleaning' },
                      { id: '4', name: 'Interior design' },
                      { id: '5', name: 'AC Technicians' },
                      { id: '6', name: 'Movers' },
                    ].map((cat) => (
                      <Chip
                        key={cat.id}
                        selected={editCategoryId === cat.id}
                        onPress={() => setEditCategoryId(cat.id)}
                        style={{ marginRight: 6, marginBottom: 6 }}
                        showSelectedOverlay
                      >
                        {cat.name}
                      </Chip>
                    ))}
                  </View>

                  <TextInput
                    label="Service Location (e.g. Maitama, Abuja)"
                    value={editLocation}
                    onChangeText={setEditLocation}
                    style={styles.input}
                    mode="outlined"
                  />
                </>
              )}
            </ScrollView>
            <View style={styles.bottomSheetActions}>
              <Button onPress={() => setEditProperty(null)}>Cancel</Button>
              <Button mode="contained" onPress={handleEditSave} style={{ marginLeft: 8 }}>
                Save
              </Button>
            </View>
          </View>
        </View>
      </RNModal>

      {/* Boost Showcase Bottom Sheet Modal */}
      <RNModal
        visible={!!boostPropertyId && !isBoostMinimized}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setBoostPropertyId(null)}
      >
        <View style={styles.bottomSheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setIsBoostMinimized(true)} />
          <View
            style={[
              styles.bottomSheetCard,
              {
                backgroundColor: theme.colors.background,
                borderTopColor: theme.dark ? '#333333' : '#e0e0e0',
              },
            ]}
          >
            <View style={styles.bottomSheetHeader}>
              <Text variant="titleLarge" style={styles.bottomSheetTitle}>
                🚀 Boost Listing Visibility
              </Text>
              <IconButton
                icon="chevron-down"
                size={24}
                onPress={() => setIsBoostMinimized(true)}
                style={{ margin: 0 }}
              />
            </View>
            <ScrollView contentContainerStyle={{ paddingVertical: 8 }}>
              <Text variant="bodyMedium" style={{ marginBottom: 16 }}>
                Promoting this listing increases views by up to 5x. Select a tier to deduct balance
                and apply:
              </Text>

              <Card
                style={styles.boostTierCard}
                onPress={() => handleBoostSelect('top_search')}
                mode="contained"
              >
                <Card.Title
                  title="🔍 Top Search Placement (₦5,000)"
                  subtitle="Listed at the very top of property search queries."
                  right={(props) => <IconButton {...props} icon="chevron-right" />}
                />
              </Card>

              <Card
                style={styles.boostTierCard}
                onPress={() => handleBoostSelect('featured')}
                mode="contained"
              >
                <Card.Title
                  title="⭐ Featured Listing Spotlight (₦10,000)"
                  subtitle="Decorated with featured badge inside Abuja search maps."
                  right={(props) => <IconButton {...props} icon="chevron-right" />}
                />
              </Card>

              <Card
                style={styles.boostTierCard}
                onPress={() => handleBoostSelect('homepage')}
                mode="contained"
              >
                <Card.Title
                  title="🏠 Homepage Carousel Spotlight (₦15,000)"
                  subtitle="Pinned directly to the superapp home dashboard sliders."
                  right={(props) => <IconButton {...props} icon="chevron-right" />}
                />
              </Card>
            </ScrollView>
            <View style={styles.bottomSheetActions}>
              <Button onPress={() => setBoostPropertyId(null)}>Close</Button>
            </View>
          </View>
        </View>
      </RNModal>

      {/* Minimized Edit Bar */}
      {editProperty && isEditMinimized && (
        <Pressable
          onPress={() => setIsEditMinimized(false)}
          style={[
            styles.minimizedBar,
            {
              bottom: insets.bottom + 80,
              backgroundColor: theme.colors.elevation.level3,
              borderColor: theme.dark ? '#333333' : '#e0e0e0',
            },
          ]}
        >
          <IconButton
            icon="pencil-outline"
            size={20}
            iconColor={theme.colors.primary}
            style={{ margin: 0 }}
          />
          <Text
            variant="bodyMedium"
            style={{ flex: 1, fontWeight: 'bold', marginLeft: 4 }}
            numberOfLines={1}
          >
            Draft: {editTitle}
          </Text>
          <IconButton
            icon="chevron-up"
            size={20}
            iconColor={theme.colors.primary}
            onPress={() => setIsEditMinimized(false)}
            style={{ margin: 0 }}
          />
          <IconButton
            icon="close"
            size={20}
            iconColor="#FF3B30"
            onPress={() => setEditProperty(null)}
            style={{ margin: 0 }}
          />
        </Pressable>
      )}

      {/* Minimized Boost Bar */}
      {boostPropertyId && isBoostMinimized && (
        <Pressable
          onPress={() => setIsBoostMinimized(false)}
          style={[
            styles.minimizedBar,
            {
              bottom: insets.bottom + 80,
              backgroundColor: theme.colors.elevation.level3,
              borderColor: theme.dark ? '#333333' : '#e0e0e0',
            },
          ]}
        >
          <IconButton
            icon="rocket-launch-outline"
            size={20}
            iconColor={theme.colors.secondary}
            style={{ margin: 0 }}
          />
          <Text
            variant="bodyMedium"
            style={{ flex: 1, fontWeight: 'bold', marginLeft: 4 }}
            numberOfLines={1}
          >
            Boost Showcase Pending
          </Text>
          <IconButton
            icon="chevron-up"
            size={20}
            iconColor={theme.colors.secondary}
            onPress={() => setIsBoostMinimized(false)}
            style={{ margin: 0 }}
          />
          <IconButton
            icon="close"
            size={20}
            iconColor="#FF3B30"
            onPress={() => setBoostPropertyId(null)}
            style={{ margin: 0 }}
          />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  modeWrapper: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  analyticsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
  },
  analyticsCard: {
    flex: 0.31,
    borderRadius: 12,
  },
  analyticsContent: {
    padding: 8,
    alignItems: 'center',
  },
  metricsValue: {
    fontWeight: 'bold',
    marginTop: 4,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterWrapper: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 80,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
  itemCard: {
    marginBottom: 12,
    borderRadius: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pollIcon: {
    margin: 0,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 12,
  },
  actionBtn: {
    flex: 0.31,
    borderRadius: 8,
  },
  fabContainer: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
  },
  createBtn: {
    borderRadius: 12,
    paddingVertical: 6,
  },
  input: {
    marginBottom: 12,
  },
  boostTierCard: {
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(128,128,128,0.03)',
  },
  customSegmentedContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  customSegmentedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingVertical: 8,
  },
  customSegmentedLabel: {
    fontSize: 14,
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
  minimizedBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 30,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
});
