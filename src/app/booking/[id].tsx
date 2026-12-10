import React, { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useGetInspectionBookingDetails, useUpdateInspectionBooking } from '@/api/inspections';
import {
  useCancelServiceBooking,
  useGetServiceBookingDetails,
  useUpdateServiceBooking,
} from '@/api/services';
import { useAuthStore } from '@/store/authStore';
import { router, useLocalSearchParams } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, View, Platform } from 'react-native';
import {
  Button,
  Card,
  Chip,
  Divider,
  IconButton,
  Text,
  useTheme,
  Portal,
  Modal,
} from 'react-native-paper';
import LogoPreloader from '@/components/LogoPreloader';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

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

// Calendar Helper: Get days in a month grid padded with nulls for first day alignment
const getDaysInMonth = (date: Date) => {
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const numDays = new Date(year, month + 1, 0).getDate();

  const days = [];
  // Pad first day of the week
  for (let i = 0; i < firstDay; i++) {
    days.push(null);
  }
  for (let i = 1; i <= numDays; i++) {
    days.push(new Date(year, month, i));
  }
  return days;
};

export default function BookingDetailScreen() {
  const { id, type } = useLocalSearchParams();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { user, updateUser } = useAuthStore();

  const resolvedType = (type || 'service') as 'service' | 'inspection';

  const { data: serverServiceBooking, isLoading: isLoadingService } = useGetServiceBookingDetails(
    resolvedType === 'service' ? Number(id) : 0,
  );
  const { data: serverInspectionBooking, isLoading: isLoadingInspection } =
    useGetInspectionBookingDetails(resolvedType === 'inspection' ? Number(id) : 0);
  const updateServiceBookingMutation = useUpdateServiceBooking();
  const cancelServiceBookingMutation = useCancelServiceBooking();
  const updateInspectionBookingMutation = useUpdateInspectionBooking();

  const isLoading = resolvedType === 'service' ? isLoadingService : isLoadingInspection;

  const [calendarVisible, setCalendarVisible] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedTime, setSelectedTime] = useState<string>('10:00');
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());

  const timeSlots = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

  let booking: any = null;
  if (resolvedType === 'service' && serverServiceBooking) {
    booking = {
      id: Number(serverServiceBooking.id),
      type: 'service' as const,
      title: serverServiceBooking.service_title || 'Service Booking',
      providerName: serverServiceBooking.provider_name || 'Service Provider',
      providerId: Number(serverServiceBooking.provider_id),
      customerId: Number(serverServiceBooking.user_id),
      customerName: serverServiceBooking.customer_name || 'Client',
      customerPhone: serverServiceBooking.customer_phone || '',
      bookingDate: formatBookingDate(serverServiceBooking.booking_date),
      status:
        serverServiceBooking.status === 'pending' ? 'pending_payment' : serverServiceBooking.status,
      totalAmount: Number(serverServiceBooking.total_amount),
      commission: Number(serverServiceBooking.commission),
      details: serverServiceBooking.price_range,
      location: 'Abuja',
      image: serverServiceBooking.provider_image || undefined,
      isDeletedListing: serverServiceBooking.service_deleted === 1 || serverServiceBooking.service_deleted === '1',
      isPastAndUncompleted: false,
    };
  } else if (resolvedType === 'inspection' && serverInspectionBooking) {
    const firstPropDate = serverInspectionBooking.properties && serverInspectionBooking.properties[0]?.scheduled_date 
      ? new Date(serverInspectionBooking.properties[0].scheduled_date.replace(' ', 'T')) 
      : null;
    const isPast = firstPropDate && firstPropDate < new Date();
    const isPastAndUncompleted = isPast && (serverInspectionBooking.status === 'pending' || serverInspectionBooking.status === 'paid' || serverInspectionBooking.status === 'confirmed');
    const isDeletedListing = serverInspectionBooking.properties?.some((p: any) => Number(p.property_deleted) === 1);

    booking = {
      id: Number(serverInspectionBooking.id),
      type: 'inspection' as const,
      title:
        serverInspectionBooking.total_properties === 1
          ? 'Property Tour'
          : 'Multi-Property Tour',
      providerName: 'Agent Segun Alao',
      customerId: Number(serverInspectionBooking.user_id),
      bookingDate: serverInspectionBooking.properties && serverInspectionBooking.properties[0]?.scheduled_date 
        ? formatBookingDate(serverInspectionBooking.properties[0].scheduled_date) 
        : formatBookingDate(serverInspectionBooking.created_at),
      status:
        serverInspectionBooking.status === 'pending'
          ? 'pending_payment'
          : serverInspectionBooking.status,
      totalAmount: Number(serverInspectionBooking.total_amount),
      commission: Number(serverInspectionBooking.commission),
      location: 'Abuja',
      image: undefined,
      properties: serverInspectionBooking.properties || [],
      isDeletedListing,
      isPastAndUncompleted,
    };
  }

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.colors.background }]}>
        <LogoPreloader size={60} />
      </View>
    );
  }

  if (!booking) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.colors.background }]}>
        <Text variant="titleMedium">Booking not found</Text>
        <Button
          mode="contained"
          onPress={() => router.replace('/booking')}
          style={{ marginTop: 16 }}
        >
          Back to Bookings
        </Button>
      </View>
    );
  }

  // Determine if the current user is the owner of any properties in this inspection tour
  const isPropertyOwner = resolvedType === 'inspection' && booking.properties?.some(
    (p: any) => Number(p.owner_id) === Number(user?.id)
  );

  const isProvider = (booking.type === 'service' && booking.providerId === user?.id) || isPropertyOwner;

  const openRescheduleCalendar = () => {
    const firstProp = booking.properties && booking.properties[0];
    if (firstProp?.scheduled_date) {
      const parsedDate = new Date(firstProp.scheduled_date.replace(' ', 'T'));
      setSelectedDate(parsedDate);
      setCurrentMonth(new Date(parsedDate.getFullYear(), parsedDate.getMonth(), 1));
      const parts = firstProp.scheduled_date.split(' ');
      if (parts[1]) {
        setSelectedTime(parts[1].substring(0, 5));
      }
    } else {
      const defaultDate = new Date();
      setSelectedDate(defaultDate);
      setCurrentMonth(new Date(defaultDate.getFullYear(), defaultDate.getMonth(), 1));
      setSelectedTime('10:00');
    }
    setCalendarVisible(true);
  };

  const handleConfirmReschedule = () => {
    if (selectedDate && booking.properties) {
      const yyyy = selectedDate.getFullYear();
      const mm = String(selectedDate.getMonth() + 1).padStart(2, '0');
      const dd = String(selectedDate.getDate()).padStart(2, '0');
      const formatted = `${yyyy}-${mm}-${dd} ${selectedTime}:00`;

      // Build property dates dictionary for all properties in the tour
      const property_dates: Record<number, string> = {};
      booking.properties.forEach((p: any) => {
        property_dates[p.property_id] = formatted;
      });

      updateInspectionBookingMutation.mutate(
        { id: booking.id, property_dates },
        {
          onSuccess: () => {
            setCalendarVisible(false);
            Toast.show({
              type: 'success',
              text1: 'Tour Rescheduled',
              text2: `Successfully rescheduled inspection tour to ${yyyy}-${mm}-${dd} at ${selectedTime}.`,
            });
          },
          onError: (err: any) => {
            Toast.show({
              type: 'error',
              text1: 'Error',
              text2: err?.message || 'Failed to reschedule inspection tour.',
            });
          },
        }
      );
    }
  };

  const handleWalletPayment = () => {
    if (!user) {
      Toast.show({
        type: 'error',
        text1: 'Authentication Required',
        text2: 'Please sign in to make wallet payments.',
      });
      return;
    }

    if (user.wallet_balance < booking.totalAmount) {
      Toast.show({
        type: 'error',
        text1: 'Insufficient Funds',
        text2: `You need ${formatCurrency(booking.totalAmount)} but only have ${formatCurrency(user.wallet_balance)}.`,
      });
      return;
    }

    const mutation =
      booking.type === 'service' ? updateServiceBookingMutation : updateInspectionBookingMutation;
    mutation.mutate(
      { id: booking.id, status: booking.type === 'inspection' ? 'paid' : 'confirmed' },
      {
        onSuccess: () => {
          const remainingBalance = user.wallet_balance - booking.totalAmount;
          updateUser({ wallet_balance: remainingBalance });

          Toast.show({
            type: 'success',
            text1: 'Payment Successful',
            text2: `${booking.title} has been paid successfully from your wallet.`,
          });
          router.replace('/booking');
        },
        onError: (err: any) => {
          Toast.show({
            type: 'error',
            text1: 'Payment Failed',
            text2: err?.message || 'Failed to update booking status.',
          });
        },
      },
    );
  };

  const handleCancelBooking = () => {
    if (booking.type === 'service') {
      cancelServiceBookingMutation.mutate(
        { id: booking.id, reason: 'User cancellation' },
        {
          onSuccess: () => {
            Toast.show({
              type: 'info',
              text1: 'Booking Cancelled',
              text2: 'The booking has been successfully cancelled.',
            });
            router.replace('/booking');
          },
          onError: (err: any) => {
            Toast.show({
              type: 'error',
              text1: 'Error',
              text2: err?.message || 'Failed to cancel booking.',
            });
          },
        },
      );
    } else {
      updateInspectionBookingMutation.mutate(
        { id: booking.id, status: 'cancelled' },
        {
          onSuccess: () => {
            Toast.show({
              type: 'info',
              text1: 'Booking Cancelled',
              text2: 'The booking has been successfully cancelled.',
            });
            router.replace('/booking');
          },
          onError: (err: any) => {
            Toast.show({
              type: 'error',
              text1: 'Error',
              text2: err?.message || 'Failed to cancel booking.',
            });
          },
        },
      );
    }
  };

  const handleAcceptBooking = () => {
    if (booking.type === 'service') {
      updateServiceBookingMutation.mutate(
        { id: booking.id, status: 'confirmed' },
        {
          onSuccess: () => {
            Toast.show({
              type: 'success',
              text1: 'Booking Accepted',
              text2: 'The booking request has been confirmed.',
            });
            router.replace('/booking');
          },
          onError: (err: any) => {
            Toast.show({
              type: 'error',
              text1: 'Error',
              text2: err?.message || 'Failed to accept booking.',
            });
          },
        },
      );
    } else {
      updateInspectionBookingMutation.mutate(
        { id: booking.id, status: 'confirmed' },
        {
          onSuccess: () => {
            Toast.show({
              type: 'success',
              text1: 'Inspection Accepted',
              text2: 'The inspection request has been confirmed.',
            });
            router.replace('/booking');
          },
          onError: (err: any) => {
            Toast.show({
              type: 'error',
              text1: 'Error',
              text2: err?.message || 'Failed to accept inspection.',
            });
          },
        },
      );
    }
  };

  const handleRejectBooking = () => {
    if (booking.type === 'service') {
      updateServiceBookingMutation.mutate(
        { id: booking.id, status: 'cancelled' },
        {
          onSuccess: () => {
            Toast.show({
              type: 'info',
              text1: 'Booking Rejected',
              text2: 'The booking request has been rejected.',
            });
            router.replace('/booking');
          },
          onError: (err: any) => {
            Toast.show({
              type: 'error',
              text1: 'Error',
              text2: err?.message || 'Failed to reject booking.',
            });
          },
        },
      );
    } else {
      updateInspectionBookingMutation.mutate(
        { id: booking.id, status: 'rejected' },
        {
          onSuccess: () => {
            Toast.show({
              type: 'info',
              text1: 'Inspection Rejected',
              text2: 'The inspection request has been rejected.',
            });
            router.replace('/booking');
          },
          onError: (err: any) => {
            Toast.show({
              type: 'error',
              text1: 'Error',
              text2: err?.message || 'Failed to reject inspection.',
            });
          },
        },
      );
    }
  };

  const handleCompleteInspection = () => {
    updateInspectionBookingMutation.mutate(
      { id: booking.id, status: 'completed' },
      {
        onSuccess: () => {
          Toast.show({
            type: 'success',
            text1: 'Inspection Completed',
            text2: 'The inspection has been marked as completed.',
          });
          router.replace('/booking');
        },
        onError: (err: any) => {
          Toast.show({
            type: 'error',
            text1: 'Error',
            text2: err?.message || 'Failed to complete inspection.',
          });
        },
      },
    );
  };

  const handleDisputeInspection = () => {
    updateInspectionBookingMutation.mutate(
      { id: booking.id, status: 'disputed' },
      {
        onSuccess: () => {
          Toast.show({
            type: 'warning',
            text1: 'Dispute Raised',
            text2: 'You have raised a dispute. Support will reach out.',
          });
          router.replace('/booking');
        },
        onError: (err: any) => {
          Toast.show({
            type: 'error',
            text1: 'Error',
            text2: err?.message || 'Failed to raise dispute.',
          });
        },
      },
    );
  };

  const handleGatewayPayment = () => {
    Toast.show({
      type: 'info',
      text1: 'Payment Gateway',
      text2: 'Initializing secure Paystack / Flutterwave checkout...',
    });
  };

  const getStatusChipConfig = (status: string) => {
    switch (status) {
      case 'pending_payment':
        return { label: 'Pending Payment', bg: '#FFF3CD', color: '#856404' };
      case 'paid':
        return { label: 'Paid (Pending Conf)', bg: '#DBEAFE', color: '#1E40AF' };
      case 'quote_requested':
        return { label: 'Quote Requested', bg: '#E0F2FE', color: '#0369A1' };
      case 'confirmed':
        return { label: 'Confirmed & Paid', bg: '#D4EDDA', color: '#155724' };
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

  const statusConfig = getStatusChipConfig(booking.status);

  const renderCalendar = () => {
    const days = getDaysInMonth(currentMonth);
    const weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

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
            const isPast = day < today;

            return (
              <Pressable
                key={day.toISOString()}
                onPress={() => !isPast && setSelectedDate(day)}
                disabled={isPast}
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
                    color: isPast
                      ? theme.colors.outlineVariant
                      : isSelected
                        ? '#ffffff'
                        : isToday
                          ? theme.colors.primary
                          : theme.colors.onSurface,
                    fontWeight: isSelected || isToday ? 'bold' : 'normal',
                    textDecorationLine: isPast ? 'line-through' : 'none',
                  }}
                >
                  {day.getDate()}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text variant="titleSmall" style={{ fontWeight: 'bold', marginTop: 16, marginBottom: 8 }}>
          Select Inspection Time
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexDirection: 'row', marginBottom: 8 }}>
          {timeSlots.map((slot) => {
            const isTimeSelected = selectedTime === slot;
            return (
              <Pressable
                key={slot}
                onPress={() => setSelectedTime(slot)}
                style={[
                  {
                    paddingHorizontal: 16,
                    paddingVertical: 8,
                    borderRadius: 20,
                    marginRight: 8,
                    borderWidth: 1,
                    borderColor: theme.colors.outlineVariant,
                  },
                  isTimeSelected && { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                ]}
              >
                <Text style={isTimeSelected ? { color: '#FFF', fontWeight: 'bold' } : { color: theme.colors.onSurface }}>
                  {slot}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    );
  };

  const showRedBorder = booking.isPastAndUncompleted || booking.isDeletedListing;

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/booking');
            }
          }}
          style={[styles.backBtn, { backgroundColor: theme.colors.elevation.level2 }]}
        >
          <Text style={{ color: theme.colors.primary, fontSize: 24, fontWeight: 'bold' }}>‹</Text>
        </Pressable>
        <Text
          variant="headlineSmall"
          style={{ fontWeight: 'bold', flex: 1, textAlign: 'center', marginRight: 40 }}
        >
          {isProvider ? 'Request Details' : 'Booking Details'}
        </Text>
      </View>

      <View style={styles.content}>
        {/* Status Card */}
        <Card style={[
          styles.statusCard, 
          { backgroundColor: theme.colors.elevation.level2 },
          showRedBorder && { borderColor: theme.colors.error, borderWidth: 2 }
        ]}>
          <Card.Content style={styles.statusContent}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text variant="bodyLarge" style={{ color: theme.colors.outline }}>
                Booking ID: #{booking.id}
              </Text>
              <Text variant="titleMedium" style={{ fontWeight: 'bold', marginTop: 4 }}>
                {booking.title}
              </Text>
            </View>
            <Chip
              style={{ backgroundColor: statusConfig.bg }}
              textStyle={{ color: statusConfig.color, fontWeight: 'bold' }}
            >
              {statusConfig.label}
            </Chip>
          </Card.Content>
        </Card>

        {/* Warning card for past due / deleted bookings */}
        {showRedBorder && (
          <Card style={[styles.statusCard, { borderColor: theme.colors.error, borderWidth: 2, backgroundColor: '#FEF2F2', marginBottom: 24 }]}>
            <Card.Content>
              {booking.isDeletedListing && (
                <Text style={{ color: theme.colors.error, fontWeight: 'bold', fontSize: 14 }}>
                  ⚠️ Listing Deleted
                </Text>
              )}
              {booking.isDeletedListing && (
                <Text style={{ color: '#7F1D1D', fontSize: 12, marginTop: 4 }}>
                  This booking contains properties or services that have been deleted from the system by their owner. You cannot proceed further with this booking.
                </Text>
              )}
              {!booking.isDeletedListing && booking.isPastAndUncompleted && (
                <>
                  <Text style={{ color: theme.colors.error, fontWeight: 'bold', fontSize: 14 }}>
                    ⚠️ Tour Date Has Passed
                  </Text>
                  <Text style={{ color: '#7F1D1D', fontSize: 12, marginTop: 4, marginBottom: 12 }}>
                    The scheduled date for this inspection tour has passed but it is still uncompleted. Please reschedule.
                  </Text>
                  {!isProvider && (
                    <Button
                      mode="contained"
                      icon="calendar-sync"
                      onPress={openRescheduleCalendar}
                      style={{ backgroundColor: theme.colors.error }}
                    >
                      Reschedule Tour Now
                    </Button>
                  )}
                </>
              )}
            </Card.Content>
          </Card>
        )}

        {/* Custom Trail / Stage System for Property Inspection */}
        {booking.type === 'inspection' && (
          <View style={styles.trailContainer}>
            <Text variant="titleMedium" style={styles.sectionHeader}>Inspection Tour Progress</Text>
            <Card style={[styles.infoCard, { backgroundColor: theme.colors.elevation.level1 }]}>
              <Card.Content style={{ paddingVertical: 16 }}>
                <View style={styles.stepperWrapper}>
                  {/* Step 1: Booked */}
                  <View style={styles.stepItem}>
                    <View style={[styles.stepCircle, styles.stepCompleted]}>
                      <Text style={styles.stepCheck}>✓</Text>
                    </View>
                    <Text style={[styles.stepLabel, { color: theme.colors.onSurface }]}>Booked</Text>
                  </View>
                  <View style={[styles.stepLine, (booking.status === 'paid' || booking.status === 'confirmed' || booking.status === 'completed' || booking.status === 'disputed') && styles.stepLineCompleted]} />

                  {/* Step 2: Paid */}
                  <View style={styles.stepItem}>
                    <View style={[styles.stepCircle, (booking.status === 'paid' || booking.status === 'confirmed' || booking.status === 'completed' || booking.status === 'disputed') ? styles.stepCompleted : styles.stepPending]}>
                      {(booking.status === 'paid' || booking.status === 'confirmed' || booking.status === 'completed' || booking.status === 'disputed') ? <Text style={styles.stepCheck}>✓</Text> : <Text style={styles.stepNum}>2</Text>}
                    </View>
                    <Text style={[styles.stepLabel, (booking.status === 'paid' || booking.status === 'confirmed' || booking.status === 'completed' || booking.status === 'disputed') ? { color: theme.colors.onSurface } : { color: theme.colors.outline }]}>Paid</Text>
                  </View>
                  <View style={[styles.stepLine, (booking.status === 'confirmed' || booking.status === 'completed' || booking.status === 'disputed') && styles.stepLineCompleted]} />

                  {/* Step 3: Accepted */}
                  <View style={styles.stepItem}>
                    <View style={[
                      styles.stepCircle, 
                      (booking.status === 'confirmed' || booking.status === 'completed' || booking.status === 'disputed') ? styles.stepCompleted : (booking.status === 'rejected' ? styles.stepFailed : styles.stepPending)
                    ]}>
                      {booking.status === 'rejected' ? <Text style={styles.stepCheck}>✗</Text> : ((booking.status === 'confirmed' || booking.status === 'completed' || booking.status === 'disputed') ? <Text style={styles.stepCheck}>✓</Text> : <Text style={styles.stepNum}>3</Text>)}
                    </View>
                    <Text style={[styles.stepLabel, (booking.status === 'confirmed' || booking.status === 'completed' || booking.status === 'disputed') ? { color: theme.colors.onSurface } : { color: theme.colors.outline }]}>
                      {booking.status === 'rejected' ? 'Rejected' : 'Accepted'}
                    </Text>
                  </View>
                  <View style={[styles.stepLine, (booking.status === 'completed' || booking.status === 'disputed') && styles.stepLineCompleted]} />

                  {/* Step 4: Completed */}
                  <View style={styles.stepItem}>
                    <View style={[
                      styles.stepCircle, 
                      booking.status === 'completed' ? styles.stepCompleted : (booking.status === 'disputed' ? styles.stepDisputed : styles.stepPending)
                    ]}>
                      {booking.status === 'disputed' ? <Text style={styles.stepCheck}>⚠️</Text> : (booking.status === 'completed' ? <Text style={styles.stepCheck}>✓</Text> : <Text style={styles.stepNum}>4</Text>)}
                    </View>
                    <Text style={[styles.stepLabel, booking.status === 'completed' ? { color: theme.colors.onSurface } : (booking.status === 'disputed' ? { color: theme.colors.error } : { color: theme.colors.outline })]}>
                      {booking.status === 'disputed' ? 'Disputed' : 'Completed'}
                    </Text>
                  </View>
                </View>

                {booking.status === 'disputed' && (
                  <View style={[styles.disputeBanner, { backgroundColor: '#FFF7ED', borderColor: '#FED7AA' }]}>
                    <Text style={{ color: '#C2410C', fontWeight: 'bold', fontSize: 13 }}>⚠️ Dispute Raised</Text>
                    <Text style={{ color: '#7C2D12', fontSize: 12, marginTop: 4 }}>
                      The booker has raised a dispute regarding this inspection. Our support team is currently reviewing it and will contact both parties shortly.
                    </Text>
                  </View>
                )}
              </Card.Content>
            </Card>
          </View>
        )}

        {/* Detailed specs matching SQL */}
        <Text variant="titleMedium" style={styles.sectionHeader}>
          Details & Information
        </Text>
        <Card style={[styles.infoCard, { backgroundColor: theme.colors.elevation.level1 }]}>
          <Card.Content>
            {booking.image ? (
              <Image source={{ uri: booking.image }} style={styles.detailImage} />
            ) : (
              <View
                style={[
                  styles.detailImage,
                  {
                    backgroundColor: theme.colors.elevation.level2,
                    justifyContent: 'center',
                    alignItems: 'center',
                  },
                ]}
              >
                <IconButton
                  icon={booking.type === 'service' ? 'tools' : 'calendar-multiselect'}
                  size={48}
                  iconColor={theme.colors.outline}
                />
              </View>
            )}
            <DetailRow
              label="Type"
              value={
                booking.type === 'service' ? 'SuperApp Home Service' : 'Property Inspection Tour'
              }
              theme={theme}
            />
            {isProvider ? (
              <>
                <DetailRow label="Client Name" value={booking.customerName} theme={theme} />
                {booking.customerPhone ? (
                  <DetailRow label="Client Phone" value={booking.customerPhone} theme={theme} />
                ) : null}
              </>
            ) : (
              <DetailRow
                label={
                  booking.type === 'service' ? 'Service Provider' : 'Assigned Real Estate Agent'
                }
                value={booking.providerName}
                theme={theme}
              />
            )}
            <DetailRow label="Schedule Date" value={booking.bookingDate} theme={theme} />
            <DetailRow label="Location" value={booking.location || 'Abuja, FCT'} theme={theme} />
            {booking.details && (
              <View style={{ marginTop: 12 }}>
                <Text style={{ color: theme.colors.outline, fontSize: 13 }}>Items / Specifics</Text>
                <Text style={{ color: theme.colors.onSurface, marginTop: 4, lineHeight: 18 }}>
                  {booking.details}
                </Text>
              </View>
            )}
          </Card.Content>
        </Card>

        {booking.type === 'inspection' && booking.properties && booking.properties.length > 0 && (
          <>
            <Text variant="titleMedium" style={styles.sectionHeader}>
              Properties to Inspect
            </Text>
            {booking.properties.map((p: any) => {
              const isDeleted = Number(p.property_deleted) === 1;
              return (
                <Card 
                  key={p.id} 
                  style={[
                    styles.infoCard, 
                    { backgroundColor: theme.colors.elevation.level1, marginBottom: 8 },
                    isDeleted && { borderColor: theme.colors.error, borderWidth: 1.5 }
                  ]}
                >
                  <Card.Content>
                    {isDeleted && (
                      <Text style={{ color: theme.colors.error, fontSize: 11, fontWeight: 'bold', marginBottom: 4 }}>
                        ⚠️ This property has been deleted by the owner.
                      </Text>
                    )}
                    <Text style={{ fontWeight: 'bold' }}>{p.title}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                      <Ionicons name="location-outline" size={14} color={theme.colors.primary} style={{ marginRight: 6 }} />
                      <Text style={{ color: theme.colors.outline, fontSize: 12, flex: 1 }}>{p.address}</Text>
                    </View>
                    {p.scheduled_date && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                        <Ionicons name="calendar-outline" size={14} color={theme.colors.primary} style={{ marginRight: 6 }} />
                        <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: 'bold', flex: 1 }}>
                          Scheduled: {formatBookingDate(p.scheduled_date)}
                        </Text>
                      </View>
                    )}
                    <Text style={{ color: theme.colors.primary, fontWeight: 'bold', marginTop: 4 }}>
                      {formatCurrency(Number(p.price))}
                    </Text>
                  </Card.Content>
                </Card>
              );
            })}
          </>
        )}

        <Divider style={styles.divider} />

        {/* Pricing specs and commission details matching SQL */}
        <Text variant="titleMedium" style={styles.sectionHeader}>
          Transaction Summary
        </Text>
        <Card style={[styles.infoCard, { backgroundColor: theme.colors.elevation.level1 }]}>
          <Card.Content>
            <DetailRow
              label="Base Fee"
              value={formatCurrency(booking.totalAmount - booking.commission)}
              theme={theme}
            />
            <DetailRow
              label="Platform Commission (20%)"
              value={formatCurrency(booking.commission)}
              theme={theme}
            />
            <Divider style={{ marginVertical: 12, backgroundColor: theme.colors.outlineVariant }} />
            <DetailRow
              label="Total Amount Due"
              value={formatCurrency(booking.totalAmount)}
              valueStyle={{ fontWeight: 'bold', color: theme.colors.primary, fontSize: 18 }}
              theme={theme}
            />
          </Card.Content>
        </Card>

        {/* Wallet Balance Status info if pending payment */}
        {booking.status === 'pending_payment' && user && !isProvider && (
          <View
            style={[styles.walletStatusBox, { backgroundColor: theme.colors.secondaryContainer }]}
          >
            <Text
              style={{
                color: theme.colors.onSecondaryContainer,
                fontSize: 13,
                textAlign: 'center',
              }}
            >
              💳 Your Wallet Balance: **{formatCurrency(user.wallet_balance)}**
            </Text>
          </View>
        )}

        {/* Primary actions */}
        <View style={styles.actions}>
          {isProvider ? (
            booking.type === 'service' ? (
              booking.status === 'pending_payment' || booking.status === 'quote_requested' ? (
                <>
                  <Button
                    mode="contained"
                    icon="check"
                    onPress={handleAcceptBooking}
                    style={styles.paymentBtn}
                  >
                    {booking.status === 'quote_requested'
                      ? 'Accept Quote Request'
                      : 'Accept Booking Request'}
                  </Button>
                  <Button
                    mode="outlined"
                    icon="close"
                    onPress={handleRejectBooking}
                    textColor={theme.colors.error}
                    style={[styles.paymentBtn, { marginTop: 12, borderColor: theme.colors.error }]}
                  >
                    {booking.status === 'quote_requested'
                      ? 'Reject Quote Request'
                      : 'Reject Booking Request'}
                  </Button>
                </>
              ) : (
                <Button
                  mode="contained"
                  icon="calendar-blank"
                  onPress={() => router.push('/booking')}
                  style={{ marginTop: 12 }}
                >
                  Return to Requests List
                </Button>
              )
            ) : (
              // Actions for Property Owner / Lister
              booking.status === 'paid' ? (
                <>
                  <Button
                    mode="contained"
                    icon="check"
                    onPress={handleAcceptBooking}
                    style={styles.paymentBtn}
                    disabled={booking.isDeletedListing}
                  >
                    Accept Inspection
                  </Button>
                  <Button
                    mode="outlined"
                    icon="close"
                    onPress={handleRejectBooking}
                    textColor={theme.colors.error}
                    style={[styles.paymentBtn, { marginTop: 12, borderColor: theme.colors.error }]}
                  >
                    Reject Inspection
                  </Button>
                </>
              ) : booking.status === 'confirmed' ? (
                <Button
                  mode="contained"
                  icon="checkbox-marked-circle-outline"
                  onPress={handleCompleteInspection}
                  style={styles.paymentBtn}
                  disabled={booking.isDeletedListing}
                >
                  Mark as Completed
                </Button>
              ) : (
                <Button
                  mode="contained"
                  icon="calendar-blank"
                  onPress={() => router.push('/booking')}
                  style={{ marginTop: 12 }}
                >
                  Return to Requests List
                </Button>
              )
            )
          ) : booking.status === 'pending_payment' ? (
            <>
              <Button
                mode="contained"
                icon="wallet"
                onPress={handleWalletPayment}
                style={styles.paymentBtn}
                disabled={booking.isDeletedListing}
              >
                Pay with Wallet Balance
              </Button>
              <Button
                mode="outlined"
                icon="credit-card-outline"
                onPress={handleGatewayPayment}
                style={[styles.paymentBtn, { marginTop: 12 }]}
                disabled={booking.isDeletedListing}
              >
                Pay with Paystack / Flutterwave
              </Button>
              <Button
                mode="text"
                onPress={handleCancelBooking}
                textColor={theme.colors.error}
                style={{ marginTop: 8 }}
              >
                Cancel Booking Request
              </Button>
            </>
          ) : booking.status === 'quote_requested' ? (
            <>
              <View style={{ marginBottom: 16, alignItems: 'center' }}>
                <Text
                  style={{ color: theme.colors.outline, textAlign: 'center', fontStyle: 'italic' }}
                >
                  Waiting for the provider to review and provide a custom quote/price estimate.
                </Text>
              </View>
              <Button
                mode="outlined"
                icon="close"
                onPress={handleCancelBooking}
                textColor={theme.colors.error}
                style={{ borderColor: theme.colors.error }}
              >
                Cancel Quote Request
              </Button>
              <Button
                mode="contained"
                icon="calendar-blank"
                onPress={() => router.push('/booking')}
                style={{ marginTop: 12 }}
              >
                Return to Bookings List
              </Button>
            </>
          ) : (
            <>
              {booking.status === 'confirmed' && (
                <Button
                  mode="outlined"
                  icon="close"
                  onPress={handleCancelBooking}
                  textColor={theme.colors.error}
                  style={{ borderColor: theme.colors.error }}
                >
                  Cancel Confirmed Booking
                </Button>
              )}
              {booking.type === 'inspection' && !booking.isDeletedListing && (booking.status === 'confirmed' || booking.status === 'completed') && (
                <Button
                  mode="contained"
                  icon="alert-circle-outline"
                  onPress={handleDisputeInspection}
                  style={[styles.paymentBtn, { marginTop: 12, backgroundColor: theme.colors.error }]}
                  textColor="#FFF"
                >
                  Raise Dispute
                </Button>
              )}
              {booking.type === 'inspection' && booking.isPastAndUncompleted && !booking.isDeletedListing && (
                <Button
                  mode="contained"
                  icon="calendar-sync"
                  onPress={openRescheduleCalendar}
                  style={[styles.paymentBtn, { marginTop: 12, backgroundColor: '#F59E0B' }]}
                >
                  Reschedule Tour
                </Button>
              )}
              <Button
                mode="contained"
                icon="calendar-blank"
                onPress={() => router.push('/booking')}
                style={{ marginTop: 12 }}
              >
                Return to Bookings List
              </Button>
            </>
          )}
        </View>
      </View>
      <View style={{ height: Math.max(40, insets.bottom) }} />

      {/* Reschedule Date Picker Modal */}
      <Portal>
        <Modal
          visible={calendarVisible}
          onDismiss={() => {
            setCalendarVisible(false);
          }}
          contentContainerStyle={[styles.modal, { backgroundColor: theme.colors.elevation.level3 }]}
        >
          <Text variant="titleLarge" style={{ fontWeight: 'bold', marginBottom: 4 }}>
            Reschedule Inspection Tour
          </Text>
          <Text variant="bodySmall" style={{ color: theme.colors.outline, marginBottom: 16 }}>
            Select a new date and time for your inspection tour:
          </Text>

          {renderCalendar()}

          <View style={styles.modalActions}>
            <Button
              onPress={() => {
                setCalendarVisible(false);
              }}
              style={{ marginRight: 8 }}
            >
              Cancel
            </Button>
            <Button
              mode="contained"
              onPress={handleConfirmReschedule}
            >
              Confirm Reschedule
            </Button>
          </View>
        </Modal>
      </Portal>
    </ScrollView>
  );
}

