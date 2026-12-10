import { useEffect, useState, useRef } from 'react';
import { useSegments, router, Slot } from 'expo-router';
import { useColorScheme, StyleSheet, Animated, View } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  PaperProvider,
  MD3DarkTheme,
  MD3LightTheme,
  adaptNavigationTheme,
} from 'react-native-paper';
import {
  ThemeProvider,
  DarkTheme as NavigationDarkTheme,
  DefaultTheme as NavigationLightTheme,
} from 'expo-router/react-navigation';
import * as SplashScreen from 'expo-splash-screen';
import { useAuthStore } from '@/store/authStore';
import Toast from 'react-native-toast-message';
import FloatingBriefcase from '@/components/FloatingBriefcase';

import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from '@expo-google-fonts/manrope';

// Globally disable all toast notifications
(Toast as any).show = () => {};
(Toast as any).hide = () => {};
import { notificationService } from '@/services/notificationService';
import { StatusBar } from 'expo-status-bar';

// Prevent the native splash screen from auto-hiding before the JS layout is mounted
SplashScreen.preventAutoHideAsync().catch(() => {});

// Create a client for React Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: true, // Auto-refetch when user focuses/returns to app/screen
      refetchOnMount: true, // Background refetch on mount
      refetchOnReconnect: true, // Re-sync on network reconnect
      staleTime: 0, // staleTime: 0 allows instant UI render from cache while triggering background updates
      gcTime: 1000 * 60 * 30, // Keep cache in memory for 30 minutes for instant rendering
    },
  },
});

// Configure Adaptable Themes for MD3 and React Navigation Integration
const { LightTheme, DarkTheme } = adaptNavigationTheme({
  reactNavigationLight: NavigationLightTheme as any,
  reactNavigationDark: NavigationDarkTheme as any,
});

// Typography configuration mapping Manrope for display/headings and Inter for labels/body
const typography = {
  displayLarge: { fontFamily: 'Manrope_800ExtraBold', fontWeight: '800' as const, fontSize: 57, lineHeight: 64, letterSpacing: 0 },
  displayMedium: { fontFamily: 'Manrope_700Bold', fontWeight: '700' as const, fontSize: 45, lineHeight: 52, letterSpacing: 0 },
  displaySmall: { fontFamily: 'Manrope_700Bold', fontWeight: '700' as const, fontSize: 36, lineHeight: 44, letterSpacing: 0 },
  headlineLarge: { fontFamily: 'Manrope_700Bold', fontWeight: '700' as const, fontSize: 32, lineHeight: 40, letterSpacing: 0 },
  headlineMedium: { fontFamily: 'Manrope_600SemiBold', fontWeight: '600' as const, fontSize: 28, lineHeight: 36, letterSpacing: 0 },
  headlineSmall: { fontFamily: 'Manrope_600SemiBold', fontWeight: '600' as const, fontSize: 24, lineHeight: 32, letterSpacing: 0 },
  titleLarge: { fontFamily: 'Manrope_600SemiBold', fontWeight: '600' as const, fontSize: 22, lineHeight: 28, letterSpacing: 0 },
  titleMedium: { fontFamily: 'Manrope_500Medium', fontWeight: '500' as const, fontSize: 16, lineHeight: 24, letterSpacing: 0.15 },
  titleSmall: { fontFamily: 'Manrope_500Medium', fontWeight: '500' as const, fontSize: 14, lineHeight: 20, letterSpacing: 0.1 },
  labelLarge: { fontFamily: 'Inter_500Medium', fontWeight: '500' as const, fontSize: 14, lineHeight: 20, letterSpacing: 0.1 },
  labelMedium: { fontFamily: 'Inter_500Medium', fontWeight: '500' as const, fontSize: 12, lineHeight: 16, letterSpacing: 0.5 },
  labelSmall: { fontFamily: 'Inter_500Medium', fontWeight: '500' as const, fontSize: 11, lineHeight: 16, letterSpacing: 0.5 },
  bodyLarge: { fontFamily: 'Inter_400Regular', fontWeight: '400' as const, fontSize: 16, lineHeight: 24, letterSpacing: 0.15 },
  bodyMedium: { fontFamily: 'Inter_400Regular', fontWeight: '400' as const, fontSize: 14, lineHeight: 20, letterSpacing: 0.25 },
  bodySmall: { fontFamily: 'Inter_400Regular', fontWeight: '400' as const, fontSize: 12, lineHeight: 16, letterSpacing: 0.4 },
};

