import { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { COLORS } from '../../src/config';
import { useRequestsStore } from '../../src/stores/requestsStore';
import { useState, useCallback } from 'react';

export default function HomeScreen() {
  const { 
    sentRequests, 
    stats, 
    fetchSentRequests, 
    fetchStats,
    sentStatus 
  } = useRequestsStore();
  
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchSentRequests({ refresh: true });
    fetchStats();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      fetchSentRequests({ refresh: true }),
      fetchStats()
    ]);
    setRefreshing(false);
  }, []);

  const pendingRequests = sentRequests.filter(r => r.status === 'pending');
  const pendingAmount = stats?.pendingAmount || 0;
  const paidAmount = stats?.paidAmount || 0;

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
          />
        }
      >
        {/* Balance Card */}
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Outstanding Requests</Text>
          <Text style={styles.balanceAmount}>AWG {pendingAmount.toFixed(2)}</Text>
          <View style={styles.balanceStats}>
            <View style={styles.balanceStat}>
              <Text style={styles.balanceStatLabel}>Pending</Text>
              <Text style={styles.balanceStatValue}>{stats?.pendingCount || 0}</Text>
            </View>
            <View style={styles.balanceStat}>
              <Text style={styles.balanceStatLabel}>Paid</Text>
              <Text style={styles.balanceStatValue}>{stats?.paidCount || 0}</Text>
            </View>
            <View style={styles.balanceStat}>
              <Text style={styles.balanceStatLabel}>Collected</Text>
              <Text style={styles.balanceStatValue}>AWG {paidAmount.toFixed(0)}</Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => router.push('/(tabs)/send')}
          >
            <Text style={styles.actionIcon}>📤</Text>
            <Text style={styles.actionText}>Request</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Text style={styles.actionIcon}>📥</Text>
            <Text style={styles.actionText}>Pay</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => router.push('/(tabs)/send')}
          >
            <Text style={styles.actionIcon}>👥</Text>
            <Text style={styles.actionText}>Split</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => router.push('/(tabs)/activity')}
          >
            <Text style={styles.actionIcon}>📜</Text>
            <Text style={styles.actionText}>History</Text>
          </TouchableOpacity>
        </View>

        {/* Pending Requests */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Pending Requests</Text>
            {pendingRequests.length > 0 && (
              <TouchableOpacity onPress={() => router.push('/(tabs)/activity')}>
                <Text style={styles.seeAllText}>See All</Text>
              </TouchableOpacity>
            )}
          </View>
          
          {pendingRequests.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>⏳</Text>
              <Text style={styles.emptyTitle}>No pending requests</Text>
              <Text style={styles.emptyText}>
                Create a payment request to get started
              </Text>
              <TouchableOpacity 
                style={styles.createButton}
                onPress={() => router.push('/(tabs)/send')}
              >
                <Text style={styles.createButtonText}>+ Create Request</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              {pendingRequests.slice(0, 3).map((request) => (
                <View key={request.id} style={styles.requestCard}>
                  <View style={styles.requestLeft}>
                    <Text style={styles.requestAmount}>
                      {request.currency} {request.amount.toFixed(2)}
                    </Text>
                    <Text style={styles.requestDescription} numberOfLines={1}>
                      {request.description || 'Payment request'}
                    </Text>
                  </View>
                  <View style={styles.requestRight}>
                    {request.isBillSplit && (
                      <Text style={styles.participantCount}>
                        👥 {request.participants.length}
                      </Text>
                    )}
                    <Text style={styles.requestStatus}>
                      {request.participants.filter(p => p.status === 'paid').length}/
                      {request.participants.length} paid
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  balanceCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
  },
  balanceLabel: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    marginBottom: 8,
  },
  balanceAmount: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  balanceStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  balanceStat: {
    alignItems: 'center',
  },
  balanceStatLabel: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
    marginBottom: 4,
  },
  balanceStatValue: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 32,
  },
  actionButton: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    width: '23%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  actionIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  actionText: {
    fontSize: 12,
    color: COLORS.text,
    fontWeight: '500',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  seeAllText: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '500',
  },
  emptyState: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textTertiary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  createButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  createButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  requestCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  requestLeft: {
    flex: 1,
  },
  requestAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 4,
  },
  requestDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  requestRight: {
    alignItems: 'flex-end',
  },
  participantCount: {
    fontSize: 14,
    color: COLORS.primary,
    marginBottom: 4,
  },
  requestStatus: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
});