function DetailRow({
  label,
  value,
  valueStyle,
  theme,
}: {
  label: string;
  value: string;
  valueStyle?: any;
  theme: any;
}) {
  return (
    <View style={styles.detailRow}>
      <Text style={{ color: theme.colors.outline, flex: 1, minWidth: 100 }}>{label}</Text>
      <Text
        style={[
          { color: theme.colors.onSurface, fontWeight: 'bold', textAlign: 'right', flexShrink: 1 },
          valueStyle,
        ]}
        numberOfLines={2}
      >
        {value}
      </Text>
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
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: 16,
  },
  statusCard: {
    marginBottom: 24,
    borderRadius: 12,
  },
  statusContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionHeader: {
    fontWeight: 'bold',
    marginBottom: 12,
  },
  infoCard: {
    borderRadius: 12,
    marginBottom: 16,
  },
  detailImage: {
    width: '100%',
    height: 150,
    borderRadius: 12,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 8,
    flexWrap: 'wrap',
  },
  divider: {
    marginVertical: 16,
  },
  walletStatusBox: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    alignItems: 'center',
  },
  actions: {
    marginTop: 16,
  },
  paymentBtn: {
    borderRadius: 12,
    paddingVertical: 6,
  },
  trailContainer: {
    marginBottom: 20,
  },
  stepperWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  stepItem: {
    alignItems: 'center',
    width: 60,
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  stepCompleted: {
    backgroundColor: '#10B981',
  },
  stepPending: {
    backgroundColor: '#E5E7EB',
  },
  stepFailed: {
    backgroundColor: '#EF4444',
  },
  stepDisputed: {
    backgroundColor: '#F97316',
  },
  stepCheck: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  stepNum: {
    color: '#9CA3AF',
    fontWeight: 'bold',
    fontSize: 12,
  },
  stepLabel: {
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: '#E5E7EB',
    marginTop: -18,
  },
  stepLineCompleted: {
    backgroundColor: '#10B981',
  },
  disputeBanner: {
    marginTop: 16,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  modal: {
    padding: 20,
    margin: 20,
    borderRadius: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 16,
  },
  calendarContainer: {
    padding: 8,
    backgroundColor: 'rgba(128,128,128,0.05)',
    borderRadius: 12,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
    marginBottom: 8,
  },
  weekLabels: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 8,
  },
  weekLabel: {
    width: 35,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
  },
  dayCell: {
    width: 35,
    height: 35,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 2,
  },
});
