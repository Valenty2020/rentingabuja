import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Pressable } from 'react-native';
import { Text, TextInput, Button, useTheme } from 'react-native-paper';
import { router } from 'expo-router';
import Toast from 'react-native-toast-message';

export default function OTPScreen() {
  const theme = useTheme();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = () => {
    if (code.length < 4) {
      Toast.show({
        type: 'error',
        text1: 'Invalid Code',
        text2: 'Please enter the complete verification code.',
      });
      return;
    }

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      Toast.show({
        type: 'success',
        text1: 'Verification Successful',
        text2: 'Your identity has been confirmed.',
      });
      router.push('/(auth)/reset-password');
    }, 1200);
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <Text variant="headlineSmall" style={styles.header}>
        Verify Your Identity
      </Text>
      <Text
        variant="bodyMedium"
        style={{ color: theme.colors.outline, marginBottom: 24, textAlign: 'center' }}
      >
        We have dispatched a verification code to your device. Please enter the code below to
        finalize.
      </Text>

      <View style={styles.form}>
        <TextInput
          label="Verification Code"
          value={code}
          onChangeText={setCode}
          mode="outlined"
          keyboardType="numeric"
          maxLength={6}
          placeholder="0 0 0 0 0 0"
          style={styles.input}
        />

        <Button
          mode="contained"
          onPress={handleVerify}
          loading={loading}
          disabled={loading}
          style={styles.submitBtn}
          contentStyle={{ paddingVertical: 6 }}
        >
          Confirm Code
        </Button>

        <View style={styles.resendRow}>
          <Text style={{ color: theme.colors.outline }}>Didn't receive code? </Text>
          <Pressable onPress={() => {}}>
            <Text style={{ color: theme.colors.primary, fontWeight: 'bold' }}>Resend Code</Text>
          </Pressable>
        </View>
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
    textAlign: 'center',
    fontSize: 20,
    letterSpacing: 8,
  },
  submitBtn: {
    borderRadius: 12,
    marginBottom: 24,
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
});
