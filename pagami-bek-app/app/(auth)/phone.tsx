import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/stores/authStore';
import { COLORS } from '../../src/config';

export default function PhoneScreen() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const { requestOtp, isLoading, error, clearError } = useAuthStore();

  const handleContinue = async () => {
    if (!phoneNumber.trim()) {
      Alert.alert('Error', 'Please enter your phone number');
      return;
    }

    clearError();
    const success = await requestOtp(phoneNumber.trim());
    
    if (success) {
      router.push({
        pathname: '/(auth)/otp',
        params: { phoneNumber: phoneNumber.trim() },
      });
    } else if (error) {
      Alert.alert('Error', error);
    }
  };

  // Format phone number for display
  const formatPhoneNumber = (text: string) => {
    // Remove non-digits
    const digits = text.replace(/\D/g, '');
    setPhoneNumber(digits);
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Bon bini!</Text>
            <Text style={styles.subtitle}>
              Enter your phone number to get started
            </Text>
          </View>

          {/* Phone Input */}
          <View style={styles.inputContainer}>
            <View style={styles.countryCode}>
              <Text style={styles.countryCodeText}>+297</Text>
            </View>
            <TextInput
              style={styles.input}
              placeholder="5XX XXXX"
              placeholderTextColor={COLORS.textTertiary}
              keyboardType="phone-pad"
              value={phoneNumber}
              onChangeText={formatPhoneNumber}
              maxLength={7}
              autoFocus
            />
          </View>

          {/* Helper Text */}
          <Text style={styles.helperText}>
            We'll send you a verification code via SMS
          </Text>

          {/* Continue Button */}
          <TouchableOpacity
            style={[
              styles.button,
              (!phoneNumber || isLoading) && styles.buttonDisabled,
            ]}
            onPress={handleContinue}
            disabled={!phoneNumber || isLoading}
          >
            <Text style={styles.buttonText}>
              {isLoading ? 'Sending...' : 'Continue'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            By continuing, you agree to our Terms of Service and Privacy Policy
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
  },
  header: {
    marginBottom: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
    overflow: 'hidden',
  },
  countryCode: {
    backgroundColor: COLORS.background,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
  },
  countryCodeText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  input: {
    flex: 1,
    fontSize: 18,
    paddingVertical: 16,
    paddingHorizontal: 16,
    color: COLORS.text,
  },
  helperText: {
    fontSize: 14,
    color: COLORS.textTertiary,
    marginBottom: 24,
  },
  button: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: COLORS.textTertiary,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  footerText: {
    fontSize: 12,
    color: COLORS.textTertiary,
    textAlign: 'center',
    lineHeight: 18,
  },
});
