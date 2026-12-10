import { useSubmitReport } from '@/api/moderation';
import { useGetProperties, useGetSingleProperty } from '@/api/properties';
import { useDeleteSavedSearch, useGetSavedSearches, useSaveSearch } from '@/api/savedSearches';
import PropertyCard from '@/components/PropertyCard';
import { useAuthStore } from '@/store/authStore';
import { useQueryClient } from '@tanstack/react-query';
import { useCreateConversation, useSendChatMessage } from '@/api/chat';
import { api } from '@/services/api';
import { useInspectionCartStore } from '@/store/inspectionCartStore';
import { useModerationStore } from '@/store/moderationStore';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import LogoPreloader from '@/components/LogoPreloader';
import {
  Dimensions,
  FlatList,
  Linking,
  ScrollView,
  Share,
  StyleSheet,
  View,
} from 'react-native';
import {
  Button,
  Card,
  Chip,
  Divider,
  IconButton,
  Modal,
  Portal,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

const { width } = Dimensions.get('window');

export default function PropertyDetailScreen() {
  const { id, referrer } = useLocalSearchParams();
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const queryClient = useQueryClient();
  const createConversation = useCreateConversation();
  const sendChatMessage = useSendChatMessage();

  const [activeSlide, setActiveSlide] = useState(0);
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [cartModalVisible, setCartModalVisible] = useState(false);

  const [reportReason, setReportReason] = useState('Fraud / Scam');
  const [reportComments, setReportComments] = useState('');

  // Inspection Cart integration
  const cart = useInspectionCartStore();

  // Saved Searches API integration for bookmarks
  const { data: savedSearches } = useGetSavedSearches();
  const matchedSavedSearch = (savedSearches || []).find(
    (s) => Number(s.property_id) === Number(id),
  );
  const isSaved = !!matchedSavedSearch;

  const saveSearchMutation = useSaveSearch();
  const deleteSavedSearchMutation = useDeleteSavedSearch();

  const reportMutation = useSubmitReport();
  const isReported = useModerationStore((state) => state.isReported(Number(id), 'property'));

  // TanStack Query for dynamic data
  const { data: serverProperty, isLoading } = useGetSingleProperty(Number(id));
  const { user } = useAuthStore();
  const isOwner = user && serverProperty && Number(serverProperty.user_id) === Number(user.id);

  // Similar properties based on same type
  const activeType = serverProperty?.type || 'apartment';
  const { data: similarListings } = useGetProperties({ type: activeType });

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0,
    }).format(value);
  };

  // Cart counts and bundle optimization engine
  const cartCount = cart.items.length;
  const isInCart = cart.items.some((item) => item.id === Number(id));
  const tempCount = isInCart ? cartCount : cartCount + 1;

  const calculateTotalInspectionFee = (count: number) => {
    if (count === 0) return 0;
    if (count <= 2) return 15000;
    return 15000 + (count - 2) * 5000;
  };

  const bundleCost = calculateTotalInspectionFee(tempCount);
  const individualCost = tempCount * 15000;
  const savingsAmount = individualCost - bundleCost;

  const handleCall = () => {
    const rawPhone = (serverProperty as any)?.owner_phone || '+2348000000000';
    const cleanPhone = rawPhone.replace(/[^\d+]/g, '');
    const phoneNumber = `tel:${cleanPhone}`;
    Linking.openURL(phoneNumber).catch(() => {
      Toast.show({
        type: 'error',
        text1: 'Phone Call Failed',
        text2: 'Call handler is not supported or failed to open.',
      });
    });
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.colors.background }]}>
        <LogoPreloader size={60} />
        <Text style={{ marginTop: 12, color: theme.colors.outline }}>
          Loading listing details...
        </Text>
      </View>
    );
  }

  if (!serverProperty) {
    return (
      <View
        style={[styles.loadingContainer, { backgroundColor: theme.colors.background, padding: 32 }]}
      >
        <IconButton icon="home-alert" size={48} iconColor={theme.colors.error} />
        <Text
          variant="headlineSmall"
          style={{ fontWeight: 'bold', textAlign: 'center', marginTop: 16 }}
        >
          Listing Not Found
        </Text>
        <Text
          style={{
            color: theme.colors.outline,
            textAlign: 'center',
            marginTop: 8,
            marginBottom: 24,
          }}
        >
          The property listing you are trying to view does not exist or has been removed.
        </Text>
        <Button mode="contained" onPress={() => router.back()}>
          Go Back
        </Button>
      </View>
    );
  }

  // Pure server property formatting
  const property = {
    id: serverProperty.id,
    title: serverProperty.title,
    description: serverProperty.description || 'No description provided.',
    price: Number(serverProperty.price),
    location: serverProperty.address || `${serverProperty.area}, ${serverProperty.city}` || 'Abuja',
    type: serverProperty.type || 'apartment',
    purpose: serverProperty.purpose || 'rent',
    images:
      (serverProperty as any).images && (serverProperty as any).images.length > 0
        ? (serverProperty as any).images.map((img: any) => img.image_url || img)
        : [],
    is_verified: serverProperty.is_verified,
    bedrooms: serverProperty.bedrooms,
    bathrooms: serverProperty.bathrooms,
    toilets: serverProperty.toilets,
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Check out this listing on RentingAbuja SuperApp: ${property.title} in ${property.location} for ${formatCurrency(property.price)}!`,
      });
    } catch (error: any) {
      console.log('Share error:', error.message);
    }
  };

  const handleSaveListing = () => {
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
          property_id: Number(id),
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

  const handleReportListing = () => {
    reportMutation.mutate(
      {
        itemId: Number(id),
        itemType: 'property',
        reason: reportReason,
        comments: reportComments,
      },
      {
        onSuccess: () => {
          setReportModalVisible(false);
          setReportComments('');
          Toast.show({
            type: 'success',
            text1: 'Listing Reported',
            text2: 'Thank you. Our moderation team will audit this listing within 24 hours.',
          });
        },
      },
    );
  };

  // Filter out current property from similar listings
  const filteredSimilar = (similarListings || [])
    .filter((item) => item.id !== Number(id))
    .slice(0, 3)
    .map((item) => ({
      ...item,
      image: item.main_image || (item.images && item.images[0]) || '',
      location: item.address || `${item.area}, ${item.city}` || 'Abuja',
    }));

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 16 }}>
        {/* Dynamic Paged Media Carousel */}
        {property.images.length > 0 ? (
          <View style={styles.carouselContainer}>
            <FlatList
              data={property.images}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item, index) => index.toString()}
              onMomentumScrollEnd={(e) => {
                const index = Math.round(e.nativeEvent.contentOffset.x / width);
                setActiveSlide(index);
              }}
              renderItem={({ item }) => (
                <Image
                  source={{ uri: item }}
                  style={styles.carouselImage}
                  contentFit="cover"
                  transition={300}
                  placeholder="|rF?hV%2WCWeWBj[kCjuRj_3jWN1fQWODhj[j[j["
                />
              )}
            />

            {/* Pagination Dots Indicator */}
            <View style={styles.paginationDots}>
              {property.images.map((_: string, index: number) => (
                <View
                  key={index}
                  style={[
                    styles.dot,
                    {
                      backgroundColor:
                        activeSlide === index ? '#208AEF' : 'rgba(255, 255, 255, 0.5)',
                      width: activeSlide === index ? 16 : 8,
                    },
                  ]}
                />
              ))}
            </View>
          </View>
        ) : (
          <View
            style={[
              styles.carouselContainer,
              {
                backgroundColor: theme.colors.elevation.level2,
                justifyContent: 'center',
                alignItems: 'center',
              },
            ]}
          >
            <IconButton icon="home-city-outline" size={48} iconColor={theme.colors.outline} />
            <Text style={{ color: theme.colors.outline }}>No image available</Text>
          </View>
        )}

        <IconButton
          icon="chevron-left"
          size={24}
          onPress={() => {
            if (referrer === 'properties') {
              router.replace('/(tabs)/properties');
            } else if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/(tabs)/properties');
            }
          }}
          style={[styles.backBtn, { backgroundColor: theme.colors.elevation.level3 }]}
        />

        {/* Main Details Card */}
        <View style={styles.content}>
          {/* Verification & scam warning banners matching Task 31 */}
          {isReported ? (
            <Card
              style={[
                styles.warningCard,
                { backgroundColor: 'rgba(255, 59, 48, 0.1)', borderColor: '#FF3B30' },
              ]}
            >
              <Card.Content style={styles.warningContent}>
                <IconButton
                  icon="alert-octagon"
                  iconColor="#FF3B30"
                  size={24}
                  style={styles.warningIcon}
                />
                <View style={{ flex: 1 }}>
                  <Text variant="titleSmall" style={{ color: '#FF3B30', fontWeight: 'bold' }}>
                    🚨 Flagged Scam / High-Risk Alert
                  </Text>
                  <Text
                    variant="bodySmall"
                    style={{ color: theme.colors.onSurfaceVariant, marginTop: 2 }}
                  >
                    This listing has been reported for fraud or scam by RentingAbuja users. Proceed
                    with extreme caution and do not make payments!
                  </Text>
                </View>
              </Card.Content>
            </Card>
          ) : !property.is_verified ? (
            <Card
              style={[
                styles.warningCard,
                { backgroundColor: 'rgba(255, 149, 0, 0.08)', borderColor: '#FF9500' },
              ]}
            >
              <Card.Content style={styles.warningContent}>
                <IconButton
                  icon="shield-alert-outline"
                  iconColor="#FF9500"
                  size={24}
                  style={styles.warningIcon}
                />
                <View style={{ flex: 1 }}>
                  <Text variant="titleSmall" style={{ color: '#FF9500', fontWeight: 'bold' }}>
                    Physical Inspection Required
                  </Text>
                  <Text
                    variant="bodySmall"
                    style={{ color: theme.colors.onSurfaceVariant, marginTop: 2 }}
                  >
                    This property is not verified yet. To prevent scams, never pay any agent before
                    physically visiting and verifying the property!
                  </Text>
                </View>
              </Card.Content>
            </Card>
          ) : null}

          <View style={styles.purposeRow}>
            <View style={[styles.chip, { backgroundColor: theme.colors.primaryContainer }]}>
              <Text
                variant="labelMedium"
                style={{ color: theme.colors.onPrimaryContainer, fontWeight: 'bold' }}
              >
                FOR {property.purpose.toUpperCase()}
              </Text>
            </View>
            <Text variant="titleMedium" style={[styles.typeText, { color: theme.colors.primary }]}>
              {property.type.toUpperCase()}
            </Text>
          </View>

          <View style={styles.priceRow}>
            <Text
              variant="headlineMedium"
              style={[styles.price, { flexShrink: 1 }]}
              numberOfLines={2}
            >
              {formatCurrency(property.price)}
            </Text>
            {property.purpose === 'rent' ? (
              <Text variant="titleMedium" style={{ color: theme.colors.outline, marginLeft: 4 }}>
                / year
              </Text>
            ) : null}
          </View>

          <Text variant="titleLarge" style={styles.title}>
            {property.title}
          </Text>

          <Text variant="bodyMedium" style={{ color: theme.colors.outline, marginTop: 4 }}>
            📍 {property.location}
          </Text>

          {/* Action icons bar */}
          <View style={styles.actionIconsBar}>
            <IconButton
              icon={isSaved ? 'heart' : 'heart-outline'}
              iconColor={isSaved ? '#E0245E' : theme.colors.primary}
              onPress={handleSaveListing}
            />
            <IconButton
              icon="share-variant"
              iconColor={theme.colors.primary}
              onPress={handleShare}
            />
            <IconButton
              icon="alert-octagon"
              iconColor="#FF3B30"
              onPress={() => setReportModalVisible(true)}
            />
          </View>

          {/* Rooms specs row */}
          {property.bedrooms || property.bathrooms || property.toilets ? (
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-around',
                marginVertical: 12,
                backgroundColor: theme.colors.elevation.level1,
                padding: 12,
                borderRadius: 12,
              }}
            >
              {property.bedrooms ? (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons
                    name="bed"
                    size={20}
                    color={theme.colors.primary}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={{ fontWeight: 'bold' }}>{property.bedrooms} Beds</Text>
                </View>
              ) : null}
              {property.bathrooms ? (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <MaterialCommunityIcons
                    name="shower"
                    size={20}
                    color={theme.colors.primary}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={{ fontWeight: 'bold' }}>{property.bathrooms} Baths</Text>
                </View>
              ) : null}
              {property.toilets ? (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <MaterialCommunityIcons
                    name="toilet"
                    size={20}
                    color={theme.colors.primary}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={{ fontWeight: 'bold' }}>{property.toilets} Toilets</Text>
                </View>
              ) : null}
            </View>
          ) : null}

          <Divider style={styles.divider} />

          {/* Features & Amenities */}
          {(() => {
            const featuresList = (serverProperty.features || [])
              .map((f: any) => (typeof f === 'string' ? f : f.feature || ''))
              .filter(Boolean);

            if (featuresList.length === 0) return null;

            return (
              <>
                <Text variant="titleMedium" style={styles.sectionHeader}>
                  Features & Amenities
                </Text>
                <View style={styles.featuresContainer}>
                  {featuresList.map((feature: string, index: number) => (
                    <Chip
                      key={index}
                      icon="check"
                      style={styles.featureChip}
                      textStyle={{ color: theme.colors.onSurface }}
                    >
                      {feature}
                    </Chip>
                  ))}
                </View>
                <Divider style={styles.divider} />
              </>
            );
          })()}

          <Divider style={styles.divider} />

          {/* Description */}
          <Text variant="titleMedium" style={styles.sectionHeader}>
            About Property
          </Text>
          <Text
            variant="bodyMedium"
            style={{ color: theme.colors.onSurfaceVariant, lineHeight: 22 }}
          >
            {property.description}
          </Text>

          <Divider style={styles.divider} />

          {/* Dynamic Similar Listings Section matching Task 11 */}
          {filteredSimilar.length > 0 && (
            <View
              style={[
                styles.similarSection,
                {
                  backgroundColor: theme.dark ? '#0C2540' : '#E0F2FE',
                  borderColor: theme.dark ? '#1E40AF' : '#93C5FD',
                },
              ]}
            >
              <Text variant="titleMedium" style={[styles.sectionHeader, { marginBottom: 12 }]}>
                Similar Listings
              </Text>
              {filteredSimilar.map((item) => (
                <PropertyCard
                  key={item.id}
                  property={item as any}
                  onPress={() => router.push(`/property/${item.id}`)}
                />
              ))}
            </View>
          )}
        </View>

        {/* Report Listing Modal */}
        <Portal>
          <Modal
            visible={reportModalVisible}
            onDismiss={() => setReportModalVisible(false)}
            contentContainerStyle={[
              styles.modal,
              { backgroundColor: theme.colors.elevation.level3 },
            ]}
          >
            <Text variant="headlineSmall" style={{ fontWeight: 'bold', marginBottom: 6 }}>
              Report Property Listing
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.outline, marginBottom: 16 }}>
              Report suspicious listings to keep RentingAbuja safe. Select a reason and explain the
              issue below.
            </Text>

            <Text variant="labelLarge" style={{ fontWeight: 'bold', marginBottom: 8 }}>
              Reason for Report
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 }}>
              {['Fraud / Scam', 'Misleading Specs', 'Incorrect Price', 'Duplicate'].map(
                (reason) => (
                  <Chip
                    key={reason}
                    selected={reportReason === reason}
                    onPress={() => setReportReason(reason)}
                    style={{ marginRight: 6, marginBottom: 6 }}
                    showSelectedOverlay
                  >
                    {reason}
                  </Chip>
                ),
              )}
            </View>

            <TextInput
              label="Provide Comments/Details"
              value={reportComments}
              onChangeText={setReportComments}
              mode="outlined"
              multiline
              numberOfLines={3}
              placeholder="Explain why you are reporting this property..."
              style={{ marginBottom: 16 }}
            />

            <View style={styles.modalActions}>
              <Button onPress={() => setReportModalVisible(false)} style={{ marginRight: 8 }}>
                Cancel
              </Button>
              <Button
                mode="contained"
                buttonColor="#FF3B30"
                onPress={handleReportListing}
                loading={reportMutation.isPending}
                disabled={reportMutation.isPending}
              >
                Confirm Report
              </Button>
            </View>
          </Modal>
        </Portal>

        {/* Book Inspection Cart Modal */}
        <Portal>
          <Modal
            visible={cartModalVisible}
            onDismiss={() => setCartModalVisible(false)}
            contentContainerStyle={[
              styles.modal,
              { backgroundColor: theme.colors.elevation.level3 },
            ]}
          >
            <Text variant="headlineSmall" style={{ fontWeight: 'bold', marginBottom: 8 }}>
              Multi-Property Tour Optimization
            </Text>
            <Text
              variant="bodyMedium"
              style={{ color: theme.colors.onSurfaceVariant, marginBottom: 16 }}
            >
              Did you know you can bundle inspections and save money? We've calculated the cost
              optimization for you.
            </Text>

            <Card style={{ marginBottom: 20, backgroundColor: theme.colors.elevation.level1 }}>
              <Card.Content>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    paddingVertical: 4,
                  }}
                >
                  <Text style={{ color: theme.colors.outline }}>Properties Selected</Text>
                  <Text style={{ fontWeight: 'bold' }}>
                    {tempCount} Listing{tempCount > 1 ? 's' : ''}
                  </Text>
                </View>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    paddingVertical: 4,
                  }}
                >
                  <Text style={{ color: theme.colors.outline }}>Individual Booking Cost</Text>
                  <Text style={{ textDecorationLine: 'line-through', color: theme.colors.error }}>
                    {formatCurrency(individualCost)}
                  </Text>
                </View>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    paddingVertical: 4,
                  }}
                >
                  <Text style={{ color: theme.colors.outline }}>Optimized Tour Bundle</Text>
                  <Text style={{ fontWeight: 'bold', color: theme.colors.primary }}>
                    {formatCurrency(bundleCost)}
                  </Text>
                </View>
                {savingsAmount > 0 && (
                  <>
                    <Divider style={{ marginVertical: 8 }} />
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        paddingVertical: 4,
                      }}
                    >
                      <Text style={{ color: '#00D084', fontWeight: 'bold' }}>Total Savings</Text>
                      <Text style={{ fontWeight: 'bold', color: '#00D084', fontSize: 16 }}>
                        🎉 {formatCurrency(savingsAmount)}
                      </Text>
                    </View>
                  </>
                )}
              </Card.Content>
            </Card>

            {tempCount === 1 && (
              <View
                style={{
                  backgroundColor: theme.colors.primaryContainer,
                  padding: 12,
                  borderRadius: 8,
                  marginBottom: 20,
                }}
              >
                <Text
                  style={{ color: theme.colors.onPrimaryContainer, fontSize: 13, lineHeight: 18 }}
                >
                  💡 **Pro Tip:** Add a 2nd property for **FREE**! Two properties inspected on the
                  same tour cost the same ₦15,000 base fee.
                </Text>
              </View>
            )}

            <View style={{ flexDirection: 'column' }}>
              <Button
                mode="contained"
                onPress={() => {
                  const propertyForCart = {
                    id: Number(id),
                    title: serverProperty?.title || 'Property',
                    price: Number(serverProperty?.price) || 0,
                    location:
                      serverProperty?.address ||
                      `${serverProperty?.area}, ${serverProperty?.city}` ||
                      'Abuja',
                    image:
                      serverProperty?.main_image ||
                      (serverProperty?.images && serverProperty.images[0]) ||
                      '',
                    purpose: serverProperty?.purpose || 'rent',
                  };
                  if (cart.items.length >= 5) {
                    Toast.show({
                      type: 'error',
                      text1: 'Limit Reached',
                      text2: 'You can select up to 5 properties for inspection.',
                    });
                    setCartModalVisible(false);
                    return;
                  }
                  cart.addItem(propertyForCart);
                  setCartModalVisible(false);
                  router.push('/inspection/book');
                }}
                style={{ marginBottom: 12 }}
              >
                Go to Tour Cart & Checkout
              </Button>
              <Button
                mode="outlined"
                onPress={() => {
                  const propertyForCart = {
                    id: Number(id),
                    title: serverProperty?.title || 'Property',
                    price: Number(serverProperty?.price) || 0,
                    location:
                      serverProperty?.address ||
                      `${serverProperty?.area}, ${serverProperty?.city}` ||
                      'Abuja',
                    image:
                      serverProperty?.main_image ||
                      (serverProperty?.images && serverProperty.images[0]) ||
                      '',
                    purpose: serverProperty?.purpose || 'rent',
                  };
                  if (cart.items.length >= 5) {
                    Toast.show({
                      type: 'error',
                      text1: 'Limit Reached',
                      text2: 'You can select up to 5 properties for inspection.',
                    });
                    setCartModalVisible(false);
                    return;
                  }
                  cart.addItem(propertyForCart);
                  setCartModalVisible(false);
                  Toast.show({
                    type: 'success',
                    text1: 'Added to Tour Briefcase',
                    text2: `Added ${propertyForCart.title} to briefcase (1/5 selected).`,
                  });
                }}
                style={{ marginBottom: 12 }}
              >
                Add & Select More Properties
              </Button>
              <Button
                mode="text"
                onPress={() => setCartModalVisible(false)}
                textColor={theme.colors.outline}
              >
                Cancel
              </Button>
            </View>
          </Modal>
        </Portal>

        <View style={{ height: 16 }} />
      </ScrollView>

      {/* Sticky Footer Action Buttons */}
      <View
        style={[
          styles.stickyFooter,
          {
            backgroundColor: theme.colors.elevation.level2,
            paddingBottom: insets.bottom > 0 ? insets.bottom : 16,
          },
        ]}
      >
        <Button
          mode="contained"
          icon="calendar-plus"
          onPress={() => {
            if (isOwner) {
              Toast.show({
                type: 'error',
                text1: 'Booking Blocked',
                text2: 'You cannot book an inspection for your own property.',
              });
              return;
            }

            const propertyForCart = {
              id: Number(id),
              title: serverProperty?.title || 'Property',
              price: Number(serverProperty?.price) || 0,
              location:
                serverProperty?.address ||
                `${serverProperty?.area}, ${serverProperty?.city}` ||
                'Abuja',
              image:
                serverProperty?.main_image ||
                (serverProperty?.images && serverProperty.images[0]) ||
                '',
              purpose: serverProperty?.purpose || 'rent',
            };

            const alreadyInCart = cart.items.some((item) => item.id === Number(id));

            if (alreadyInCart) {
              Toast.show({
                type: 'info',
                text1: 'Already in Briefcase',
                text2: 'This property is already in your tour briefcase.',
              });
              return;
            }

            if (cart.items.length > 0) {
              if (cart.items.length >= 5) {
                Toast.show({
                  type: 'error',
                  text1: 'Limit Reached',
                  text2: 'You can select up to 5 properties for inspection.',
                });
                return;
              }

              cart.addItem(propertyForCart);
              Toast.show({
                type: 'success',
                text1: 'Added to Briefcase',
                text2: `Added ${propertyForCart.title} (${cart.items.length + 1}/5 selected).`,
              });
            } else {
              setCartModalVisible(true);
            }
          }}
          disabled={!!isOwner}
          style={[styles.btn, { flex: 1, marginRight: 8 }]}
        >
          Book Inspection
        </Button>
        <IconButton
          icon="chat-processing-outline"
          mode="outlined"
          iconColor={theme.colors.primary}
          size={24}
          onPress={async () => {
            if (!user) {
              router.push('/(auth)/login');
              return;
            }
            if (isOwner) {
              Toast.show({
                type: 'error',
                text1: 'Chat Blocked',
                text2: 'You cannot chat with yourself.',
              });
              return;
            }

            try {
              Toast.show({
                type: 'info',
                text1: 'Opening Chat',
                text2: 'Connecting with the listing owner...',
              });

              // Fetch conversations to see if we already have one
              const existingConversations = await queryClient.fetchQuery({
                queryKey: ['chat-conversations'],
                queryFn: async () => {
                  const response = await api.get('/conversations');
                  return response.data;
                },
              });

              const ownerId = Number(serverProperty.user_id);
              const match = existingConversations?.find((c: any) =>
                c.participants?.some((p: any) => Number(p.id) === ownerId),
              );

              if (match) {
                // Fetch existing messages to check if this is the first default message
                const messagesRes = await api.get(`/conversations/${match.id}/messages`);
                const messages = Array.isArray(messagesRes.data)
                  ? messagesRes.data
                  : messagesRes.data?.messages || [];

                if (messages.length === 0) {
                  const autoMsg = `Hi, I'm interested in your property listing: "${property.title}" located at ${property.location} (${formatCurrency(property.price)}/year).`;
                  await sendChatMessage.mutateAsync({
                    conversationId: match.id,
                    message: autoMsg,
                  });
                }
                router.push(`/chat/${match.id}`);
              } else {
                // Create conversation
                const newConv = await createConversation.mutateAsync({
                  participantIds: [ownerId],
                });

                if (newConv && newConv.conversation_id) {
                  // Send automated message with details
                  const autoMsg = `Hi, I'm interested in your property listing: "${property.title}" located at ${property.location} (${formatCurrency(property.price)}/year).`;
                  await sendChatMessage.mutateAsync({
                    conversationId: newConv.conversation_id,
                    message: autoMsg,
                  });

                  // Navigate to the chat
                  router.push(`/chat/${newConv.conversation_id}`);
                } else {
                  throw new Error('Failed to create conversation session');
                }
              }
            } catch (err: any) {
              console.error(err);
              Toast.show({
                type: 'error',
                text1: 'Connection Failed',
                text2: err?.message || 'Could not initiate chat with the owner.',
              });
            }
          }}
          disabled={user ? !!isOwner : false}
          style={[styles.callIconBtn, { marginRight: 8, borderColor: theme.colors.outline }]}
        />
        <IconButton
          icon="phone"
          mode="contained"
          containerColor={theme.colors.secondary}
          iconColor="#ffffff"
          size={24}
          onPress={handleCall}
          style={styles.callIconBtn}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  carouselContainer: {
    width: width,
    height: 280,
  },
  carouselImage: {
    width: width,
    height: 280,
  },
  paginationDots: {
    position: 'absolute',
    bottom: 16,
    flexDirection: 'row',
    alignSelf: 'center',
  },
  dot: {
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  backBtn: {
    position: 'absolute',
    top: 48,
    left: 16,
    borderRadius: 8,
  },
  content: {
    padding: 20,
    marginTop: -20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: '#ffffff',
    elevation: 4,
  },
  purposeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  typeText: {
    fontWeight: 'bold',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    flexWrap: 'wrap',
    gap: 4,
  },
  price: {
    fontWeight: 'bold',
    color: '#208AEF',
  },
  title: {
    fontWeight: 'bold',
    marginTop: 4,
  },
  actionIconsBar: {
    flexDirection: 'row',
    marginTop: 8,
    marginLeft: -8,
  },
  divider: {
    marginVertical: 16,
  },
  sectionHeader: {
    fontWeight: 'bold',
    marginBottom: 12,
  },
  featuresContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  featureChip: {
    marginRight: 8,
    marginBottom: 8,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 8,
  },
  stickyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(128,128,128,0.15)',
    elevation: 8,
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  btn: {
    borderRadius: 12,
    paddingVertical: 4,
  },
  callIconBtn: {
    margin: 0,
    borderRadius: 12,
    height: 48,
    width: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    padding: 24,
    margin: 20,
    borderRadius: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  warningCard: {
    borderWidth: 1.2,
    borderRadius: 12,
    marginBottom: 16,
    elevation: 0,
  },
  warningContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 8,
    paddingLeft: 4,
  },
  warningIcon: {
    margin: 0,
    marginTop: -4,
  },
  similarSection: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 24,
  },
});
