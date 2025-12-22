import { useEffect, useState, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { COLORS } from '../../src/config';
import { useRequestsStore } from '../../src/stores/requestsStore';
import { PaymentRequest } from '../../src/services/requestsApi';

type Tab = 'sent' | 'received';

export default function ActivityScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>('sent');
  const [refreshing, setRefreshing] = useState(false);
  
  const { 
    sentRequests, 
    receivedRequests, 
    sentStatus, 
    receivedStatus,
    fetchSentRequests,
    fetchReceivedRequests,
    stats,
    fetchStats
  } = useRequestsStore();

  useEffect(() => {
    fetchSentRequests({ refresh: true });
    fetchReceivedRequests({ refresh: true });
    fetchStats();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    if (activeTab === 'sent') {
      await fetchSentRequests({ refresh: true });
    } else {
      await fetchReceivedRequests({ refresh: true });
    }
    await fetchStats();
    setRefreshing(false);
  }, [activeTab]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return '#FFA500';
      case 'paid': return '#4CAF50';
      case 'cancelled': return COLORS.textSecondary;
      case 'expired': return COLORS.error;
      default: return COLORS.textSecondary;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return '⏳';
      case 'paid': return '✅';
      case 'cancelled': return '❌';
      case 'expired': return '⌛';
      default: return '📋';
    }
  };

  const renderRequestItem = ({ item }: { item: PaymentRequest }) => (
    <TouchableOpacity 
      style={styles.requestCard}
      onPress={() => {
        // Navigate to request details
      }}
    >
      <View style={styles.requestHeader}>
        <Text style={styles.requestAmount}>
          {item.currency} {item.amount.toFixed(2)}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {getStatusIcon(item.status)} {item.status}
          </Text>
        </View>
      </View>
      
      {item.description && (
        <Text style={styles.requestDescription} numberOfLines={1}>
          {item.description}
        </Text>
      )}
      
      <View style={styles.requestFooter}>
        <Text style={styles.requestDate}>{formatDate(item.createdAt)}</Text>
        {item.isBillSplit && (
          <Text style={styles.splitBadge}>
            👥 {item.participants.length} people
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>
        {activeTab === 'sent' ? '📤' : '📥'}
      </Text>
      <Text style={styles.emptyTitle}>
        {activeTab === 'sent' ? 'No Requests Sent' : 'No Requests Received'}
      </Text>
      <Text style={styles.emptySubtitle}>
        {activeTab === 'sent' 
          ? 'Create your first payment request to get started!'
          : 'Payment requests from others will appear here.'}
      </Text>
    </View>
  );

  const requests = activeTab === 'sent' ? sentRequests : receivedRequests;
  const isLoading = activeTab === 'sent' ? sentStatus === 'loading' : receivedStatus === 'loading';

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      {/* Stats Summary */}
      {stats && (
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.pendingCount}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>
              AWG {stats.pendingAmount.toFixed(0)}
            </Text>
            <Text style={styles.statLabel}>Outstanding</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#4CAF50' }]}>
              {stats.paidCount}
            </Text>
            <Text style={styles.statLabel}>Paid</Text>
          </View>
        </View>
      )}

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'sent' && styles.activeTab]}
          onPress={() => setActiveTab('sent')}
        >
          <Text style={[styles.tabText, activeTab === 'sent' && styles.activeTabText]}>
            📤 Sent
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'received' && styles.activeTab]}
          onPress={() => setActiveTab('received')}
        >
          <Text style={[styles.tabText, activeTab === 'received' && styles.activeTabText]}>
            📥 Received
          </Text>
        </TouchableOpacity>
      </View>

      {/* Request List */}
      {isLoading && requests.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={requests}
          renderItem={renderRequestItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl 
              refreshing={refreshing} 
              onRefresh={onRefresh}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={renderEmptyState}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    margin: 16,
    borderRadius: 16,
    padding: 16,
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: COLORS.border,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: COLORS.primary,
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  activeTabText: {
    color: '#fff',
  },
  listContent: {
    padding: 16,
    paddingTop: 0,
  },
  requestCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  requestAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  requestDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  requestFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  requestDate: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  splitBadge: {
    fontSize: 12,
    color: COLORS.primary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
});
