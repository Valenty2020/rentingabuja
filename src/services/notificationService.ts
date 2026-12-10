import { Platform } from 'react-native';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import Toast from 'react-native-toast-message';

import { router } from 'expo-router';

// Detect if we are running inside the Expo Go client app
const isExpoGo = Constants.appOwnership === 'expo';

// Lazily and conditionally import expo-notifications to prevent the startup crash in Expo Go on Android (SDK 53+)
let Notifications: any = null;
if (!isExpoGo) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    Notifications = require('expo-notifications');
  } catch (error) {
    console.warn('Failed to load expo-notifications module:', error);
  }
}

// Configure default local notification presentation behavior (foreground alerts)
if (Notifications) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
}

export const notificationService = {
  /**
   * Request push notification permissions and register for the Expo Push Token.
   */
  registerForPushNotificationsAsync: async (): Promise<string | null> => {
    let token: string | null = null;

    if (Platform.OS === 'web') {
      return null;
    }

    if (isExpoGo) {
      console.warn(
        'Running in Expo Go. Push notifications (remote notifications) are not supported on SDK 53+. ' +
          'Use a development build instead. Falling back to simulated notification token for local testing.',
      );
      return 'mock-expo-go-push-token-12345';
    }

    if (!Device.isDevice) {
      console.warn(
        'Must use physical device for actual Push Notifications. Falling back to local testing mode.',
      );
      return 'mock-simulator-push-token-12345';
    }

    if (!Notifications) {
      console.warn('expo-notifications module is not loaded.');
      return null;
    }

    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.warn('Failed to get push token for push notifications!');
        return null;
      }

      // Fetch Expo Push Token project identification dynamically
      const projectId =
        Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;

      if (!projectId) {
        console.warn('EAS Project ID is not configured. Registering standard token.');
      }

      token = (
        await Notifications.getExpoPushTokenAsync({
          projectId,
        })
      ).data;

      console.log('Expo Push Token successfully generated:', token);

      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF231F7C',
        });
      }
    } catch (error) {
      console.error('Error during push notification registration:', error);
    }

    return token;
  },

  /**
   * Listeners for foreground receipt and user tap actions.
   */
  addNotificationListeners: () => {
    if (isExpoGo || !Notifications) {
      console.log('Push notification listeners skipped (running in Expo Go / mock mode).');
      return () => {};
    }

    // 1. Triggered when notification is received in foreground
    const receivedSubscription = Notifications.addNotificationReceivedListener(
      (notification: any) => {
        const { title, body, data } = notification.request.content;

        // Show high-end premium in-app Toast banner
        Toast.show({
          type: 'info',
          text1: title || 'RentingAbuja Alert',
          text2: body || 'You have a new update in your dashboard.',
          onPress: () => {
            notificationService.handleNotificationTap(data);
            Toast.hide();
          },
        });
      },
    );

    // 2. Triggered when user taps on the push notification banner (app launch/resume)
    const responseSubscription = Notifications.addNotificationResponseReceivedListener(
      (response: any) => {
        const data = response.notification.request.content.data;
        notificationService.handleNotificationTap(data);
      },
    );

    return () => {
      receivedSubscription.remove();
      responseSubscription.remove();
    };
  },

  /**
   * Centralized route handler when notification is tapped.
   */
  handleNotificationTap: (data: any) => {
    if (!data) return;

    switch (data.type) {
      case 'chat_message':
        if (data.conversationId) {
          router.push(`/chat/${data.conversationId}`);
        } else {
          router.push('/(tabs)/messages');
        }
        break;
      case 'booking_update':
        router.push('/booking');
        break;
      case 'payment_alert':
        router.push('/wallet');
        break;
      case 'new_listing':
        if (data.propertyId) {
          router.push(`/property/${data.propertyId}`);
        } else {
          router.push('/(tabs)/properties');
        }
        break;
      case 'verification':
        router.push('/(tabs)/profile');
        break;
      default:
        router.push('/(tabs)');
    }
  },

  /**
   * Helper to trigger a local simulated push notification for sandbox/simulator testing.
   */
  simulateLocalNotification: async (
    title: string,
    body: string,
    type:
      | 'booking_update'
      | 'payment_alert'
      | 'new_listing'
      | 'chat_message'
      | 'verification'
      | 'system',
    data: any = {},
  ) => {
    if (isExpoGo || !Notifications) {
      console.log('Simulating notification in Expo Go / mock mode:', title, body);

      // 2. Display the premium in-app Toast banner
      Toast.show({
        type: 'info',
        text1: title,
        text2: body,
        onPress: () => {
          notificationService.handleNotificationTap(data);
          Toast.hide();
        },
      });
      return;
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: true,
        data: { ...data, type },
      },
      trigger: null, // trigger immediately
    });
  },
};
