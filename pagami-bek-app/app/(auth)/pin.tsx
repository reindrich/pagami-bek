import { useState, useRef } from 'react';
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
import { COLORS, APP_CONFIG } from '../../src/config';

export default function PinScreen() {
  const [pin, setPin] = useState(['', '', '', '', '', '']);
  const [confirmPin, setConfirmPin] = useState(['', '', '', '', '', '']);
  const [isConfirming, setIsConfirming] = useState(false);
  const inputRefs = useRef<(TextInput | null)[]>([]);
  const confirmRefs = useRef<(TextInput | null)[]>([]);
  
  const { setPin: submitSetPin, verifyPin: submitVerifyPin, isLoading, isNewUser, requiresPin, error, clearError } = useAuthStore();

  // Determine if we're setting a new PIN or verifying existing
  const isSettingNewPin = isNewUser || requiresPin;

  const handlePinChange = (text: string, index: number, refs: React.MutableRefObject<(TextInput | null)[]>, pinArray: string[], setPinArray: (pin: string[]) => void) => {
    const digit = text.replace(/\D/g, '').slice(-1);
    
    const newPin = [...pinArray];
    newPin[index] = digit;
    setPinArray(newPin);

    if (digit && index < 5) {
      refs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (event: any, index: number, refs: React.MutableRefObject<(TextInput | null)[]>, pinArray: string[], setPinArray: (pin: string[]) => void) => {
    if (event.nativeEvent.key === 'Backspace' && !pinArray[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
  };

  const handlePinComplete = async (pinCode: string) => {
    if (isSettingNewPin) {
      if (!isConfirming) {
        // First entry - move to confirmation
        setIsConfirming(true);
        setTimeout(() => confirmRefs.current[0]?.focus(), 100);
      } else {
        // Confirming - check if PINs match
        const originalPin = pin.join('');
        if (pinCode !== originalPin) {
          Alert.alert('Error', 'PINs do not match. Please try again.');
          setPin(['', '', '', '', '', '']);
          setConfirmPin(['', '', '', '', '', '']);
          setIsConfirming(false);
          setTimeout(() => inputRefs.current[0]?.focus(), 100);
          return;
        }

        // PINs match - submit
        clearError();
        const success = await submitSetPin(pinCode);
        if (success) {
          router.replace('/(tabs)');
        } else if (error) {
          Alert.alert('Error', error);
          setPin(['', '', '', '', '', '']);
          setConfirmPin(['', '', '', '', '', '']);
          setIsConfirming(false);
          setTimeout(() => inputRefs.current[0]?.focus(), 100);
        }
      }
    } else {
      // Verifying existing PIN
      clearError();
      const success = await submitVerifyPin(pinCode);
      if (success) {
        router.replace('/(tabs)');
      } else if (error) {
        Alert.alert('Error', error);
        setPin(['', '', '', '', '', '']);
        setTimeout(() => inputRefs.current[0]?.focus(), 100);
      }
    }
  };

  // Check if PIN is complete
  const currentPin = isConfirming ? confirmPin : pin;
  const pinCode = currentPin.join('');
  if (pinCode.length === 6 && !isLoading) {
    handlePinComplete(pinCode);
  }

  const renderPinInputs = (
    pinArray: string[],
    setPinArray: (pin: string[]) => void,
    refs: React.MutableRefObject<(TextInput | null)[]>,
    autoFocus: boolean
  ) => (
    <View style={styles.pinContainer}>
      {pinArray.map((digit, index) => (
        <TextInput
          key={index}
          ref={(ref) => (refs.current[index] = ref)}
          style={[
            styles.pinInput,
            digit ? styles.pinInputFilled : null,
          ]}
          value={digit ? '•' : ''}
          onChangeText={(text) => handlePinChange(text, index, refs, pinArray, setPinArray)}
          onKeyPress={(e) => handleKeyPress(e, index, refs, pinArray, setPinArray)}
          keyboardType="number-pad"
          maxLength={1}
          selectTextOnFocus
          autoFocus={autoFocus && index === 0}
          secureTextEntry
        />
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <View style={styles.content}>
          {/* Back Button */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              if (isConfirming) {
                setIsConfirming(false);
                setConfirmPin(['', '', '', '', '', '']);
                setTimeout(() => inputRefs.current[0]?.focus(), 100);
              } else {
                router.back();
              }
            }}
          >
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>
              {isSettingNewPin
                ? isConfirming
                  ? 'Confirm Your PIN'
                  : 'Create Your PIN'
                : 'Enter Your PIN'}
            </Text>
            <Text style={styles.subtitle}>
              {isSettingNewPin
                ? isConfirming
                  ? 'Enter your PIN again to confirm'
                  : 'Choose a 4-6 digit PIN to secure your account'
                : 'Enter your PIN to continue'}
            </Text>
          </View>

          {/* PIN Input */}
          {isConfirming
            ? renderPinInputs(confirmPin, setConfirmPin, confirmRefs, true)
            : renderPinInputs(pin, setPin, inputRefs, true)}

          {/* Loading indicator */}
          {isLoading && (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>
                {isSettingNewPin ? 'Setting up your PIN...' : 'Verifying...'}
              </Text>
            </View>
          )}

          {/* Security Note */}
          <View style={styles.securityNote}>
            <Text style={styles.securityNoteText}>
              🔒 Your PIN is stored securely and never sent to our servers in plain text
            </Text>
          </View>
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
    paddingTop: 16,
  },
  backButton: {
    marginBottom: 24,
  },
  backButtonText: {
    fontSize: 16,
    color: COLORS.primary,
  },
  header: {
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    lineHeight: 24,
  },
  pinContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 32,
  },
  pinInput: {
    width: 48,
    height: 56,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
    color: COLORS.text,
  },
  pinInputFilled: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
  },
  loadingContainer: {
    alignItems: 'center',
    marginTop: 24,
  },
  loadingText: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  securityNote: {
    position: 'absolute',
    bottom: 40,
    left: 24,
    right: 24,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  securityNoteText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});