const CustomPaperLightTheme = {
  ...MD3LightTheme,
  fonts: {
    ...MD3LightTheme.fonts,
    ...typography,
  },
  colors: {
    ...MD3LightTheme.colors,
    ...LightTheme.colors,
    primary: '#208AEF',
    secondary: '#00D084',
    background: '#ffffff',
  },
};

const CustomPaperDarkTheme = {
  ...MD3DarkTheme,
  fonts: {
    ...MD3DarkTheme.fonts,
    ...typography,
  },
  colors: {
    ...MD3DarkTheme.colors,
    ...DarkTheme.colors,
    primary: '#208AEF',
    secondary: '#00D084',
    background: '#121212',
  },
};

const CustomNavLightTheme = {
  ...LightTheme,
  colors: {
    ...LightTheme.colors,
    primary: '#208AEF',
    background: '#ffffff',
  },
};

const CustomNavDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: '#208AEF',
    background: '#121212',
  },
};

function AuthGuard() {
  const { isAuthenticated, isHydrated } = useAuthStore();
  const segments = useSegments() as any;

  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      queryClient.clear();
    }
  }, [isAuthenticated, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inTabsGroup = segments[0] === '(tabs)';

    // Protect specific screens in (tabs) or main root
    const isProtectedSegment =
      (inTabsGroup &&
        segments.length > 1 &&
        (segments[1] === 'messages' || segments[1] === 'profile')) ||
      segments[0] === 'wallet' ||
      segments[0] === 'booking' ||
      segments[0] === 'inspection';

    if (!isAuthenticated && isProtectedSegment) {
      // Redirect to login if user is guest trying to access protected screens
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      // Redirect to Home if user is logged in trying to open login/register
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, isHydrated, segments]);

  return <Slot />;
}

export default function RootLayout() {
  const { isHydrated } = useAuthStore();
  const [splashVisible, setSplashVisible] = useState(true);
  const colorScheme = useColorScheme();
  const paperTheme = colorScheme === 'dark' ? CustomPaperDarkTheme : CustomPaperLightTheme;
  const navTheme = colorScheme === 'dark' ? CustomNavDarkTheme : CustomNavLightTheme;

  // Load custom Inter and Manrope Google fonts
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  useEffect(() => {
    // Hide the native splash screen to transition to our custom animated splash screen
    SplashScreen.hideAsync().catch(() => {});

    notificationService.registerForPushNotificationsAsync();
    const unsubscribe = notificationService.addNotificationListeners();
    return () => unsubscribe();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <PaperProvider theme={paperTheme as any}>
        <ThemeProvider value={navTheme as any}>
          <View style={{ flex: 1 }}>
            <AuthGuard />
            {splashVisible && (
              <AnimatedSplashScreen
                isHydrated={isHydrated && fontsLoaded}
                onAnimationComplete={() => setSplashVisible(false)}
              />
            )}
            <FloatingBriefcase />
          </View>
        </ThemeProvider>
      </PaperProvider>
    </QueryClientProvider>
  );
}

interface AnimatedSplashScreenProps {
  onAnimationComplete: () => void;
  isHydrated: boolean;
}

function AnimatedSplashScreen({ onAnimationComplete, isHydrated }: AnimatedSplashScreenProps) {
  const [scale] = useState(() => new Animated.Value(1));
  const [fadeAnim] = useState(() => new Animated.Value(1));
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);

  useEffect(() => {
    // Breathing animation loop (scales from 1.0 to 1.15 and back)
    Animated.loop(
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.15,
          duration: 1200,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1.0,
          duration: 1200,
          useNativeDriver: true,
        }),
      ]),
    ).start();

    // Show splash for at least 5 seconds before the app opens
    const timer = setTimeout(() => {
      setMinTimeElapsed(true);
    }, 5000);

    return () => clearTimeout(timer);
  }, [scale]);

  useEffect(() => {
    if (minTimeElapsed && isHydrated) {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }).start(() => {
        onAnimationComplete();
      });
    }
  }, [minTimeElapsed, isHydrated, fadeAnim, onAnimationComplete]);

  return (
    <Animated.View style={[styles.splashContainer, { opacity: fadeAnim }]}>
      <StatusBar style="light" />
      <Animated.Image
        source={require('@/assets/images/ra-whiteb.png')}
        style={[styles.splashLogo, { transform: [{ scale }] }]}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    backgroundColor: '#208AEF',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 99999,
  },
  splashLogo: {
    width: 660,
    height: 180,
    resizeMode: 'contain',
  },
});
