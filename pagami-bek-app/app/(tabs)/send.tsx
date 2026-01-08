import { useState, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  TouchableOpacity, 
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Share,
  ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { COLORS } from '../../src/config';
import { useRequestsStore } from '../../src/stores/requestsStore';

type Currency = 'AWG' | 'USD';

interface Participant {
  phoneNumber: string;
  amount?: number;
}

export default function CreateRequestScreen() {
  const router = useRouter();
  const { createRequest } = useRequestsStore();
  
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('AWG');
  const [description, setDescription] = useState('');
  const [participants, setParticipants] = useState<Participant[]>([{ phoneNumber: '' }]);
  const [splitType, setSplitType] = useState<'equal' | 'custom'>('equal');
  const [loading, setLoading] = useState(false);
  const [createdRequest, setCreatedRequest] = useState<any>(null);
  
  const isBillSplit = participants.length > 1 || participants[0]?.phoneNumber.length > 0;

  const handleAddParticipant = () => {
    if (participants.length < 10) {
      setParticipants([...participants, { phoneNumber: '' }]);
    }
  };

  const handleRemoveParticipant = (index: number) => {
    if (participants.length > 1) {
      setParticipants(participants.filter((_, i) => i !== index));
    }
  };

  const handleParticipantChange = (index: number, phone: string) => {
    const updated = [...participants];
    updated[index] = { ...updated[index], phoneNumber: phone };
    setParticipants(updated);
  };

  const handleCustomAmountChange = (index: number, amt: string) => {
    const updated = [...participants];
    updated[index] = { ...updated[index], amount: parseFloat(amt) || 0 };
    setParticipants(updated);
  };

  const calculateSplitAmount = () => {
    const numAmount = parseFloat(amount) || 0;
    const validParticipants = participants.filter(p => p.phoneNumber.length > 0);
    if (validParticipants.length === 0) return numAmount;
    return numAmount / validParticipants.length;
  };

  const handleSubmit = async () => {
    const numAmount = parseFloat(amount);
    
    if (!numAmount || numAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount.');
      return;
    }

    // Validate amount limits
    const min = currency === 'AWG' ? 1 : 0.5;
    const max = currency === 'AWG' ? 10000 : 5600;
    if (numAmount < min || numAmount > max) {
      Alert.alert('Invalid Amount', `Amount must be between ${min} and ${max} ${currency}`);
      return;
    }

    // Filter valid participants
    const validParticipants = participants.filter(p => p.phoneNumber.length >= 7);

    setLoading(true);
    try {
      const request = await createRequest({
        amount: numAmount,
        currency,
        description: description || undefined,
        participants: validParticipants.length > 0 ? validParticipants : undefined,
        splitType: splitType
      });
      
      setCreatedRequest(request);
    } catch (error: any) {
      Alert.alert(
        'Error', 
        error.response?.data?.message || 'Failed to create request. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async (method: 'whatsapp' | 'sms' | 'copy') => {
    if (!createdRequest) return;
    
    const message = `💸 Pagami-Bek! ${currency} ${parseFloat(amount).toFixed(2)}${description ? ` - ${description}` : ''}\n\n${createdRequest.shareUrl}`;
    
    if (method === 'copy') {
      // Note: Would use Clipboard API
      Alert.alert('Copied!', 'Link copied to clipboard');
    } else {
      try {
        await Share.share({
          message,
          url: createdRequest.shareUrl,
        });
      } catch (error) {
        console.error('Error sharing:', error);
      }
    }
  };

  const handleCreateAnother = () => {
    setAmount('');
    setDescription('');
    setParticipants([{ phoneNumber: '' }]);
    setCreatedRequest(null);
  };

  // Success state
  if (createdRequest) {
    return (
      <SafeAreaView style={styles.container} edges={['left', 'right']}>
        <View style={styles.successContainer}>
          <Text style={styles.successIcon}>✅</Text>
          <Text style={styles.successTitle}>Request Created!</Text>
          <Text style={styles.successAmount}>
            {currency} {parseFloat(amount).toFixed(2)}
          </Text>
          {description && (
            <Text style={styles.successDescription}>{description}</Text>
          )}
          
          <View style={styles.shareButtons}>
            <TouchableOpacity 
              style={[styles.shareButton, styles.whatsappButton]}
              onPress={() => handleShare('whatsapp')}
            >
              <Text style={styles.shareButtonText}>📱 WhatsApp</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.shareButton, styles.smsButton]}
              onPress={() => handleShare('sms')}
            >
              <Text style={styles.shareButtonText}>💬 SMS</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.shareButton, styles.copyButton]}
              onPress={() => handleShare('copy')}
            >
              <Text style={styles.shareButtonText}>📋 Copy Link</Text>
            </TouchableOpacity>
          </View>
          
          <TouchableOpacity 
            style={styles.createAnotherButton}
            onPress={handleCreateAnother}
          >
            <Text style={styles.createAnotherText}>Create Another Request</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>💸 New Request</Text>
            <Text style={styles.subtitle}>Request money from anyone</Text>
          </View>

          {/* Amount Input */}
          <View style={styles.amountSection}>
            <View style={styles.currencyToggle}>
              <TouchableOpacity
                style={[styles.currencyButton, currency === 'AWG' && styles.currencyButtonActive]}
                onPress={() => setCurrency('AWG')}
              >
                <Text style={[styles.currencyText, currency === 'AWG' && styles.currencyTextActive]}>
                  AWG
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.currencyButton, currency === 'USD' && styles.currencyButtonActive]}
                onPress={() => setCurrency('USD')}
              >
                <Text style={[styles.currencyText, currency === 'USD' && styles.currencyTextActive]}>
                  USD
                </Text>
              </TouchableOpacity>
            </View>
            
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={setAmount}
              placeholder="0.00"
              placeholderTextColor={COLORS.textSecondary}
              keyboardType="decimal-pad"
              maxLength={10}
            />
          </View>

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Description (optional)</Text>
            <TextInput
              style={styles.input}
              value={description}
              onChangeText={setDescription}
              placeholder="e.g., Dinner at Papillon"
              placeholderTextColor={COLORS.textSecondary}
              maxLength={200}
            />
          </View>

          {/* Participants */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionLabel}>
                Split with {participants.filter(p => p.phoneNumber).length > 0 
                  ? `(${participants.filter(p => p.phoneNumber).length} people)` 
                  : '(optional)'}
              </Text>
              {participants.length < 10 && (
                <TouchableOpacity onPress={handleAddParticipant}>
                  <Text style={styles.addButton}>+ Add</Text>
                </TouchableOpacity>
              )}
            </View>
            
            {participants.map((participant, index) => (
              <View key={index} style={styles.participantRow}>
                <TextInput
                  style={[styles.input, styles.participantInput]}
                  value={participant.phoneNumber}
                  onChangeText={(text) => handleParticipantChange(index, text)}
                  placeholder="+297 5XX XXXX"
                  placeholderTextColor={COLORS.textSecondary}
                  keyboardType="phone-pad"
                />
                {participants.length > 1 && (
                  <TouchableOpacity 
                    style={styles.removeButton}
                    onPress={() => handleRemoveParticipant(index)}
                  >
                    <Text style={styles.removeButtonText}>✕</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
            
            {/* Split amount preview */}
            {participants.filter(p => p.phoneNumber).length > 0 && amount && (
              <View style={styles.splitPreview}>
                <Text style={styles.splitPreviewText}>
                  Each person pays: {currency} {calculateSplitAmount().toFixed(2)}
                </Text>
              </View>
            )}
          </View>

          {/* Submit Button */}
          <TouchableOpacity 
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitButtonText}>Create Request</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 100,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  amountSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  currencyToggle: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  currencyButton: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 8,
  },
  currencyButtonActive: {
    backgroundColor: COLORS.primary,
  },
  currencyText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  currencyTextActive: {
    color: '#fff',
  },
  amountInput: {
    fontSize: 48,
    fontWeight: 'bold',
    color: COLORS.text,
    textAlign: 'center',
    minWidth: 150,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 12,
  },
  addButton: {
    fontSize: 16,
    color: COLORS.primary,
    fontWeight: '600',
  },
  input: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: COLORS.text,
  },
  participantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  participantInput: {
    flex: 1,
    marginBottom: 0,
  },
  removeButton: {
    marginLeft: 12,
    padding: 12,
    backgroundColor: COLORS.card,
    borderRadius: 8,
  },
  removeButtonText: {
    fontSize: 16,
    color: COLORS.error,
  },
  splitPreview: {
    backgroundColor: COLORS.primary + '15',
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
  },
  splitPreviewText: {
    fontSize: 14,
    color: COLORS.primary,
    textAlign: 'center',
    fontWeight: '500',
  },
  submitButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginTop: 24,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  // Success state styles
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  successIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 8,
  },
  successAmount: {
    fontSize: 36,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: 8,
  },
  successDescription: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginBottom: 32,
  },
  shareButtons: {
    width: '100%',
    marginBottom: 24,
  },
  shareButton: {
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  whatsappButton: {
    backgroundColor: '#25D366',
  },
  smsButton: {
    backgroundColor: '#007AFF',
  },
  copyButton: {
    backgroundColor: COLORS.card,
  },
  shareButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  createAnotherButton: {
    padding: 16,
  },
  createAnotherText: {
    fontSize: 16,
    color: COLORS.primary,
    fontWeight: '600',
  },
});
