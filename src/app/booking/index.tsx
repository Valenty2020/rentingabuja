import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Pressable, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  Text,
  Card,
  Chip,
  useTheme,
  ActivityIndicator,
  Button,
  Divider,
  List,
  IconButton,
} from 'react-native-paper';
import LogoPreloader from '@/components/LogoPreloader';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import Toast from 'react-native-toast-message';
import { useAuthStore } from '@/store/authStore';
import {
  useGetServiceBookings,
  useCancelServiceBooking,
  useUpdateServiceBooking,
} from '@/api/services';
import { useGetInspectionBookings, useUpdateInspectionBooking } from '@/api/inspections';

const formatBookingDate = (dateStr: string) => {
  if (!dateStr) return 'N/A';
  try {
    // Handle MySQL datetime format: YYYY-MM-DD HH:MM:SS
    let parsedDate = new Date(dateStr.replace(' ', 'T'));
    if (isNaN(parsedDate.getTime())) {
      parsedDate = new Date(dateStr);
    }
    if (isNaN(parsedDate.getTime())) {
      return dateStr;
    }

    const dayName = parsedDate.toLocaleDateString('en-US', { weekday: 'short' });
    const monthName = parsedDate.toLocaleDateString('en-US', { month: 'short' });
    const day = parsedDate.getDate();
    const year = parsedDate.getFullYear();

    const hasTime = dateStr.includes(':');
    if (hasTime) {
      let hours = parsedDate.getHours();
      const minutes = parsedDate.getMinutes().toString().padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12;
      return `${dayName}, ${monthName} ${day}, ${year} at ${hours}:${minutes} ${ampm}`;
    }

    return `${dayName}, ${monthName} ${day}, ${year}`;
  } catch {
    return dateStr;
  }
};

