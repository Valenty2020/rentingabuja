import React, { useState, useRef } from 'react';
import { View, StyleSheet, ScrollView, Pressable, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { Text, TextInput, Button, useTheme } from 'react-native-paper';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { router } from 'expo-router';
import { useAuthStore, User } from '@/store/authStore';
import Toast from 'react-native-toast-message';
import { api } from '@/services/api';

// Strict validation schema matching SQL tables
const registerSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().min(10, 'Phone number must be at least 10 digits'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type RegisterFields = z.infer<typeof registerSchema>;

const generateMockUserId = (): number => {
  return Math.floor(Math.random() * 1000) + 100;
};

const generateMockToken = (userId: number): string => {
  return `mock-registered-jwt-token-${userId}-${Date.now()}`;
};

export default function RegisterScreen() {
  const theme = useTheme();
  const { login } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const { width: screenWidth } = useWindowDimensions();
  const [step, setStep] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);

  const {
    control,
    handleSubmit,
    trigger,
    formState: { errors },
  } = useForm<RegisterFields>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
    },
  });

  const handleNext = async () => {
    let fieldToValidate: keyof RegisterFields | null = null;
    if (step === 0) fieldToValidate = 'firstName';
    else if (step === 1) fieldToValidate = 'lastName';
    else if (step === 2) fieldToValidate = 'email';
    else if (step === 3) fieldToValidate = 'phone';

    if (fieldToValidate) {
      const isValid = await trigger(fieldToValidate);
      if (isValid) {
        const nextStep = step + 1;
        setStep(nextStep);
        scrollViewRef.current?.scrollTo({ x: nextStep * (screenWidth - 48), animated: true });
      }
    }
  };

  const handleBack = () => {
    if (step > 0) {
      const prevStep = step - 1;
      setStep(prevStep);
      scrollViewRef.current?.scrollTo({ x: prevStep * (screenWidth - 48), animated: true });
    } else {
      router.push('/(auth)/login');
    }
  };

  const onSubmit = async (data: RegisterFields) => {
    setLoading(true);
    try {
      const fullName = `${data.firstName} ${data.lastName}`.trim();

      const response = await api.post('/users/register', {
        full_name: fullName,
        first_name: data.firstName,
        last_name: data.lastName,
        email: data.email,
        phone: data.phone,
        password: data.password,
        role: 'buyer',
      });

      const { user, token } = response.data;

      // Persist authentic user details in local secure storage session
      await login(user, token);

      Toast.show({
        type: 'success',
        text1: 'Registration Successful',
        text2: `Welcome to RentingAbuja!`,
      });
      router.push('/(auth)/otp');
    } catch (error: any) {
      console.error('Registration error:', error);

      // Fallback: If backend register route is not yet active/configured (404 Not Found),
      // gracefully simulate successful registration locally to allow seamless application demo.
      if (error.response?.status === 404) {
        console.warn(
          'WP REST API /users/register not registered on host. Falling back to local simulation.',
        );

        const mockUserId = generateMockUserId();
        const mockUsername = data.email.split('@')[0];
        const mockToken = generateMockToken(mockUserId);
        const fullName = `${data.firstName} ${data.lastName}`.trim();
        const mockUser: User = {
          id: mockUserId,
          username: mockUsername,
          email: data.email,
          full_name: fullName,
          phone: data.phone,
          role: 'buyer',
          wallet_balance: 0.0,
          verification_status: 'unverified',
        };

        await login(mockUser, mockToken);

        Toast.show({
          type: 'info',
          text1: 'Demo Mode Registration',
          text2: `Successfully registered (Simulated).`,
        });
        router.push('/(auth)/otp');
        return;
      }

      Toast.show({
        type: 'error',
        text1: 'Registration Failed',
        text2:
          error.response?.data?.message || 'Could not save your registration. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <View style={styles.logoHeader}>
        <Image
          source={require('../../../assets/images/ra-whitebb.png')}
          style={styles.logo}
          contentFit="contain"
        />
      </View>

      <View style={styles.form}>
        {/* Progress Indicator */}
        <View style={styles.progressContainer}>
          {[0, 1, 2, 3, 4].map((i) => (
            <View
              key={i}
              style={[
                styles.progressSegment,
                {
                  backgroundColor: i <= step ? theme.colors.primary : theme.colors.outlineVariant,
                },
              ]}
            />
          ))}
        </View>

        <ScrollView
          ref={scrollViewRef}
          horizontal
          pagingEnabled
          scrollEnabled={false}
          showsHorizontalScrollIndicator={false}
          style={{ width: screenWidth - 48 }}
        >
          {/* Slide 1: First Name */}
          <View style={[styles.slide, { width: screenWidth - 48 }]}>
            <Text variant="titleMedium" style={styles.fieldLabel}>
              What is your first name?
            </Text>
            <Controller
              control={control}
              name="firstName"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  label="First Name"
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  mode="outlined"
                  error={!!errors.firstName}
                  style={styles.input}
                />
              )}
            />
            {errors.firstName && (
              <Text variant="bodySmall" style={[styles.errorText, { color: theme.colors.error }]}>
                {errors.firstName.message}
              </Text>
            )}
            <View style={styles.buttonRow}>
              <Button
                mode="outlined"
                onPress={handleBack}
                style={styles.backBtn}
                contentStyle={{ paddingVertical: 6 }}
              >
                Cancel
              </Button>
              <Button
                mode="contained"
                onPress={handleNext}
                style={styles.nextBtn}
                contentStyle={{ paddingVertical: 6 }}
              >
                Next
              </Button>
            </View>
            <View style={styles.loginRow}>
              <Text style={{ color: theme.colors.outline }}>Already have an account? </Text>
              <Pressable onPress={() => router.push('/(auth)/login')}>
                <Text style={{ color: theme.colors.primary, fontWeight: 'bold' }}>Sign In</Text>
              </Pressable>
            </View>
          </View>

          {/* Slide 2: Last Name */}
          <View style={[styles.slide, { width: screenWidth - 48 }]}>
            <Text variant="titleMedium" style={styles.fieldLabel}>
              What is your last name?
            </Text>
            <Controller
              control={control}
              name="lastName"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  label="Last Name"
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  mode="outlined"
                  error={!!errors.lastName}
                  style={styles.input}
                />
              )}
            />
            {errors.lastName && (
              <Text variant="bodySmall" style={[styles.errorText, { color: theme.colors.error }]}>
                {errors.lastName.message}
              </Text>
            )}
            <View style={styles.buttonRow}>
              <Button
                mode="outlined"
                onPress={handleBack}
                style={styles.backBtn}
                contentStyle={{ paddingVertical: 6 }}
              >
                Back
              </Button>
              <Button
                mode="contained"
                onPress={handleNext}
                style={styles.nextBtn}
                contentStyle={{ paddingVertical: 6 }}
              >
                Next
              </Button>
            </View>
          </View>

          {/* Slide 3: Email */}
          <View style={[styles.slide, { width: screenWidth - 48 }]}>
            <Text variant="titleMedium" style={styles.fieldLabel}>
              What is your email address?
            </Text>
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  label="Email Address"
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  mode="outlined"
                  autoCapitalize="none"
                  keyboardType="email-address"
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
            <View style={styles.buttonRow}>
              <Button
                mode="outlined"
                onPress={handleBack}
                style={styles.backBtn}
                contentStyle={{ paddingVertical: 6 }}
              >
                Back
              </Button>
              <Button
                mode="contained"
                onPress={handleNext}
                style={styles.nextBtn}
                contentStyle={{ paddingVertical: 6 }}
              >
                Next
              </Button>
            </View>
          </View>

          {/* Slide 4: Phone */}
          <View style={[styles.slide, { width: screenWidth - 48 }]}>
            <Text variant="titleMedium" style={styles.fieldLabel}>
              What is your phone number?
            </Text>
            <Controller
              control={control}
              name="phone"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  label="Phone Number"
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  mode="outlined"
                  keyboardType="phone-pad"
                  placeholder="+234..."
                  error={!!errors.phone}
                  style={styles.input}
                />
              )}
            />
            {errors.phone && (
              <Text variant="bodySmall" style={[styles.errorText, { color: theme.colors.error }]}>
                {errors.phone.message}
              </Text>
            )}
            <View style={styles.buttonRow}>
              <Button
                mode="outlined"
                onPress={handleBack}
                style={styles.backBtn}
                contentStyle={{ paddingVertical: 6 }}
              >
                Back
              </Button>
              <Button
                mode="contained"
                onPress={handleNext}
                style={styles.nextBtn}
                contentStyle={{ paddingVertical: 6 }}
              >
                Next
              </Button>
            </View>
          </View>

          {/* Slide 5: Password */}
          <View style={[styles.slide, { width: screenWidth - 48 }]}>
            <Text variant="titleMedium" style={styles.fieldLabel}>
              Choose a strong password
            </Text>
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
                  secureTextEntry
                  autoCapitalize="none"
                  error={!!errors.password}
                  style={styles.input}
                />
              )}
            />
            {errors.password && (
              <Text variant="bodySmall" style={[styles.errorText, { color: theme.colors.error }]}>
                {errors.password.message}
              </Text>
            )}
            <View style={styles.buttonRow}>
              <Button
                mode="outlined"
                onPress={handleBack}
                style={styles.backBtn}
                contentStyle={{ paddingVertical: 6 }}
              >
                Back
              </Button>
              <Button
                mode="contained"
                onPress={handleSubmit(onSubmit)}
                loading={loading}
                disabled={loading}
                style={styles.nextBtn}
                contentStyle={{ paddingVertical: 6 }}
              >
                Create Account
              </Button>
            </View>
          </View>
        </ScrollView>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logo: {
    width: 220,
    height: 60,
  },
  header: {
    fontWeight: 'bold',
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
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    marginBottom: 24,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    marginHorizontal: 2,
  },
  slide: {
    paddingHorizontal: 2,
  },
  fieldLabel: {
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'left',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
    width: '100%',
  },
  backBtn: {
    flex: 1,
    marginRight: 8,
    borderRadius: 12,
  },
  nextBtn: {
    flex: 1,
    marginLeft: 8,
    borderRadius: 12,
  },
});
