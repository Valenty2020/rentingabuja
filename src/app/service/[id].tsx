import { useGetUserReviews } from '@/api/reviews';
import { useBookService, useGetServiceDetails, useGetServices } from '@/api/services';
import { useDeleteSavedSearch, useGetSavedSearches, useSaveSearch } from '@/api/savedSearches';
import { useAuthStore } from '@/store/authStore';
import { useQueryClient } from '@tanstack/react-query';
import { useCreateConversation, useSendChatMessage } from '@/api/chat';
import { api } from '@/services/api';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import LogoPreloader from '@/components/LogoPreloader';
import {
  FlatList,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {
  Avatar,
  Button,
  Card,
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

const CATEGORY_MAP: Record<number, string> = {
  1: 'Plumbing',
  2: 'Electrical',
  3: 'Cleaning',
  4: 'Interior design',
  5: 'AC Technicians',
  6: 'Movers',
  7: 'Security services',
  8: 'Painters',
  9: 'Carpenters',
  10: 'Facility managers',
  11: 'CCTV installers',
  12: 'Laundry',
  13: 'Car hire',
  14: 'Borehole drilling',
  15: 'Towing services',
  16: 'Sewage disposal',
  17: 'Car mechanics',
  18: 'Generator Repair',
};

const getDaysInMonth = (date: Date) => {
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const numDays = new Date(year, month + 1, 0).getDate();

  const days = [];
  // Pad first day
  for (let i = 0; i < firstDay; i++) {
    days.push(null);
  }
  for (let i = 1; i <= numDays; i++) {
    days.push(new Date(year, month, i));
  }
  return days;
};

const formatDbDate = (date: Date) => {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} 14:00:00`;
};

const formatDisplayDate = (date: Date) => {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export default function ServiceProviderDetailScreen() {
  const { id, referrer } = useLocalSearchParams();
  console.log('Loading service provider details for ID:', id);
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const [bookingVisible, setBookingVisible] = useState(false);
  const [quoteVisible, setQuoteVisible] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [quoteComments, setQuoteComments] = useState('');
  const [loading, setLoading] = useState(false);

  const queryClient = useQueryClient();
  const createConversation = useCreateConversation();
  const sendChatMessage = useSendChatMessage();

  // TanStack queries & mutations
  const { data: serverDetails, isLoading } = useGetServiceDetails(Number(id));
  const bookMutation = useBookService();
  const { user } = useAuthStore();
  const isOwner = user && serverDetails && Number(serverDetails.user_id) === Number(user.id);

  const { data: savedSearches } = useGetSavedSearches();
  const matchedSavedSearch = (savedSearches || []).find((s) => Number(s.service_id) === Number(id));
  const isSaved = !!matchedSavedSearch;

  const saveSearchMutation = useSaveSearch();
  const deleteSavedSearchMutation = useDeleteSavedSearch();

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
          service_id: Number(id),
          location: serverDetails?.location || 'Abuja',
          property_type:
            serverDetails?.category_name ||
            (serverDetails ? CATEGORY_MAP[serverDetails.category_id] : 'Other'),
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

  const { data: reviewsData } = useGetUserReviews(serverDetails?.user_id || 0);

  // Similar service providers based on same category_id
  const activeCategoryId = serverDetails?.category_id;
  const { data: similarServices } = useGetServices(
    activeCategoryId ? { category_id: activeCategoryId } : undefined,
  );

  const filteredSimilarServices = (similarServices || [])
    .filter((item) => item.id !== Number(id))
    .slice(0, 3);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0,
    }).format(value);
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.colors.background }]}>
        <LogoPreloader size={60} />
        <Text style={{ marginTop: 12 }}>Retrieving provider portfolio details...</Text>
      </View>
    );
  }

  if (!serverDetails) {
    return (
      <View
        style={[styles.loadingContainer, { backgroundColor: theme.colors.background, padding: 32 }]}
      >
        <IconButton icon="alert-circle-outline" size={48} iconColor={theme.colors.error} />
        <Text
          variant="headlineSmall"
          style={{ fontWeight: 'bold', textAlign: 'center', marginTop: 16 }}
        >
          Service Provider Not Found
        </Text>
        <Text
          style={{
            color: theme.colors.outline,
            textAlign: 'center',
            marginTop: 8,
            marginBottom: 24,
          }}
        >
          The requested service provider does not exist or has been removed from our marketplace.
        </Text>
        <Button mode="contained" onPress={() => router.back()}>
          Go Back
        </Button>
      </View>
    );
  }

  // Map server provider details cleanly
  const provider = {
    id: serverDetails.id,
    name: serverDetails.provider_name || 'Service Provider',
    category: serverDetails.category_name || CATEGORY_MAP[serverDetails.category_id] || 'Other',
    title: serverDetails.title || 'Expert Service Provider',
    description: serverDetails.description || 'No description provided.',
    rating: reviewsData?.average_rating ? Number(reviewsData.average_rating) : null,
    reviewsCount: reviewsData?.total_reviews ? Number(reviewsData.total_reviews) : 0,
    price: Number(serverDetails.price_range?.replace(/\D/g, '')) || 5000,
    location: serverDetails.location || 'Abuja',
    avatar: (serverDetails as any).provider_image || '',
    phone: (serverDetails as any).provider_phone || '+2348012345678',
    image:
      (serverDetails.image_url || '')
        .split(',')
        .map((url: string) => url.trim())
        .filter(Boolean)[0] || '',
    portfolio: (serverDetails.image_url || '')
      .split(',')
      .map((url: string) => url.trim())
      .filter(Boolean),
  };

  const handleCreateBooking = async () => {
    setLoading(true);
    const totalAmount = provider.price;
    const commissionFee = (totalAmount * 20) / 100;

    try {
      const bookingPayload = {
        service_id: Number(id) || 1,
        booking_date: formatDbDate(selectedDate),
        total_amount: totalAmount,
        commission: commissionFee,
        status: 'pending' as const,
      };

      const res = await bookMutation.mutateAsync(bookingPayload);
      if (res && res.booking_id) {
        setBookingVisible(false);
        Toast.show({
          type: 'success',
          text1: 'Service Booking Initiated',
          text2: `Successfully scheduled ${provider.name} for ${formatDisplayDate(selectedDate)}!`,
        });
        router.replace(`/booking/${res.booking_id}?type=service`);
      } else {
        throw new Error('No booking ID returned from server');
      }
    } catch (error: any) {
      console.error('API service booking failed:', error);

      // Fallback: local simulation
      if (!error.response || error.response.status === 404 || error.response.status === 500) {
        const mockBookingId = Math.floor(Math.random() * 1000) + 100;
        setBookingVisible(false);
        Toast.show({
          type: 'info',
          text1: 'Booking Initiated (Demo)',
          text2: `Simulated ${provider.name} booking for ${formatDisplayDate(selectedDate)}`,
        });
        router.replace(`/booking/${mockBookingId}?type=service`);
        return;
      }

      Toast.show({
        type: 'error',
        text1: 'Booking Failed',
        text2: error?.message || 'Could not place service booking. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateQuote = async () => {
    setLoading(true);
    try {
      const quotePayload = {
        service_id: Number(id) || 1,
        booking_date: formatDbDate(selectedDate),
        total_amount: 0,
        commission: 0,
        status: 'quote_requested' as const,
        admin_notes: quoteComments,
      };

      const res = await bookMutation.mutateAsync(quotePayload);
      if (res && res.booking_id) {
        setQuoteVisible(false);
        setQuoteComments('');
        Toast.show({
          type: 'success',
          text1: 'Quote Request Sent',
          text2: `Successfully sent quote request to ${provider.name}!`,
        });
        router.replace(`/booking/${res.booking_id}?type=service`);
      } else {
        throw new Error('No booking ID returned from server');
      }
    } catch (error: any) {
      console.error('API service quote request failed:', error);

      // Fallback: local simulation
      if (!error.response || error.response.status === 404 || error.response.status === 500) {
        const mockBookingId = Math.floor(Math.random() * 1000) + 100;
        setQuoteVisible(false);
        setQuoteComments('');
        Toast.show({
          type: 'info',
          text1: 'Quote Requested (Demo)',
          text2: `Simulated quote request for ${provider.name} on ${formatDisplayDate(selectedDate)}`,
        });
        router.replace(`/booking/${mockBookingId}?type=service`);
        return;
      }

      Toast.show({
        type: 'error',
        text1: 'Quote Request Failed',
        text2: error?.message || 'Could not send quote request. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCall = () => {
    const rawPhone = provider.phone;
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

  const renderCalendar = () => {
    const days = getDaysInMonth(currentMonth);
    const weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

    return (
      <View style={styles.calendarContainer}>
        <View style={styles.calendarHeader}>
          <IconButton
            icon="chevron-left"
            size={20}
            onPress={() =>
              setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))
            }
          />
          <Text variant="titleMedium" style={{ fontWeight: 'bold' }}>
            {currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
          </Text>
          <IconButton
            icon="chevron-right"
            size={20}
            onPress={() =>
              setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))
            }
          />
        </View>
        <View style={styles.weekLabels}>
          {weekDays.map((wd) => (
            <Text key={wd} style={[styles.weekLabel, { color: theme.colors.outline }]}>
              {wd}
            </Text>
          ))}
        </View>
        <View style={styles.daysGrid}>
          {days.map((day, idx) => {
            if (!day) return <View key={`empty-${idx}`} style={styles.dayCell} />;
            const isSelected = selectedDate && selectedDate.toDateString() === day.toDateString();
            const isToday = new Date().toDateString() === day.toDateString();

            return (
              <Pressable
                key={day.toISOString()}
                onPress={() => setSelectedDate(day)}
                style={[
                  styles.dayCell,
                  isSelected && { backgroundColor: theme.colors.primary, borderRadius: 20 },
                  !isSelected &&
                    isToday && {
                      borderWidth: 1,
                      borderColor: theme.colors.primary,
                      borderRadius: 20,
                    },
                ]}
              >
                <Text
                  style={{
                    color: isSelected
                      ? '#ffffff'
                      : isToday
                        ? theme.colors.primary
                        : theme.colors.onSurface,
                    fontWeight: isSelected || isToday ? 'bold' : 'normal',
                  }}
                >
                  {day.getDate()}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 16 }}>
        {/* Top Banner Cover */}
        {provider.image ? (
          <Image source={{ uri: provider.image }} style={styles.banner} />
        ) : (
          <View style={[styles.banner, { backgroundColor: theme.colors.primary }]} />
        )}

        <IconButton
          icon="chevron-left"
          size={24}
          iconColor="#ffffff"
          onPress={() => {
            if (referrer === 'services') {
              router.replace('/(tabs)/services');
            } else if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/(tabs)/services');
            }
          }}
          style={styles.backBtn}
        />

        <IconButton
          icon={isSaved ? 'heart' : 'heart-outline'}
          iconColor={isSaved ? '#E0245E' : '#ffffff'}
          size={24}
          onPress={handleSaveListing}
          style={styles.saveBtn}
        />

        <View style={styles.content}>
          {/* Avatar Profile Box */}
          <View style={styles.profileBox}>
            {provider.avatar ? (
              <Avatar.Image size={80} source={{ uri: provider.avatar }} style={styles.avatar} />
            ) : (
              <Avatar.Icon
                size={80}
                icon="account"
                style={[styles.avatar, { backgroundColor: theme.colors.elevation.level3 }]}
              />
            )}
            <View style={styles.profileText}>
              <Text variant="headlineSmall" style={{ fontWeight: 'bold' }}>
                {provider.name}
              </Text>
              <Text
                variant="titleMedium"
                style={{ color: theme.colors.primary, fontWeight: 'bold' }}
              >
                {provider.title}
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.outline }}>
                📍 {provider.location} •{' '}
                {provider.rating !== null
                  ? `⭐ ${provider.rating.toFixed(1)} (${provider.reviewsCount} Reviews)`
                  : 'No ratings yet'}
              </Text>
            </View>
          </View>

          <Divider style={styles.divider} />

          {/* About Provider Description */}
          <Text variant="titleMedium" style={styles.sectionHeader}>
            About Service Provider
          </Text>
          <Text
            variant="bodyMedium"
            style={{ color: theme.colors.onSurfaceVariant, lineHeight: 22 }}
          >
            {provider.description}
          </Text>

          <Divider style={styles.divider} />

          {/* Pricing Specs */}
          <Text variant="titleMedium" style={styles.sectionHeader}>
            Pricing & Availability
          </Text>
          <Card style={[styles.pricingCard, { backgroundColor: theme.colors.elevation.level2 }]}>
            <Card.Content>
              <View style={styles.pricingRow}>
                <Text variant="bodyLarge" style={{ flex: 1, marginRight: 8 }}>
                  Standard Consultation Call
                </Text>
                <Text
                  variant="titleLarge"
                  style={{ fontWeight: 'bold', color: theme.colors.primary, flexShrink: 1 }}
                  numberOfLines={2}
                >
                  {formatCurrency(provider.price)}
                </Text>
              </View>
              <Text variant="bodySmall" style={{ color: theme.colors.outline, marginTop: 4 }}>
                Includes diagnostic checkup and minor quick repair fixes. Material costs excluded.
              </Text>
            </Card.Content>
          </Card>

          <Divider style={styles.divider} />

          {/* Portfolio Carousel */}
          {provider.portfolio.length > 0 && (
            <>
              <Text variant="titleMedium" style={styles.sectionHeader}>
                Portfolio & Work References
              </Text>
              <FlatList
                data={provider.portfolio}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item) => item}
                renderItem={({ item }) => (
                  <Image source={{ uri: item }} style={styles.portfolioImg} />
                )}
              />
              <Divider style={styles.divider} />
            </>
          )}

          {/* Reviews Section */}
          <Text variant="titleMedium" style={styles.sectionHeader}>
            Recent Client Reviews
          </Text>
          {reviewsData?.reviews && reviewsData.reviews.length > 0 ? (
            reviewsData.reviews.map((rev) => (
              <View key={rev.id} style={styles.reviewBox}>
                <View style={styles.reviewHeader}>
                  <Text variant="bodyLarge" style={{ fontWeight: 'bold' }}>
                    {rev.reviewer_name || 'Client'}
                  </Text>
                  <Text>{'⭐'.repeat(rev.rating)}</Text>
                </View>
                <Text
                  variant="bodyMedium"
                  style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}
                >
                  {rev.comment}
                </Text>
              </View>
            ))
          ) : (
            <Text
              variant="bodyMedium"
              style={{ color: theme.colors.outline, fontStyle: 'italic', marginTop: 4 }}
            >
              No reviews yet.
            </Text>
          )}

          <Divider style={styles.divider} />

          {/* Similar Service Providers Section */}
          {filteredSimilarServices.length > 0 && (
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
                Similar Service Providers
              </Text>
              {filteredSimilarServices.map((item) => {
                const pricing = item.price_range || '₦5,000 / job';
                return (
                  <Card
                    key={item.id}
                    style={[styles.similarCard, { backgroundColor: theme.colors.surface }]}
                    onPress={() => router.push(`/service/${item.id}`)}
                  >
                    <Card.Content style={styles.similarCardContent}>
                      <View style={styles.similarCardHeader}>
                        {item.provider_image ? (
                          <Avatar.Image size={48} source={{ uri: item.provider_image }} />
                        ) : (
                          <Avatar.Icon
                            size={48}
                            icon="account"
                            style={{ backgroundColor: theme.colors.elevation.level3 }}
                          />
                        )}
                        <View style={styles.similarCardText}>
                          <Text variant="titleSmall" style={{ fontWeight: 'bold' }}>
                            {item.title}
                          </Text>
                          <Text variant="bodySmall" style={{ color: theme.colors.outline }}>
                            by {item.provider_name || 'Expert'} • 📍 {item.location}
                          </Text>
                          <Text
                            variant="labelMedium"
                            style={{
                              color: theme.colors.primary,
                              fontWeight: 'bold',
                              marginTop: 4,
                            }}
                            numberOfLines={1}
                          >
                            Starts from {pricing.split(' / ')[0].split(' - ')[0]}
                          </Text>
                        </View>
                      </View>
                    </Card.Content>
                  </Card>
                );
              })}
            </View>
          )}
        </View>

        <View style={{ height: 16 }} />
      </ScrollView>

      {/* Booking Initiation Modal */}
      <Portal>
        <Modal
          visible={bookingVisible}
          onDismiss={() => setBookingVisible(false)}
          contentContainerStyle={[styles.modal, { backgroundColor: theme.colors.elevation.level3 }]}
        >
          <Text variant="headlineSmall" style={{ fontWeight: 'bold', marginBottom: 12 }}>
            Initiate Service Booking
          </Text>

          <Text variant="titleSmall" style={{ fontWeight: 'bold', marginBottom: 8 }}>
            Select Booking Date
          </Text>
          {renderCalendar()}

          <Text
            variant="bodyMedium"
            style={{ color: theme.colors.outline, marginTop: 16, marginBottom: 24 }}
          >
            This schedules consultation call with **{provider.name}** for **
            {formatDisplayDate(selectedDate)}** at consultation fee of **
            {formatCurrency(provider.price)}**.
          </Text>
          <View style={styles.modalActions}>
            <Button onPress={() => setBookingVisible(false)} style={{ marginRight: 8 }}>
              Cancel
            </Button>
            <Button
              mode="contained"
              onPress={handleCreateBooking}
              loading={loading}
              disabled={loading}
            >
              Confirm Booking
            </Button>
          </View>
        </Modal>
      </Portal>

      {/* Quote Initiation Modal */}
      <Portal>
        <Modal
          visible={quoteVisible}
          onDismiss={() => setQuoteVisible(false)}
          contentContainerStyle={[
            styles.modal,
            { backgroundColor: theme.colors.elevation.level3, maxHeight: '85%' },
          ]}
        >
          <Text variant="headlineSmall" style={{ fontWeight: 'bold', marginBottom: 12 }}>
            Request Custom Quote
          </Text>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 16 }}
          >
            <Text variant="titleSmall" style={{ fontWeight: 'bold', marginBottom: 8 }}>
              Preferred Date
            </Text>
            {renderCalendar()}

            <TextInput
              label="Describe Your Project / Requirements"
              value={quoteComments}
              onChangeText={setQuoteComments}
              mode="outlined"
              multiline
              numberOfLines={4}
              placeholder="Provide details about what you need done, materials needed, size of project..."
              style={{ marginTop: 16, marginBottom: 16 }}
            />

            <Text variant="bodySmall" style={{ color: theme.colors.outline, marginBottom: 24 }}>
              Sending this request will notify **{provider.name}** to review your project details
              and send a custom quote back to your booking feed.
            </Text>
          </ScrollView>

          <View style={styles.modalActions}>
            <Button onPress={() => setQuoteVisible(false)} style={{ marginRight: 8 }}>
              Cancel
            </Button>
            <Button
              mode="contained"
              onPress={handleCreateQuote}
              loading={loading}
              disabled={loading}
            >
              Send Quote Request
            </Button>
          </View>
        </Modal>
      </Portal>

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
          icon="file-document-edit-outline"
          onPress={() => {
            if (isOwner) {
              Toast.show({
                type: 'error',
                text1: 'Quote Blocked',
                text2: 'You cannot request a quote for your own service listing.',
              });
              return;
            }
            setQuoteVisible(true);
          }}
          disabled={!!isOwner}
          style={[styles.btn, { flex: 1, marginRight: 8 }]}
        >
          Get Quote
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
                text2: 'Connecting with the service provider...',
              });

              // Fetch conversations to see if we already have one
              const existingConversations = await queryClient.fetchQuery({
                queryKey: ['chat-conversations'],
                queryFn: async () => {
                  const response = await api.get('/conversations');
                  return response.data;
                },
              });

              const providerId = Number(serverDetails.user_id);
              const match = existingConversations?.find((c: any) =>
                c.participants?.some((p: any) => Number(p.id) === providerId),
              );

              if (match) {
                // Fetch existing messages to check if this is the first default message
                const messagesRes = await api.get(`/conversations/${match.id}/messages`);
                const messages = Array.isArray(messagesRes.data)
                  ? messagesRes.data
                  : messagesRes.data?.messages || [];

                if (messages.length === 0) {
                  const autoMsg = `Hi, I'm interested in your service listing: "${provider.title}" (Standard price: ${formatCurrency(provider.price)}).`;
                  await sendChatMessage.mutateAsync({
                    conversationId: match.id,
                    message: autoMsg,
                  });
                }
                router.push(`/chat/${match.id}`);
              } else {
                // Create conversation
                const newConv = await createConversation.mutateAsync({
                  participantIds: [providerId],
                });

                if (newConv && newConv.conversation_id) {
                  // Send automated message with details
                  const autoMsg = `Hi, I'm interested in your service listing: "${provider.title}" (Standard price: ${formatCurrency(provider.price)}).`;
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
                text2: err?.message || 'Could not initiate chat with the provider.',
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
  banner: {
    width: '100%',
    height: 240,
  },
  backBtn: {
    position: 'absolute',
    top: 48,
    left: 16,
    zIndex: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  saveBtn: {
    position: 'absolute',
    top: 48,
    right: 16,
    zIndex: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  content: {
    padding: 20,
    marginTop: -40,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: '#ffffff',
    elevation: 4,
  },
  profileBox: {
    alignItems: 'center',
    marginTop: -40,
  },
  avatar: {
    borderWidth: 4,
    borderColor: '#ffffff',
  },
  profileText: {
    alignItems: 'center',
    marginTop: 12,
  },
  divider: {
    marginVertical: 20,
  },
  sectionHeader: {
    fontWeight: 'bold',
    marginBottom: 12,
  },
  pricingCard: {
    borderRadius: 12,
  },
  pricingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  portfolioImg: {
    width: 150,
    height: 100,
    borderRadius: 12,
    marginRight: 12,
  },
  reviewBox: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  calendarContainer: {
    padding: 8,
    backgroundColor: 'rgba(128,128,128,0.05)',
    borderRadius: 12,
    marginTop: 8,
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  weekLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
    paddingHorizontal: 4,
  },
  weekLabel: {
    width: 32,
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 12,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 4,
  },
  dayCell: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  similarSection: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 24,
  },
  similarCard: {
    marginBottom: 12,
    borderRadius: 12,
    elevation: 1,
  },
  similarCardContent: {
    padding: 12,
  },
  similarCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  similarCardText: {
    flex: 1,
    marginLeft: 12,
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
});
