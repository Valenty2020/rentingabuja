import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Image, Pressable, Platform } from 'react-native';
import {
  Text,
  Button,
  Card,
  useTheme,
  Divider,
  Portal,
  Modal,
  IconButton,
} from 'react-native-paper';
import { router } from 'expo-router';
import Toast from 'react-native-toast-message';

import { useCreateInspectionBooking } from '@/api/inspections';
import { useInspectionCartStore } from '@/store/inspectionCartStore';
import { useAuthStore } from '@/store/authStore';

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

// Date Formatters
const formatDbDate = (date: Date) => {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} 14:00:00`;
};

const formatDisplayDateString = (dateStr: string | undefined) => {
  if (!dateStr) return 'Not scheduled yet';
  try {
    const date = new Date(dateStr.replace(' ', 'T'));
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }) + ' at ' + date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return dateStr;
  }
};

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(value);
};

export default function InspectionBookingScreen() {
  const theme = useTheme();
  const { user } = useAuthStore();
  const { items, removeItem, updateScheduleDate, clearCart } = useInspectionCartStore();
  const createInspectionBookingMutation = useCreateInspectionBooking();

  const [loading, setLoading] = useState(false);
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [activePropertyId, setActivePropertyId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());

  const [selectedTime, setSelectedTime] = useState<string>('10:00');

  const count = items.length;

  // Pricing Engine logic based on specifications:
  // - ₦15,000 for the first 2 properties (flat bundle)
  // - ₦5,000 for each extra property
  const calculateTotalFee = (propertyCount: number) => {
    if (propertyCount === 0) return 0;
    if (propertyCount <= 2) return 15000;
    return 15000 + (propertyCount - 2) * 5000;
  };

  const totalFee = calculateTotalFee(count);
  const individualCost = count * 15000;
  const savings = individualCost - totalFee;
  const commission = (totalFee * 20) / 100; // Platform Commission (20%)

  const allPropertiesScheduled = items.every((i) => !!i.scheduleDate);

  const openCalendarForProperty = (propertyId: number) => {
    setActivePropertyId(propertyId);
    const item = items.find((i) => i.id === propertyId);
    if (item?.scheduleDate) {
      const parsedDate = new Date(item.scheduleDate.replace(' ', 'T'));
      setSelectedDate(parsedDate);
      setCurrentMonth(new Date(parsedDate.getFullYear(), parsedDate.getMonth(), 1));
      const parts = item.scheduleDate.split(' ');
      if (parts[1]) {
        setSelectedTime(parts[1].substring(0, 5));
      } else {
        setSelectedTime('10:00');
      }
    } else {
      const defaultDate = new Date();
      setSelectedDate(defaultDate);
      setCurrentMonth(new Date(defaultDate.getFullYear(), defaultDate.getMonth(), 1));
      setSelectedTime('10:00');
    }
    setCalendarVisible(true);
  };

  const handleSaveDateTime = () => {
    if (activePropertyId !== null && selectedDate) {
      const yyyy = selectedDate.getFullYear();
      const mm = String(selectedDate.getMonth() + 1).padStart(2, '0');
      const dd = String(selectedDate.getDate()).padStart(2, '0');
      const formatted = `${yyyy}-${mm}-${dd} ${selectedTime}:00`;
      updateScheduleDate(activePropertyId, formatted);
      setCalendarVisible(false);
      setActivePropertyId(null);
    }
  };

  const handleBookInspection = () => {
    if (!user) {
      Toast.show({
        type: 'info',
        text1: 'Login Required',
        text2: 'Please log in to schedule your inspection tour.',
      });
      router.push('/(auth)/login');
      return;
    }

    if (count === 0) {
      Toast.show({
        type: 'error',
        text1: 'Empty Briefcase',
        text2: 'Please add at least 1 property to your briefcase first.',
      });
      return;
    }

    if (!allPropertiesScheduled) {
      Toast.show({
        type: 'error',
        text1: 'Scheduling Incomplete',
        text2: 'Please pick an inspection date for every property.',
      });
      return;
    }

    setLoading(true);

    const propertyIds = items.map((i) => i.id);
    const propertyDates: Record<number, string> = {};
    items.forEach((i) => {
      if (i.scheduleDate) {
        propertyDates[i.id] = i.scheduleDate;
      }
    });

    createInspectionBookingMutation.mutate(
      {
        property_ids: propertyIds,
        total_amount: totalFee,
        property_dates: propertyDates,
      },
      {
        onSuccess: (result) => {
          setLoading(false);
          const serverId =
            result && result.booking_id
              ? Number(result.booking_id)
              : result && result.inspection_id
                ? Number(result.inspection_id)
                : null;
          if (serverId) {
            clearCart();
            Toast.show({
              type: 'success',
              text1: 'Inspection Tour Booked!',
              text2: `Successfully scheduled tour for ${count} properties.`,
            });
            router.replace(`/booking/${serverId}?type=inspection`);
          } else {
            Toast.show({
              type: 'error',
              text1: 'Booking Error',
              text2: 'Server response missing booking ID.',
            });
          }
        },
        onError: (err: any) => {
          setLoading(false);
          Toast.show({
            type: 'error',
            text1: 'Booking Failed',
            text2: err?.message || 'Failed to request inspection booking. Please try again.',
          });
        },
      },
    );
  };

  const renderCalendar = () => {
    const days = getDaysInMonth(currentMonth);
    const weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const timeSlots = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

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

  const activeProperty = items.find((i) => i.id === activePropertyId);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Top App Header */}
      <View style={styles.header}>
        <View style={[styles.backWrapper, { backgroundColor: theme.colors.elevation.level2 }]}>
          <Button
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace('/(tabs)');
              }
            }}
            style={styles.backBtnInner}
            labelStyle={{ fontSize: 20 }}
          >
            ‹
          </Button>
        </View>
        <Text variant="headlineSmall" style={styles.headerTitle}>
          Tour Briefcase
        </Text>
        {count > 0 ? (
          <IconButton
            icon="trash-can-outline"
            iconColor={theme.colors.error}
            size={24}
            onPress={() => {
              clearCart();
              Toast.show({
                type: 'info',
                text1: 'Briefcase Cleared',
                text2: 'Removed all properties from your briefcase.',
              });
            }}
          />
        ) : (
          <View style={{ width: 48 }} />
        )}
      </View>

      {count === 0 ? (
        <View style={styles.emptyContainer}>
          <IconButton
            icon="briefcase-outline"
            size={80}
            iconColor={theme.colors.outlineVariant}
            style={{ marginBottom: 16 }}
          />
          <Text variant="headlineSmall" style={styles.emptyTitle}>
            Briefcase is Empty
          </Text>
          <Text variant="bodyMedium" style={styles.emptySubtitle}>
            Save time and money by scheduling a combined inspection tour. Browse listings and add
            multiple properties to your briefcase!
          </Text>
          <Button
            mode="contained"
            icon="home-search"
            onPress={() => router.replace('/(tabs)')}
            style={styles.browseBtn}
          >
            Browse Properties
          </Button>
        </View>
      ) : (
        <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 32 }}>
          {/* Section: Properties list */}
          <Text variant="titleMedium" style={styles.sectionHeader}>
            Selected Properties ({count})
          </Text>
          <Text variant="bodySmall" style={styles.sectionSub}>
            Schedule an inspection date for each property. Base fee covers up to 2 properties!
          </Text>

          {items.map((item) => {
            const isScheduled = !!item.scheduleDate;
            return (
              <Card
                key={item.id}
                style={[
                  styles.propertyCard,
                  {
                    backgroundColor: theme.colors.elevation.level1,
                    borderColor: isScheduled ? theme.colors.outlineVariant : '#F59E0B',
                    borderWidth: 1.5,
                  },
                ]}
              >
                <Card.Content style={styles.cardContent}>
                  {item.image ? (
                    <Image source={{ uri: item.image }} style={styles.propertyImage} />
                  ) : (
                    <View
                      style={[
                        styles.propertyImagePlaceholder,
                        { backgroundColor: theme.colors.elevation.level3 },
                      ]}
                    >
                      <IconButton icon="home-outline" size={24} style={{ margin: 0 }} />
                    </View>
                  )}

                  <View style={styles.propertyInfo}>
                    <Text variant="titleMedium" style={styles.propertyTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text variant="bodySmall" style={styles.propertyMeta}>
                      {item.purpose === 'rent' ? 'For Rent' : 'For Sale'} •{' '}
                      {formatCurrency(item.price)}
                    </Text>
                    <View style={styles.locationRow}>
                      <IconButton
                        icon="map-marker-outline"
                        size={14}
                        iconColor={theme.colors.outline}
                        style={{ margin: 0, padding: 0, width: 14, height: 14 }}
                      />
                      <Text variant="bodySmall" style={styles.propertyLocation} numberOfLines={1}>
                        {item.location}
                      </Text>
                    </View>

                    <View style={styles.dateBadgeContainer}>
                      {isScheduled ? (
                        <View style={[styles.badge, styles.badgeSuccess]}>
                          <Text style={styles.badgeTextSuccess}>
                            📅 {formatDisplayDateString(item.scheduleDate)}
                          </Text>
                        </View>
                      ) : (
                        <View style={[styles.badge, styles.badgeWarning]}>
                          <Text style={styles.badgeTextWarning}>⚠️ Date not scheduled</Text>
                        </View>
                      )}
                    </View>
                  </View>

                  <View style={styles.actionColumn}>
                    <IconButton
                      icon="trash-can-outline"
                      iconColor={theme.colors.error}
                      size={20}
                      style={{ margin: 0 }}
                      onPress={() => {
                        removeItem(item.id);
                        Toast.show({
                          type: 'info',
                          text1: 'Removed Property',
                          text2: `${item.title} removed from briefcase.`,
                        });
                      }}
                    />
                    <Button
                      mode={isScheduled ? 'outlined' : 'contained'}
                      onPress={() => openCalendarForProperty(item.id)}
                      style={[
                        styles.scheduleButton,
                        !isScheduled && { backgroundColor: '#F59E0B' },
                      ]}
                      labelStyle={styles.scheduleButtonLabel}
                      contentStyle={{ height: 28 }}
                    >
                      {isScheduled ? 'Change' : 'Schedule'}
                    </Button>
                  </View>
                </Card.Content>
              </Card>
            );
          })}

          <Divider style={styles.divider} />

          {/* Pricing Engine Calculation Card */}
          <Text variant="titleMedium" style={styles.sectionHeader}>
            Payment Summary
          </Text>

          {savings > 0 && (
            <View
              style={[
                styles.savingsBanner,
                { backgroundColor: theme.dark ? '#0B3F2E' : '#E6F4EA' },
              ]}
            >
              <IconButton
                icon="gift-outline"
                iconColor={theme.dark ? '#34D399' : '#137333'}
                size={20}
                style={{ margin: 0 }}
              />
              <Text
                variant="bodyMedium"
                style={[
                  styles.savingsText,
                  { color: theme.dark ? '#34D399' : '#137333', fontWeight: 'bold' },
                ]}
              >
                Bundle Optimization Discount Applied: Saved {formatCurrency(savings)}!
              </Text>
            </View>
          )}

          <Card style={[styles.pricingCard, { backgroundColor: theme.colors.elevation.level2 }]}>
            <Card.Content>
              <View style={styles.calcRow}>
                <Text variant="bodyMedium">Selected Properties</Text>
                <Text style={{ fontWeight: 'bold' }}>{count}</Text>
              </View>
              <View style={[styles.calcRow, { marginTop: 8 }]}>
                <Text variant="bodyMedium">Individual Booking Cost ({count} × ₦15,000)</Text>
                <Text style={{ textDecorationLine: 'line-through', color: theme.colors.outline }}>
                  {formatCurrency(individualCost)}
                </Text>
              </View>
              <View style={[styles.calcRow, { marginTop: 8 }]}>
                <Text variant="bodyMedium">
                  {count <= 2 ? 'Base Bundle Fee (Up to 2)' : `Base Fee + ${count - 2} Extra(s)`}
                </Text>
                <Text style={{ fontWeight: 'bold' }}>{formatCurrency(totalFee)}</Text>
              </View>
              <View style={[styles.calcRow, { marginTop: 8 }]}>
                <Text variant="bodyMedium">Platform Service Fee (20% included)</Text>
                <Text style={{ color: theme.colors.outline }}>{formatCurrency(commission)}</Text>
              </View>
              <Divider
                style={{ marginVertical: 12, backgroundColor: theme.colors.outlineVariant }}
              />
              <View style={styles.calcRow}>
                <Text variant="titleMedium" style={{ fontWeight: 'bold' }}>
                  Total Booking Fee
                </Text>
                <Text
                  variant="titleLarge"
                  style={{ fontWeight: 'bold', color: theme.colors.primary }}
                >
                  {formatCurrency(totalFee)}
                </Text>
              </View>
            </Card.Content>
          </Card>

          {/* Pricing Policy Box */}
          <View style={[styles.infoBox, { backgroundColor: theme.colors.primaryContainer }]}>
            <Text style={{ color: theme.colors.onPrimaryContainer, fontSize: 13, lineHeight: 18 }}>
              💡 **Bundle Savings:** Normal inspection costs **₦15,000** per property. By bundling,
              you pay **₦15,000** flat for the first 2 properties, and only **₦5,000** for each
              additional property!
            </Text>
          </View>

          {/* Warning notice if not all scheduled */}
          {!allPropertiesScheduled && (
            <View style={[styles.warningBox, { backgroundColor: '#FEF3C7' }]}>
              <Text
                style={{ color: '#92400E', fontSize: 13, fontWeight: 'bold', textAlign: 'center' }}
              >
                ⚠️ Please select a date for each property to complete checkout.
              </Text>
            </View>
          )}

          {/* Booking action trigger */}
          <Button
            mode="contained"
            icon="calendar-check"
            onPress={handleBookInspection}
            loading={loading}
            disabled={loading || !allPropertiesScheduled}
            style={[
              styles.bookBtn,
              !allPropertiesScheduled && { backgroundColor: theme.colors.outlineVariant },
            ]}
            contentStyle={{ paddingVertical: 6 }}
          >
            Confirm Inspection Tour
          </Button>
        </ScrollView>
      )}

      {/* Date Picker Modal */}
      <Portal>
        <Modal
          visible={calendarVisible}
          onDismiss={() => {
            setCalendarVisible(false);
            setActivePropertyId(null);
          }}
          contentContainerStyle={[styles.modal, { backgroundColor: theme.colors.elevation.level3 }]}
        >
          <Text variant="titleLarge" style={{ fontWeight: 'bold', marginBottom: 4 }}>
            Schedule Tour Date
          </Text>
          <Text variant="bodySmall" style={{ color: theme.colors.outline, marginBottom: 16 }}>
            Select an inspection date for: {activeProperty?.title || 'Property'}
          </Text>

          {renderCalendar()}

          <View style={styles.modalActions}>
            <Button
              onPress={() => {
                setCalendarVisible(false);
                setActivePropertyId(null);
              }}
              style={{ marginRight: 8 }}
            >
              Cancel
            </Button>
            <Button
              mode="contained"
              onPress={() => handleSaveDateTime()}
            >
              Confirm Date & Time
            </Button>
          </View>
        </Modal>
      </Portal>
      <View style={{ height: 16 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 60 : 48,
    paddingBottom: 16,
  },
  headerTitle: {
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
    marginLeft: 8,
  },
  backWrapper: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  backBtnInner: {
    minWidth: 40,
    height: 40,
    justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontWeight: 'bold',
    marginBottom: 8,
  },
  emptySubtitle: {
    textAlign: 'center',
    color: '#8A8A8F',
    lineHeight: 20,
    marginBottom: 24,
  },
  browseBtn: {
    borderRadius: 12,
    paddingHorizontal: 16,
  },
  content: {
    paddingHorizontal: 16,
  },
  sectionHeader: {
    fontWeight: 'bold',
    marginTop: 8,
    marginBottom: 2,
  },
  sectionSub: {
    color: '#8A8A8F',
    marginBottom: 16,
  },
  propertyCard: {
    marginBottom: 12,
    borderRadius: 12,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
  },
  propertyImage: {
    width: 75,
    height: 75,
    borderRadius: 8,
  },
  propertyImagePlaceholder: {
    width: 75,
    height: 75,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  propertyInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  propertyTitle: {
    fontWeight: 'bold',
    fontSize: 15,
  },
  propertyMeta: {
    color: '#8A8A8F',
    marginTop: 2,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    marginLeft: -8,
  },
  propertyLocation: {
    color: '#8A8A8F',
    flex: 1,
  },
  dateBadgeContainer: {
    marginTop: 4,
  },
  badge: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  badgeSuccess: {
    backgroundColor: '#D1FAE5',
  },
  badgeTextSuccess: {
    color: '#065F46',
    fontSize: 10.5,
    fontWeight: 'bold',
  },
  badgeWarning: {
    backgroundColor: '#FFEDD5',
  },
  badgeTextWarning: {
    color: '#9A3412',
    fontSize: 10.5,
    fontWeight: 'bold',
  },
  actionColumn: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 75,
    marginLeft: 8,
  },
  scheduleButton: {
    borderRadius: 6,
    minWidth: 72,
  },
  scheduleButtonLabel: {
    fontSize: 10.5,
    fontWeight: 'bold',
    marginHorizontal: 4,
    marginVertical: 0,
  },
  divider: {
    marginVertical: 16,
  },
  savingsBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    marginBottom: 12,
  },
  savingsText: {
    flex: 1,
    fontSize: 13,
  },
  pricingCard: {
    borderRadius: 12,
  },
  calcRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 8,
  },
  warningBox: {
    marginTop: 16,
    padding: 10,
    borderRadius: 8,
  },
  bookBtn: {
    marginTop: 24,
    borderRadius: 12,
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
    width: '14.28%',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 12,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    rowGap: 4,
  },
  dayCell: {
    width: '14.28%',
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
