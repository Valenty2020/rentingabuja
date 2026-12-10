import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { Text, TextInput, Button, useTheme } from 'react-native-paper';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { router } from 'expo-router';
import { useAuthStore, User } from '@/store/authStore';
import Toast from 'react-native-toast-message';
import { api } from '@/services/api';

// Define strict validation schemas matching SQL definitions
const loginSchema = z.object({
  email: z.string().min(3, 'Username or Email is too short').max(255),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFields = z.infer<typeof loginSchema>;

const generateMockToken = (userId: number): string => {
  return `mock-jwt-auth-token-${userId}-${Date.now()}`;
};

export default function LoginScreen() {
  const theme = useTheme();
  const { login } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFields>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginFields) => {
    setLoading(true);
    try {
      const response = await api.post('/users/login', {
        email: data.email,
        password: data.password,
      });

      const { user, token, api_key_valid } = response.data;

      // Persist authentic user details in local secure storage session
      await login(user, token);

      console.log(
        `🔑 [API Key Validation] Status: ${api_key_valid ? 'SUCCESS' : 'FAILED'}\n` +
          `   - Sent from Frontend: "${response.data.sent_api_key}"\n` +
          `   - Expected by Backend: "${response.data.backend_api_key}"`,
      );

      Toast.show({
        type: 'success',
        text1: 'Login Successful',
        text2: 'Welcome back to RentingAbuja!',
      });
      router.replace('/(tabs)');
    } catch (error: any) {
      console.error('Login error:', error);

      // Fallback: If backend login route is not yet active/configured (404 Not Found),
      // gracefully simulate successful authentication locally to allow seamless application demo.
      if (error.response?.status === 404) {
        console.warn(
          'WP REST API /users/login not registered on host. Falling back to local simulation.',
        );

        const getNumericId = (str: string): number => {
          let hash = 0;
          for (let i = 0; i < str.length; i++) {
            hash = str.charCodeAt(i) + ((hash << 5) - hash);
          }
          return (Math.abs(hash) % 100000) + 1;
        };

        const mockUsername = data.email.includes('@') ? data.email.split('@')[0] : data.email;
        const mockUserId = getNumericId(mockUsername || 'demo_user');
        const mockToken = generateMockToken(mockUserId);
        const mockUser: User = {
          id: mockUserId,
          username: mockUsername,
          email: data.email.includes('@') ? data.email : `${mockUsername}@example.com`,
          full_name: mockUsername.charAt(0).toUpperCase() + mockUsername.slice(1),
          phone: '+2348012345678',
          role: 'buyer', // Default to buyer/tenant for demo login
          wallet_balance: 15000.0, // Pre-fund wallet with 15k so they can test inspections / services!
          verification_status: 'unverified',
        };

        await login(mockUser, mockToken);

        Toast.show({
          type: 'info',
          text1: 'Demo Mode Login',
          text2: 'Logged in under simulation mode with pre-funded wallet.',
        });
        router.replace('/(tabs)');
        return;
      }

      Toast.show({
        type: 'error',
        text1: 'Login Failed',
        text2: error.response?.data?.message || 'Invalid username/email or password.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <View style={styles.header}>
        <Image
          source={require('../../../assets/images/ra-whitebb.png')}
          style={styles.logo}
          contentFit="contain"
        />
      </View>

      <View style={styles.form}>
        {/* Username/Email Input */}
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              label="Email Address or Username"
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              mode="outlined"
              autoCapitalize="none"
              error={!!errors.email}
              style={styles.input}
            />
          )}
        />
        {errors.email && (
          <Text variant="bodySmall" style={[styles.errorText, { color: theme.colors.error }]}>
            {errors.email.message}
          </Text>
        )}

        {/* Password Input */}
        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              label="Password"
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              mode="outlined"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              error={!!errors.password}
              right={
                <TextInput.Icon
                  icon={showPassword ? 'eye-off' : 'eye'}
                  onPress={() => setShowPassword(!showPassword)}
                />
              }
              style={styles.input}
            />
          )}
        />
        {errors.password && (
          <Text variant="bodySmall" style={[styles.errorText, { color: theme.colors.error }]}>
            {errors.password.message}
          </Text>
        )}

        <Pressable onPress={() => router.push('/(auth)/forgot-password')} style={styles.forgotBtn}>
          <Text style={{ color: theme.colors.primary, fontWeight: 'bold' }}>Forgot Password?</Text>
        </Pressable>

        <Button
          mode="contained"
          onPress={handleSubmit(onSubmit)}
          loading={loading}
          disabled={loading}
          style={styles.submitBtn}
          contentStyle={{ paddingVertical: 6 }}
        >
          Sign In
        </Button>

        <View style={styles.registerRow}>
          <Text style={{ color: theme.colors.outline }}>Don't have an account? </Text>
          <Pressable onPress={() => router.push('/(auth)/register')}>
            <Text style={{ color: theme.colors.primary, fontWeight: 'bold' }}>Sign Up</Text>
          </Pressable>
        </View>

        <View style={styles.dividerRow}>
          <View style={[styles.line, { backgroundColor: theme.colors.outlineVariant }]} />
          <Text style={[styles.dividerText, { color: theme.colors.outline }]}>OR</Text>
          <View style={[styles.line, { backgroundColor: theme.colors.outlineVariant }]} />
        </View>

        <Pressable
          onPress={async () => {
            setLoading(true);
            try {
              const mockUserId = 123;
              const mockUsername = "demo_user";
              const mockToken = generateMockToken(mockUserId);
              const mockUser: User = {
                id: mockUserId,
                username: mockUsername,
                email: "demo@rentingabuja.com",
                full_name: "Demo User",
                phone: '+2348012345678',
                role: 'buyer',
                wallet_balance: 15000.0,
                verification_status: 'unverified',
              };

              await login(mockUser, mockToken);
              Toast.show({
                type: 'info',
                text1: 'Demo Mode Login',
                text2: 'Logged in under simulation mode with pre-funded wallet.',
              });
              router.replace('/(tabs)');
            } finally {
              setLoading(false);
            }
          }}
          style={{ alignSelf: 'center', marginTop: 8 }}
        >
          <Text style={{ color: theme.colors.primary, fontWeight: 'bold', textDecorationLine: 'underline', fontSize: 15 }}>
            Login as Demo User
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logo: {
    width: 220,
    height: 60,
  },
  form: {
    width: '100%',
  },
  input: {
    marginBottom: 4,
  },
  errorText: {
    marginBottom: 12,
    marginLeft: 4,
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginBottom: 24,
    marginTop: 8,
  },
  submitBtn: {
    borderRadius: 12,
    marginBottom: 16,
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 24,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  line: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    marginHorizontal: 16,
    fontWeight: 'bold',
  },
  guestBtn: {
    borderRadius: 12,
  },
});
