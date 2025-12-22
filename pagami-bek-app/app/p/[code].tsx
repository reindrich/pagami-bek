import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Share,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../../src/services/api';
import { COLORS, FONTS, SPACING } from '../../src/config';

interface PaymentRequest {
  id: string;
  amount: number;
  currency: string;
  description: string;
  status: string;
  creator: {
    displayName: string | null;
    phoneNumber: string;
  };
  expiresAt: string | null;
  createdAt: string;
}

export default function PaymentLinkScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const router = useRouter();
  const [request, setRequest] = useState<PaymentRequest | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (code) {
      fetchPaymentRequest();
    }
  }, [code]);

  const fetchPaymentRequest = async () => {
    try {
      setIsLoading(true);
      const response = await api.get(`/p/${code}`);
      setRequest(response.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Payment request not found');
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (amount: number, currency: string) => {
    return `${currency} ${amount.toFixed(2)}`;
  };

  const formatPhone = (phone: string) => {
    // Already masked from API
    return phone;
  };

  const handlePay = () => {
    // In a real app, this would open payment flow
    Alert.alert(
      'Payment',
      'Payment feature coming soon! For now, please contact the requester directly.',
      [{ text: 'OK' }]
    );
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `💸 Payment request: ${formatCurrency(request!.amount, request!.currency)} - ${request!.description}\n\nhttps://pagami.aw/p/${code}`,
        url: `https://pagami.aw/p/${code}`,
      });
    } catch (err) {
      // Ignore share cancellation
    }
  };

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading payment request...</Text>
      </View>
    );
  }

  if (error || !request) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons name="alert-circle-outline" size={64} color={COLORS.error} />
        <Text style={styles.errorTitle}>Request Not Found</Text>
        <Text style={styles.errorMessage}>{error || 'This payment link is invalid or has expired.'}</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isPending = request.status === 'pending';
  const isExpired = request.expiresAt && new Date(request.expiresAt) < new Date();

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerButton}>
          <Ionicons name="close" size={28} color={COLORS.text} />
        </TouchableOpacity>
        <View style={styles.logo}>
          <Text style={styles.logoText}>💸</Text>
        </View>
        <TouchableOpacity onPress={handleShare} style={styles.headerButton}>
          <Ionicons name="share-outline" size={24} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {/* Amount Card */}
        <View style={styles.amountCard}>
          <Text style={styles.amountLabel}>Payment Request</Text>
          <Text style={styles.amount}>
            {formatCurrency(request.amount, request.currency)}
          </Text>
          <Text style={styles.description}>{request.description}</Text>
        </View>

        {/* Status Badge */}
        <View style={[
          styles.statusBadge,
          !isPending && styles.statusInactive,
          isExpired && styles.statusExpired,
        ]}>
          <Ionicons 
            name={isPending ? 'time-outline' : isExpired ? 'close-circle-outline' : 'checkmark-circle-outline'} 
            size={20} 
            color={isPending ? COLORS.warning : isExpired ? COLORS.error : COLORS.success} 
          />
          <Text style={[
            styles.statusText,
            !isPending && styles.statusTextInactive,
          ]}>
            {isExpired ? 'Expired' : request.status === 'paid' ? 'Already Paid' : 'Pending'}
          </Text>
        </View>

        {/* Creator Info */}
        <View style={styles.creatorCard}>
          <View style={styles.creatorAvatar}>
            <Text style={styles.creatorAvatarText}>
              {request.creator.displayName?.charAt(0).toUpperCase() || '?'}
            </Text>
          </View>
          <View style={styles.creatorInfo}>
            <Text style={styles.creatorLabel}>Requested by</Text>
            <Text style={styles.creatorName}>
              {request.creator.displayName || 'Pagami User'}
            </Text>
            <Text style={styles.creatorPhone}>{formatPhone(request.creator.phoneNumber)}</Text>
          </View>
        </View>

        {/* App Download CTA */}
        <View style={styles.downloadCard}>
          <Text style={styles.downloadTitle}>Pay with Pagami-Bek</Text>
          <Text style={styles.downloadText}>
            Download the app to pay instantly and split bills with friends in Aruba!
          </Text>
          <View style={styles.downloadButtons}>
            <TouchableOpacity style={styles.storeButton}>
              <Ionicons name="logo-apple" size={20} color={COLORS.white} />
              <Text style={styles.storeButtonText}>App Store</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.storeButton}>
              <Ionicons name="logo-google-playstore" size={20} color={COLORS.white} />
              <Text style={styles.storeButtonText}>Play Store</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Pay Button */}
      {isPending && !isExpired && (
        <View style={styles.footer}>
          <TouchableOpacity style={styles.payButton} onPress={handlePay}>
            <Ionicons name="wallet-outline" size={24} color={COLORS.white} />
            <Text style={styles.payButtonText}>
              Pay {formatCurrency(request.amount, request.currency)}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: SPACING.xl,
  },
  loadingText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
  errorTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold as any,
    color: COLORS.text,
    marginTop: SPACING.md,
  },
  errorMessage: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
  backButton: {
    marginTop: SPACING.xl,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    backgroundColor: COLORS.card,
    borderRadius: 12,
  },
  backButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold as any,
    color: COLORS.primary,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: 60,
    paddingBottom: SPACING.md,
  },
  headerButton: {
    padding: SPACING.xs,
  },
  logo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 20,
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  amountCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    padding: SPACING.xl,
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  amountLabel: {
    fontSize: FONTS.sizes.sm,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: SPACING.xs,
  },
  amount: {
    fontSize: 48,
    fontWeight: FONTS.weights.bold as any,
    color: COLORS.white,
  },
  description: {
    fontSize: FONTS.sizes.md,
    color: 'rgba(255,255,255,0.9)',
    marginTop: SPACING.sm,
    textAlign: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: 'rgba(255,193,7,0.1)',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: 20,
    gap: SPACING.xs,
    marginBottom: SPACING.lg,
  },
  statusInactive: {
    backgroundColor: 'rgba(76,175,80,0.1)',
  },
  statusExpired: {
    backgroundColor: 'rgba(244,67,54,0.1)',
  },
  statusText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium as any,
    color: COLORS.warning,
  },
  statusTextInactive: {
    color: COLORS.success,
  },
  creatorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    padding: SPACING.md,
    borderRadius: 16,
    marginBottom: SPACING.lg,
  },
  creatorAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  creatorAvatarText: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold as any,
    color: COLORS.primary,
  },
  creatorInfo: {
    marginLeft: SPACING.md,
  },
  creatorLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textSecondary,
  },
  creatorName: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold as any,
    color: COLORS.text,
  },
  creatorPhone: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
  },
  downloadCard: {
    backgroundColor: COLORS.card,
    padding: SPACING.lg,
    borderRadius: 16,
    alignItems: 'center',
  },
  downloadTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.semibold as any,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  downloadText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  downloadButtons: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  storeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.text,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: 8,
    gap: SPACING.xs,
  },
  storeButtonText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium as any,
    color: COLORS.white,
  },
  footer: {
    padding: SPACING.lg,
    paddingBottom: 40,
  },
  payButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: 16,
    gap: SPACING.sm,
  },
  payButtonText: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold as any,
    color: COLORS.white,
  },
});
