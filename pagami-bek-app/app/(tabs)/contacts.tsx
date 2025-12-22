import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
  RefreshControl,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useContactsStore } from '../../src/stores/contactsStore';
import { Contact } from '../../src/services/contactsApi';
import { COLORS, FONTS, SPACING } from '../../src/config';

export default function ContactsScreen() {
  const {
    contacts,
    favorites,
    frequent,
    searchResults,
    pagination,
    isLoading,
    isSearching,
    error,
    fetchContacts,
    fetchFavorites,
    fetchFrequent,
    searchContacts,
    clearSearch,
    addContact,
    toggleFavorite,
    deleteContact,
    clearError,
  } = useContactsStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'favorites'>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newContactPhone, setNewContactPhone] = useState('');
  const [newContactName, setNewContactName] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchContacts(true);
    fetchFavorites();
    fetchFrequent();
  }, []);

  useEffect(() => {
    if (error) {
      Alert.alert('Error', error);
      clearError();
    }
  }, [error]);

  const handleSearch = useCallback((text: string) => {
    setSearchQuery(text);
    if (text.length >= 2) {
      searchContacts(text);
    } else {
      clearSearch();
    }
  }, [searchContacts, clearSearch]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchContacts(true);
    await fetchFavorites();
    await fetchFrequent();
    setRefreshing(false);
  };

  const handleLoadMore = () => {
    if (pagination.hasMore && !isLoading) {
      fetchContacts();
    }
  };

  const handleAddContact = async () => {
    if (!newContactPhone.trim()) {
      Alert.alert('Error', 'Phone number is required');
      return;
    }

    const contact = await addContact({
      phoneNumber: newContactPhone,
      displayName: newContactName || undefined,
    });

    if (contact) {
      setShowAddModal(false);
      setNewContactPhone('');
      setNewContactName('');
    }
  };

  const handleToggleFavorite = async (contact: Contact) => {
    await toggleFavorite(contact.id);
  };

  const handleDeleteContact = (contact: Contact) => {
    Alert.alert(
      'Delete Contact',
      `Are you sure you want to delete ${contact.displayName || contact.phoneNumber}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteContact(contact.id),
        },
      ]
    );
  };

  const formatPhone = (phone: string) => {
    if (phone.startsWith('+297') && phone.length === 11) {
      return `+297 ${phone.slice(4, 7)} ${phone.slice(7)}`;
    }
    return phone;
  };

  const displayList = searchQuery.length >= 2 
    ? searchResults 
    : activeTab === 'favorites' 
      ? favorites 
      : contacts;

  const renderContact = ({ item }: { item: Contact }) => (
    <TouchableOpacity style={styles.contactCard}>
      <View style={styles.contactAvatar}>
        <Text style={styles.avatarText}>
          {item.displayName?.charAt(0).toUpperCase() || item.phoneNumber.slice(-2)}
        </Text>
      </View>
      
      <View style={styles.contactInfo}>
        <Text style={styles.contactName}>
          {item.displayName || formatPhone(item.phoneNumber)}
        </Text>
        {item.displayName && (
          <Text style={styles.contactPhone}>{formatPhone(item.phoneNumber)}</Text>
        )}
        {item.timesPaid > 0 && (
          <Text style={styles.contactMeta}>
            {item.timesPaid} payment{item.timesPaid !== 1 ? 's' : ''}
          </Text>
        )}
      </View>

      <View style={styles.contactActions}>
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={() => handleToggleFavorite(item)}
        >
          <Ionicons 
            name={item.isFavorite ? 'star' : 'star-outline'} 
            size={24} 
            color={item.isFavorite ? COLORS.warning : COLORS.textSecondary} 
          />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={() => handleDeleteContact(item)}
        >
          <Ionicons name="trash-outline" size={22} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  const renderFrequentSection = () => {
    if (frequent.length === 0 || searchQuery.length >= 2) return null;

    return (
      <View style={styles.frequentSection}>
        <Text style={styles.sectionTitle}>Frequent</Text>
        <FlatList
          horizontal
          data={frequent}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.frequentChip}>
              <View style={styles.frequentAvatar}>
                <Text style={styles.frequentAvatarText}>
                  {item.displayName?.charAt(0).toUpperCase() || item.phoneNumber.slice(-2)}
                </Text>
              </View>
              <Text style={styles.frequentName} numberOfLines={1}>
                {item.displayName || formatPhone(item.phoneNumber)}
              </Text>
            </TouchableOpacity>
          )}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.frequentList}
        />
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="people-outline" size={64} color={COLORS.textSecondary} />
      <Text style={styles.emptyTitle}>
        {activeTab === 'favorites' ? 'No favorites yet' : 'No contacts yet'}
      </Text>
      <Text style={styles.emptySubtitle}>
        {activeTab === 'favorites' 
          ? 'Star contacts to add them to favorites'
          : 'Add contacts to quickly send payment requests'
        }
      </Text>
      {activeTab !== 'favorites' && (
        <TouchableOpacity 
          style={styles.addButton}
          onPress={() => setShowAddModal(true)}
        >
          <Ionicons name="add" size={20} color={COLORS.white} />
          <Text style={styles.addButtonText}>Add Contact</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Contacts</Text>
        <TouchableOpacity 
          style={styles.headerButton}
          onPress={() => setShowAddModal(true)}
        >
          <Ionicons name="add-circle" size={28} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={COLORS.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search contacts..."
          placeholderTextColor={COLORS.textSecondary}
          value={searchQuery}
          onChangeText={handleSearch}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => handleSearch('')}>
            <Ionicons name="close-circle" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        )}
        {isSearching && <ActivityIndicator size="small" color={COLORS.primary} />}
      </View>

      {/* Tabs */}
      {searchQuery.length < 2 && (
        <View style={styles.tabs}>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'all' && styles.activeTab]}
            onPress={() => setActiveTab('all')}
          >
            <Text style={[styles.tabText, activeTab === 'all' && styles.activeTabText]}>
              All ({pagination.total})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'favorites' && styles.activeTab]}
            onPress={() => setActiveTab('favorites')}
          >
            <Ionicons 
              name="star" 
              size={16} 
              color={activeTab === 'favorites' ? COLORS.primary : COLORS.textSecondary} 
            />
            <Text style={[styles.tabText, activeTab === 'favorites' && styles.activeTabText]}>
              Favorites ({favorites.length})
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Frequent Section */}
      {activeTab === 'all' && renderFrequentSection()}

      {/* Contacts List */}
      <FlatList
        data={displayList}
        keyExtractor={(item) => item.id}
        renderItem={renderContact}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={!isLoading ? renderEmptyState : null}
        ListFooterComponent={
          isLoading && contacts.length > 0 ? (
            <ActivityIndicator style={styles.loader} color={COLORS.primary} />
          ) : null
        }
      />

      {/* Add Contact Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowAddModal(false)}>
              <Text style={styles.modalCancel}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Add Contact</Text>
            <TouchableOpacity onPress={handleAddContact}>
              <Text style={styles.modalSave}>Save</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.modalContent}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Phone Number *</Text>
              <TextInput
                style={styles.input}
                placeholder="+297 XXX XXXX"
                placeholderTextColor={COLORS.textSecondary}
                value={newContactPhone}
                onChangeText={setNewContactPhone}
                keyboardType="phone-pad"
                autoFocus
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Name (optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="Contact name"
                placeholderTextColor={COLORS.textSecondary}
                value={newContactName}
                onChangeText={setNewContactName}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: 60,
    paddingBottom: SPACING.md,
  },
  title: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: FONTS.weights.bold as any,
    color: COLORS.text,
  },
  headerButton: {
    padding: SPACING.xs,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    marginHorizontal: SPACING.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 12,
    gap: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
  },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    gap: SPACING.sm,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    gap: SPACING.xs,
  },
  activeTab: {
    backgroundColor: COLORS.primaryLight,
  },
  tabText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
  },
  activeTabText: {
    color: COLORS.primary,
    fontWeight: FONTS.weights.medium as any,
  },
  frequentSection: {
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold as any,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  frequentList: {
    gap: SPACING.sm,
  },
  frequentChip: {
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    width: 80,
  },
  frequentAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  frequentAvatarText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold as any,
    color: COLORS.primary,
  },
  frequentName: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text,
    textAlign: 'center',
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: 100,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    padding: SPACING.md,
    borderRadius: 12,
    marginBottom: SPACING.sm,
  },
  contactAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.semibold as any,
    color: COLORS.primary,
  },
  contactInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  contactName: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.medium as any,
    color: COLORS.text,
  },
  contactPhone: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  contactMeta: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  contactActions: {
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  actionButton: {
    padding: SPACING.xs,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.semibold as any,
    color: COLORS.text,
    marginTop: SPACING.md,
  },
  emptySubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
    paddingHorizontal: SPACING.xl,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    borderRadius: 24,
    marginTop: SPACING.lg,
    gap: SPACING.xs,
  },
  addButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold as any,
    color: COLORS.white,
  },
  loader: {
    paddingVertical: SPACING.lg,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalCancel: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
  },
  modalTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.semibold as any,
    color: COLORS.text,
  },
  modalSave: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold as any,
    color: COLORS.primary,
  },
  modalContent: {
    padding: SPACING.lg,
  },
  inputGroup: {
    marginBottom: SPACING.lg,
  },
  inputLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium as any,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  input: {
    backgroundColor: COLORS.card,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderRadius: 12,
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
  },
});
