import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, TextInput, Button, useTheme } from 'react-native-paper';
import { router } from 'expo-router';
import Toast from 'react-native-toast-message';

export default function ForgotPasswordScreen() {
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestOTP = () => {
    if (!email) {
      Toast.show({
        type: 'error',
        text1: 'Required Field',
        text2: 'Please enter your registered email address.',
      });
      return;
    }

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      Toast.show({
        type: 'success',
        text1: 'Code Sent',
        text2: 'OTP verification code has been dispatched to your email.',
      });
      router.push('/(auth)/otp');
    }, 1200);
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <Text variant="headlineSmall" style={styles.header}>
        Forgot Password
      </Text>
      <Text
        variant="bodyMedium"
        style={{ color: theme.colors.outline, marginBottom: 24, textAlign: 'center' }}
      >
        Enter your registered email address and we'll send you a 6-digit OTP verification code to
        reset your password.
      </Text>

      <View style={styles.form}>
        <TextInput
          label="Email Address"
          value={email}
          onChangeText={setEmail}
          mode="outlined"
          autoCapitalize="none"
          keyboardType="email-address"
          style={styles.input}
        />

        <Button
          mode="contained"
          onPress={handleRequestOTP}
          loading={loading}
          disabled={loading}
          style={styles.submitBtn}
          contentStyle={{ paddingVertical: 6 }}
        >
          Send Verification Code
        </Button>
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
  header: {
    fontWeight: 'bold',
    marginBottom: 8,
  },
  form: {
    width: '100%',
  },
  input: {
    marginBottom: 24,
  },
  submitBtn: {
    borderRadius: 12,
  },
});