export default function BookingListScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { referrer } = useLocalSearchParams();
  const { user } = useAuthStore();
  const [filterValue, setFilterValue] = useState<'upcoming' | 'completed' | 'cancelled'>(
    'upcoming',
  );
  const [activeTab, setActiveTab] = useState<'my_bookings' | 'incoming_requests'>('my_bookings');

  // TanStack queries
  const {
    data: serviceBookings,
    isLoading: isLoadingService,
    refetch: refetchService,
  } = useGetServiceBookings();
  const {
    data: inspectionBookings,
    isLoading: isLoadingInspection,
    refetch: refetchInspection,
  } = useGetInspectionBookings();
  const {
    data: ownerInspectionBookings,
    isLoading: isLoadingOwnerInspection,
    refetch: refetchOwnerInspection,
  } = useGetInspectionBookings(undefined, 'owner');

  const cancelServiceBookingMutation = useCancelServiceBooking();
  const updateServiceBookingMutation = useUpdateServiceBooking();
  const updateInspectionBookingMutation = useUpdateInspectionBooking();

  const isPageLoading = isLoadingService || isLoadingInspection || isLoadingOwnerInspection;

  // Map server database records
  const serverBookings = [
    ...(serviceBookings || []).map((sb: any) => {
      const isDeletedListing = sb.service_deleted === 1 || sb.service_deleted === '1';
      return {
        id: Number(sb.id),
        type: 'service' as const,
        title: sb.service_title || 'Service Booking',
        providerName: sb.provider_name || 'Service Provider',
        providerId: Number(sb.provider_id),
        customerId: Number(sb.user_id),
        customerName: sb.customer_name || 'Client',
        bookingDate: formatBookingDate(sb.booking_date),
        status: sb.status === 'pending' ? ('pending_payment' as const) : (sb.status as any),
        totalAmount: Number(sb.total_amount),
        commission: Number(sb.commission),
        details: sb.price_range,
        location: 'Abuja',
        image: sb.provider_image || undefined,
        isOwnerRequest: false,
        isDeletedListing,
        isPastAndUncompleted: false,
      };
    }),
    ...(inspectionBookings || []).map((ib: any) => {
      const firstPropDate = ib.properties && ib.properties[0]?.scheduled_date 
        ? new Date(ib.properties[0].scheduled_date.replace(' ', 'T')) 
        : null;
      const isPast = firstPropDate && firstPropDate < new Date();
      const isPastAndUncompleted = isPast && (ib.status === 'pending' || ib.status === 'paid' || ib.status === 'confirmed');
      const isDeletedListing = ib.properties?.some((p: any) => Number(p.property_deleted) === 1);
      return {
        id: Number(ib.id),
        type: 'inspection' as const,
        title: ib.total_properties === 1 ? 'Property Tour' : 'Multi-Property Tour',
        providerName: 'Agent Segun Alao',
        providerId: 0,
        customerId: Number(ib.user_id),
        customerName: 'Client',
        bookingDate: ib.properties && ib.properties[0]?.scheduled_date 
          ? formatBookingDate(ib.properties[0].scheduled_date) 
          : formatBookingDate(ib.created_at),
        status: ib.status === 'pending' ? ('pending_payment' as const) : (ib.status as any),
        totalAmount: Number(ib.total_amount),
        commission: Number(ib.commission),
        location: 'Abuja',
        image: undefined,
        isOwnerRequest: false,
        isDeletedListing,
        isPastAndUncompleted,
        properties: ib.properties || [],
      };
    }),
    ...(ownerInspectionBookings || []).map((ib: any) => {
      const firstPropDate = ib.properties && ib.properties[0]?.scheduled_date 
        ? new Date(ib.properties[0].scheduled_date.replace(' ', 'T')) 
        : null;
      const isPast = firstPropDate && firstPropDate < new Date();
      const isPastAndUncompleted = isPast && (ib.status === 'pending' || ib.status === 'paid' || ib.status === 'confirmed');
      const isDeletedListing = ib.properties?.some((p: any) => Number(p.property_deleted) === 1);
      return {
        id: Number(ib.id),
        type: 'inspection' as const,
        title: ib.total_properties === 1 ? 'Property Tour' : 'Multi-Property Tour',
        providerName: 'Agent Segun Alao',
        providerId: Number(user?.id),
        customerId: Number(ib.user_id),
        customerName: ib.customer_name || 'Client',
        bookingDate: ib.properties && ib.properties[0]?.scheduled_date 
          ? formatBookingDate(ib.properties[0].scheduled_date) 
          : formatBookingDate(ib.created_at),
        status: ib.status === 'pending' ? ('pending_payment' as const) : (ib.status as any),
        totalAmount: Number(ib.total_amount),
        commission: Number(ib.commission),
        location: 'Abuja',
        image: undefined,
        isOwnerRequest: true,
        isDeletedListing,
        isPastAndUncompleted,
        properties: ib.properties || [],
      };
    }),
  ];

  // Determine if we should show the "Requests" tab
  const hasIncomingBookings = serverBookings.some(
    (b) => (b.type === 'service' && b.providerId === user?.id) || b.isOwnerRequest,
  );
  const showRoleTabs =
    user?.role === 'service_provider' || user?.role === 'agent' || hasIncomingBookings;

  const handleRefresh = async () => {
    refetchService();
    refetchInspection();
    refetchOwnerInspection();
  };

  const handleCancel = (id: number, title: string) => {
    cancelServiceBookingMutation.mutate(
      { id, reason: 'User cancellation' },
      {
        onSuccess: () => {
          Toast.show({
            type: 'info',
            text1: 'Booking Cancelled',
            text2: `Successfully cancelled: ${title}`,
          });
        },
        onError: (err: any) => {
          Toast.show({
            type: 'error',
            text1: 'Cancellation Failed',
            text2: err?.message || 'Failed to cancel booking.',
          });
        },
      },
    );
  };

  const handleAccept = (id: number, title: string) => {
    updateServiceBookingMutation.mutate(
      { id, status: 'confirmed' },
      {
        onSuccess: () => {
          Toast.show({
            type: 'success',
            text1: 'Request Accepted',
            text2: `Booking request for ${title} has been confirmed.`,
          });
        },
        onError: (err: any) => {
          Toast.show({
            type: 'error',
            text1: 'Error',
            text2: err?.message || 'Failed to accept booking request.',
          });
        },
      },
    );
  };

  const handleReject = (id: number, title: string) => {
    updateServiceBookingMutation.mutate(
      { id, status: 'cancelled' },
      {
        onSuccess: () => {
          Toast.show({
            type: 'info',
            text1: 'Request Rejected',
            text2: `Booking request for ${title} has been rejected.`,
          });
        },
        onError: (err: any) => {
          Toast.show({
            type: 'error',
            text1: 'Error',
            text2: err?.message || 'Failed to reject booking request.',
          });
        },
      },
    );
  };

  const handleAcceptInspection = (id: number, title: string) => {
    updateInspectionBookingMutation.mutate(
      { id, status: 'confirmed' },
      {
        onSuccess: () => {
          Toast.show({
            type: 'success',
            text1: 'Inspection Accepted',
            text2: `Inspection request for ${title} has been confirmed.`,
          });
        },
        onError: (err: any) => {
          Toast.show({
            type: 'error',
            text1: 'Error',
            text2: err?.message || 'Failed to accept inspection booking.',
          });
        },
      },
    );
  };

  const handleRejectInspection = (id: number, title: string) => {
    updateInspectionBookingMutation.mutate(
      { id, status: 'rejected' },
      {
        onSuccess: () => {
          Toast.show({
            type: 'info',
            text1: 'Inspection Rejected',
            text2: `Inspection request for ${title} has been rejected.`,
          });
        },
        onError: (err: any) => {
          Toast.show({
            type: 'error',
            text1: 'Error',
            text2: err?.message || 'Failed to reject inspection booking.',
          });
        },
      },
    );
  };

  const getFilteredBookings = () => {
    // 1. Role / Tab Filter
    let tabFiltered = serverBookings;
    if (showRoleTabs) {
      if (activeTab === 'my_bookings') {
        tabFiltered = serverBookings.filter((b) => b.customerId === user?.id && !b.isOwnerRequest);
      } else {
        tabFiltered = serverBookings.filter(
          (b) => (b.type === 'service' && b.providerId === user?.id) || b.isOwnerRequest,
        );
      }
    } else {
      // Default to only my bookings for normal users
      tabFiltered = serverBookings.filter((b) => b.customerId === user?.id && !b.isOwnerRequest);
    }

    // 2. Status Filter
    return tabFiltered.filter((item) => {
      if (filterValue === 'upcoming') {
        return (
          item.status === 'pending_payment' ||
          item.status === 'paid' ||
          item.status === 'confirmed' ||
          item.status === 'quote_requested' ||
          item.status === 'disputed'
        );
      }
      if (filterValue === 'completed') {
        return item.status === 'completed';
      }
      return item.status === 'cancelled' || item.status === 'rejected';
    });
  };

  const getStatusChipConfig = (status: string) => {
    switch (status) {
      case 'pending_payment':
        return { label: 'Pending Action', bg: '#FFF3CD', color: '#856404' };
      case 'paid':
        return { label: 'Paid (Pending Conf)', bg: '#DBEAFE', color: '#1E40AF' };
      case 'quote_requested':
        return { label: 'Quote Requested', bg: '#E0F2FE', color: '#0369A1' };
      case 'confirmed':
        return { label: 'Confirmed', bg: '#D4EDDA', color: '#155724' };
      case 'completed':
        return { label: 'Completed', bg: '#CCE5FF', color: '#004085' };
      case 'cancelled':
        return { label: 'Cancelled', bg: '#F8D7DA', color: '#721C24' };
      case 'rejected':
        return { label: 'Rejected', bg: '#FEE2E2', color: '#B91C1C' };
      case 'disputed':
        return { label: 'Disputed', bg: '#FFEDD5', color: '#C2410C' };
      default:
        return { label: 'Unknown', bg: '#E2E3E5', color: '#383D41' };
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0,
    }).format(value);
  };

  const filteredData = getFilteredBookings();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Transparent Header */}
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
            } else if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/(tabs)/profile');
            }
          }}
          style={{ margin: 0 }}
        />
        <Text variant="titleLarge" style={{ fontWeight: 'bold', marginLeft: 8 }}>
          My Bookings
        </Text>
      </View>

      {/* Role / Tab Selector (if service provider or listing owner) */}
      {showRoleTabs && (
        <View style={styles.roleTabWrapper}>
          <View style={[styles.customSegmentedContainer, { backgroundColor: theme.colors.elevation.level1, borderRadius: 24, padding: 4 }]}>
            <Pressable
              onPress={() => setActiveTab('my_bookings')}
              style={[
                styles.customSegmentedButton,
                {
                  borderRadius: 20,
                  backgroundColor: activeTab === 'my_bookings' ? theme.colors.primary : 'transparent',
                },
              ]}
            >
              <IconButton
                icon="calendar-check"
                size={18}
                iconColor={
                  activeTab === 'my_bookings' ? '#ffffff' : theme.colors.outline
                }
                style={{ margin: 0, marginRight: 6 }}
              />
              <Text
                style={[
                  styles.customSegmentedLabel,
                  activeTab === 'my_bookings'
                    ? { color: '#ffffff', fontWeight: 'bold' }
                    : { color: theme.colors.outline },
                ]}
              >
                My Bookings
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setActiveTab('incoming_requests')}
              style={[
                styles.customSegmentedButton,
                {
                  borderRadius: 20,
                  backgroundColor: activeTab === 'incoming_requests' ? theme.colors.primary : 'transparent',
                },
              ]}
            >
              <IconButton
                icon="clipboard-text-clock"
                size={18}
                iconColor={
                  activeTab === 'incoming_requests' ? '#ffffff' : theme.colors.outline
                }
                style={{ margin: 0, marginRight: 6 }}
              />
              <Text
                style={[
                  styles.customSegmentedLabel,
                  activeTab === 'incoming_requests'
                    ? { color: '#ffffff', fontWeight: 'bold' }
                    : { color: theme.colors.outline },
                ]}
              >
                Requests
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Tabs / Status Custom Buttons */}
      <View style={styles.filterWrapper}>
        <View style={[styles.customSegmentedContainer, { backgroundColor: theme.colors.elevation.level1, borderRadius: 24, padding: 4 }]}>
          <Pressable
            onPress={() => setFilterValue('upcoming')}
            hitSlop={{ top: 10, bottom: 10, left: 5, right: 5 }}
            style={[
              styles.customSegmentedButton,
              {
                borderRadius: 20,
                backgroundColor: filterValue === 'upcoming' ? theme.colors.primary : 'transparent',
              },
            ]}
          >
            <Text
              style={[
                styles.customSegmentedLabel,
                filterValue === 'upcoming'
                  ? { color: '#ffffff', fontWeight: 'bold' }
                  : { color: theme.colors.outline },
              ]}
            >
              Upcoming
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setFilterValue('completed')}
            hitSlop={{ top: 10, bottom: 10, left: 5, right: 5 }}
            style={[
              styles.customSegmentedButton,
              {
                borderRadius: 20,
                backgroundColor: filterValue === 'completed' ? theme.colors.primary : 'transparent',
              },
            ]}
          >
            <Text
              style={[
                styles.customSegmentedLabel,
                filterValue === 'completed'
                  ? { color: '#ffffff', fontWeight: 'bold' }
                  : { color: theme.colors.outline },
              ]}
            >
              Completed
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setFilterValue('cancelled')}
            hitSlop={{ top: 10, bottom: 10, left: 5, right: 5 }}
            style={[
              styles.customSegmentedButton,
              {
                borderRadius: 20,
                backgroundColor: filterValue === 'cancelled' ? theme.colors.primary : 'transparent',
              },
            ]}
          >
            <Text
              style={[
                styles.customSegmentedLabel,
                filterValue === 'cancelled'
                  ? { color: '#ffffff', fontWeight: 'bold' }
                  : { color: theme.colors.outline },
              ]}
            >
              Cancelled
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Bookings List */}
      {isPageLoading ? (
        <View style={styles.loadingContainer}>
          <LogoPreloader size={60} />
          <Text style={{ marginTop: 12, color: theme.colors.outline }}>Loading bookings...</Text>
        </View>
      ) : filteredData.length === 0 ? (
        <View style={styles.emptyContainer}>
          <List.Icon icon="calendar-blank" color={theme.colors.outline} style={styles.emptyIcon} />
          <Text
            variant="titleMedium"
            style={{ color: theme.colors.outline, fontWeight: 'bold', marginTop: 12 }}
          >
            No Bookings Found
          </Text>
          <Text
            variant="bodyMedium"
            style={{
              color: theme.colors.outline,
              marginTop: 4,
              textAlign: 'center',
              paddingHorizontal: 40,
            }}
          >
            {activeTab === 'my_bookings'
              ? `You do not have any ${filterValue} bookings at this moment.`
              : `You do not have any incoming ${filterValue} requests.`}
          </Text>
          {filterValue === 'upcoming' && activeTab === 'my_bookings' && (
            <Button
              mode="contained"
              icon="plus"
              onPress={() => router.push('/(tabs)/services')}
              style={styles.emptyBtn}
            >
              Book a Service
            </Button>
          )}
        </View>
      ) : (
        <FlatList
          data={filteredData}
          keyExtractor={(item) => `${item.type}-${item.id}`}
          contentContainerStyle={styles.listContent}
          refreshing={isPageLoading}
          onRefresh={handleRefresh}
          renderItem={({ item }) => {
            const statusConfig = getStatusChipConfig(item.status);
            const isIncoming = activeTab === 'incoming_requests';

            return (
              <Card
                style={[
                  styles.bookingCard, 
                  { backgroundColor: 'transparent' },
                  (item.isPastAndUncompleted || item.isDeletedListing) && { borderColor: theme.colors.error, borderWidth: 2 }
                ]}
                mode="contained"
                onPress={() => router.push(`/booking/${item.id}?type=${item.type}`)}
              >
                <Card.Content>
                  {item.isDeletedListing && (
                    <Text style={{ color: theme.colors.error, fontSize: 11, fontWeight: 'bold', marginBottom: 6 }}>
                      ⚠️ This listing has been deleted from the system by the owner.
                    </Text>
                  )}
                  {item.isPastAndUncompleted && (
                    <Text style={{ color: theme.colors.error, fontSize: 11, fontWeight: 'bold', marginBottom: 6 }}>
                      ⚠️ Tour date has passed. Click details to reschedule.
                    </Text>
                  )}
                  {/* Card Header: Type Badge & Status */}
                  <View style={styles.cardHeader}>
                    <Chip
                      compact
                      style={{
                        backgroundColor: item.type === 'service' ? '#E3F2FD' : '#E8F5E9',
                      }}
                      textStyle={{
                        color: item.type === 'service' ? '#0D47A1' : '#1B5E20',
                        fontWeight: 'bold',
                        fontSize: 10,
                      }}
                    >
                      {item.type === 'service' ? '🔧 SERVICE' : '🏠 INSPECTION'}
                    </Chip>
                    <Chip
                      compact
                      style={{ backgroundColor: statusConfig.bg }}
                      textStyle={{ color: statusConfig.color, fontWeight: 'bold', fontSize: 10 }}
                    >
                      {statusConfig.label}
                    </Chip>
                  </View>

                  {/* Body Content */}
                  <View style={styles.cardBody}>
                    {item.image ? (
                      <Image source={{ uri: item.image }} style={styles.cardImage} />
                    ) : (
                      <View
                        style={[
                          styles.imagePlaceholder,
                          { backgroundColor: theme.colors.elevation.level3 },
                        ]}
                      >
                        <List.Icon icon="calendar-clock" color={theme.colors.outline} />
                      </View>
                    )}
                    <View style={styles.cardInfo}>
                      <Text variant="titleMedium" style={{ fontWeight: 'bold' }}>
                        {item.title}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                        <Ionicons name="person-outline" size={14} color={theme.colors.primary} style={{ marginRight: 6 }} />
                        <Text variant="bodySmall" style={{ color: theme.colors.outline, flex: 1 }}>
                          {isIncoming
                            ? `Client: ${item.customerName}`
                            : `Provider/Agent: ${item.providerName}`}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                        <Ionicons name="calendar-outline" size={14} color={theme.colors.primary} style={{ marginRight: 6 }} />
                        <Text variant="bodySmall" style={{ color: theme.colors.outline, flex: 1 }}>
                          {item.bookingDate}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                        <Ionicons name="location-outline" size={14} color={theme.colors.primary} style={{ marginRight: 6 }} />
                        <Text variant="bodySmall" style={{ color: theme.colors.outline, flex: 1 }} numberOfLines={1}>
                          {item.location || 'Abuja, FCT'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <Divider style={{ marginVertical: 12 }} />

                  {/* Card Footer: Price & Quick Action */}
                  <View style={styles.cardFooter}>
                    <View>
                      <Text variant="bodySmall" style={{ color: theme.colors.outline }}>
                        {isIncoming ? 'Income' : 'Total Price'}
                      </Text>
                      <Text
                        variant="titleMedium"
                        style={{ fontWeight: 'bold', color: theme.colors.primary }}
                      >
                        {formatCurrency(item.totalAmount)}
                      </Text>
                    </View>

                    <View style={styles.footerActions}>
                      {isIncoming ? (
                        item.type === 'service' ? (
                          (item.status === 'pending_payment' || item.status === 'quote_requested') &&
                          filterValue === 'upcoming' ? (
                            <>
                              <Button
                                mode="outlined"
                                compact
                                onPress={() => handleReject(item.id, item.title)}
                                textColor={theme.colors.error}
                                style={{ borderColor: theme.colors.error, marginRight: 8 }}
                                labelStyle={{ fontSize: 11 }}
                              >
                                Reject
                              </Button>
                              <Button
                                mode="contained"
                                compact
                                onPress={() => handleAccept(item.id, item.title)}
                                labelStyle={{ fontSize: 11 }}
                              >
                                Accept
                              </Button>
                            </>
                          ) : (
                            <Button
                              mode="contained-tonal"
                              compact
                              onPress={() => router.push(`/booking/${item.id}?type=${item.type}`)}
                              labelStyle={{ fontSize: 11 }}
                            >
                              Details
                            </Button>
                          )
                        ) : (
                          // For inspection requests
                          item.status === 'paid' && filterValue === 'upcoming' ? (
                            <>
                              <Button
                                mode="outlined"
                                compact
                                onPress={() => handleRejectInspection(item.id, item.title)}
                                textColor={theme.colors.error}
                                style={{ borderColor: theme.colors.error, marginRight: 8 }}
                                labelStyle={{ fontSize: 11 }}
                              >
                                Reject
                              </Button>
                              <Button
                                mode="contained"
                                compact
                                onPress={() => handleAcceptInspection(item.id, item.title)}
                                labelStyle={{ fontSize: 11 }}
                              >
                                Accept
                              </Button>
                            </>
                          ) : (
                            <Button
                              mode="contained-tonal"
                              compact
                              onPress={() => router.push(`/booking/${item.id}?type=${item.type}`)}
                              labelStyle={{ fontSize: 11 }}
                            >
                              Details
                            </Button>
                          )
                        )
                      ) : (
                        <>
                          {filterValue === 'upcoming' &&
                            (item.status === 'pending_payment' ||
                              item.status === 'quote_requested') && (
                              <Button
                                mode="outlined"
                                compact
                                onPress={() => handleCancel(item.id, item.title)}
                                textColor={theme.colors.error}
                                style={{ borderColor: theme.colors.error, marginRight: 8 }}
                                labelStyle={{ fontSize: 11 }}
                              >
                                Cancel
                              </Button>
                            )}
                          <Button
                            mode="contained-tonal"
                            compact
                            onPress={() => router.push(`/booking/${item.id}?type=${item.type}`)}
                            labelStyle={{ fontSize: 11 }}
                          >
                            {item.status === 'pending_payment' ? 'Pay Now' : 'Details'}
                          </Button>
                        </>
                      )}
                    </View>
                  </View>
                </Card.Content>
              </Card>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  roleTabWrapper: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  filterWrapper: {
    paddingHorizontal: 16,
    marginBottom: 8,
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  bookingCard: {
    borderRadius: 16,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardBody: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardImage: {
    width: 70,
    height: 70,
    borderRadius: 12,
    marginRight: 16,
  },
  imagePlaceholder: {
    width: 70,
    height: 70,
    borderRadius: 12,
    marginRight: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardInfo: {
    flex: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyBtn: {
    marginTop: 24,
    borderRadius: 12,
  },
});
