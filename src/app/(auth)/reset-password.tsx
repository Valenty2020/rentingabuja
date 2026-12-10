import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, TextInput, Button, useTheme } from 'react-native-paper';
import { router } from 'expo-router';
import Toast from 'react-native-toast-message';

export default function ResetPasswordScreen() {
  const theme = useTheme();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleReset = () => {
    if (!password || !confirmPassword) {
      Toast.show({
        type: 'error',
        text1: 'Required Fields',
        text2: 'Please fill in both password fields.',
      });
      return;
    }

    if (password !== confirmPassword) {
      Toast.show({
        type: 'error',
        text1: 'Mismatched Passwords',
        text2: 'Your passwords do not match.',
      });
      return;
    }

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      Toast.show({
        type: 'success',
        text1: 'Password Updated',
        text2: 'You can now sign in with your new credentials.',
      });
      router.replace('/(auth)/login');
    }, 1200);
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <Text variant="headlineSmall" style={styles.header}>
        Define New Password
      </Text>
      <Text
        variant="bodyMedium"
        style={{ color: theme.colors.outline, marginBottom: 24, textAlign: 'center' }}
      >
        Please establish your new password to regain access to your account profile.
      </Text>

      <View style={styles.form}>
        <TextInput
          label="New Password"
          value={password}
          onChangeText={setPassword}
          mode="outlined"
          secureTextEntry
          autoCapitalize="none"
          style={styles.input}
        />

        <TextInput
          label="Confirm New Password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          mode="outlined"
          secureTextEntry
          autoCapitalize="none"
          style={styles.input}
        />

        <Button
          mode="contained"
          onPress={handleReset}
          loading={loading}
          disabled={loading}
          style={styles.submitBtn}
          contentStyle={{ paddingVertical: 6 }}
        >
          Reset Password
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
    marginBottom: 16,
  },
  submitBtn: {
    borderRadius: 12,
    marginTop: 8,
  },
});
