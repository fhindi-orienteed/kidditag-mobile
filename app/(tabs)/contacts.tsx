import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../src/context/LanguageContext';
import { useTheme, useThemedStyles } from '../../src/context/ThemeContext';
import api, { unwrapData } from '../../src/services/api';
import { Badge, EmptyState, InputField, PrimaryButton } from '../../src/components/UI';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { Radii, ThemeColors } from '../../src/theme';
import type { EmergencyContact } from '../../src/types';

type ContactFilterKey = 'all' | 'hasEmail' | 'hasRelationship' | 'linkedChildren';

export default function ContactsScreen() {
  const { t, isRtl } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<ContactFilterKey>('all');
  const [draftFilter, setDraftFilter] = useState<ContactFilterKey>('all');
  const [filterSheetVisible, setFilterSheetVisible] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<EmergencyContact | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');

  const loadContacts = useCallback(async () => {
    try {
      const res = await api.get('/contacts');
      const list = unwrapData<EmergencyContact[]>(res);
      setContacts(Array.isArray(list) ? list : []);
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadContacts();
    }, [loadContacts])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadContacts();
    setRefreshing(false);
  };

  const filterOptions = useMemo(
    () =>
      [
        { key: 'all', label: t('filterAll') },
        { key: 'hasEmail', label: t('filterHasEmail') },
        { key: 'hasRelationship', label: t('filterHasRelationship') },
        { key: 'linkedChildren', label: t('filterLinkedChildren') },
      ] as const,
    [t]
  );

  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return contacts.filter((ct) => {
      if (activeFilter === 'hasEmail' && !ct.email?.trim()) return false;
      if (activeFilter === 'hasRelationship' && !ct.relationship?.trim()) return false;
      if (activeFilter === 'linkedChildren' && !(ct.children && ct.children.length > 0)) return false;

      if (!q) return true;
      const haystack = [ct.name, ct.phoneNumber, ct.mobileNumber, ct.relationship, ct.email]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [contacts, searchQuery, activeFilter]);

  const hasActiveFilter = searchQuery.trim().length > 0 || activeFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setActiveFilter('all');
  };

  const openFilterSheet = () => {
    setDraftFilter(activeFilter);
    setFilterSheetVisible(true);
  };

  const handleApplyFilter = () => {
    setActiveFilter(draftFilter);
    setFilterSheetVisible(false);
  };

  const handleClearSheetFilter = () => {
    setDraftFilter('all');
    setActiveFilter('all');
    setFilterSheetVisible(false);
  };

  const openAdd = () => {
    setEditing(null);
    setName('');
    setRelationship('');
    setPhoneNumber('');
    setEmail('');
    setModalVisible(true);
  };

  const openEdit = (contact: EmergencyContact) => {
    setEditing(contact);
    setName(contact.name || '');
    setRelationship(contact.relationship || '');
    setPhoneNumber(contact.phoneNumber || '');
    setEmail(contact.email || '');
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!name.trim() || phoneNumber.trim().length < 5) {
      Alert.alert('Missing Information', 'Contact name and a valid phone number are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        relationship: relationship.trim() || undefined,
        phoneNumber: phoneNumber.trim(),
        email: email.trim() || undefined,
      };
      if (editing) {
        await api.put(`/contacts/${editing.id}`, payload);
      } else {
        await api.post('/contacts', payload);
      }
      setModalVisible(false);
      await loadContacts();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not save contact.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (contact: EmergencyContact) => {
    Alert.alert(t('deleteContactTitle'), `${contact.name}?`, [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/contacts/${contact.id}`);
            await loadContacts();
          } catch (err: any) {
            Alert.alert(t('error'), err.message || 'Failed to delete contact.');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={t('contactsTitle')}
        showBack
        rightAction={{ icon: 'add', onPress: openAdd, accessibilityLabel: t('add') }}
        showBell
      />
      {loading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <>
          <View style={styles.searchBarSection}>
            <View style={styles.searchRow}>
              <View style={styles.searchInputWrap}>
                <Ionicons name="search-outline" size={18} color={colors.textLight} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder={t('searchContactsPlaceholder')}
                  placeholderTextColor={colors.textLight}
                  style={[styles.searchInput, isRtl && { textAlign: 'right' }]}
                  returnKeyType="search"
                  clearButtonMode="never"
                />
                {searchQuery.length > 0 ? (
                  <TouchableOpacity
                    onPress={() => setSearchQuery('')}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="close-circle" size={18} color={colors.textLight} />
                  </TouchableOpacity>
                ) : null}
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={openFilterSheet}
                style={[
                  styles.filterSquareBtn,
                  activeFilter !== 'all' && styles.filterSquareBtnActive,
                ]}
                accessibilityLabel={t('filtersTitle')}
              >
                <Ionicons
                  name="options-outline"
                  size={20}
                  color={activeFilter !== 'all' ? colors.primary : colors.textBody}
                />
                {activeFilter !== 'all' ? <View style={styles.filterDot} /> : null}
              </TouchableOpacity>
            </View>
          </View>

          <FlatList
            data={filteredContacts}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
            ListEmptyComponent={
              hasActiveFilter && contacts.length > 0 ? (
                <EmptyState
                  title={t('noMatchingContactsTitle')}
                  description={t('noMatchingContactsDesc')}
                  actionLabel={t('clearFilters')}
                  onAction={clearFilters}
                />
              ) : (
                <EmptyState
                  title={t('noContactsTitle')}
                  description={t('noContactsDesc')}
                  actionLabel={t('addEmergencyContact')}
                  onAction={openAdd}
                />
              )
            }
            renderItem={({ item, index }) => (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => openEdit(item)}
                style={[
                  styles.row,
                  index < filteredContacts.length - 1 && styles.rowBorder,
                ]}
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {(item.name || 'C').slice(0, 2).toUpperCase()}
                  </Text>
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
                  <View style={styles.metaRow}>
                    <Text style={styles.phone} numberOfLines={1}>{item.phoneNumber}</Text>
                    {item.relationship ? <Badge label={item.relationship} tone="purple" /> : null}
                  </View>
                </View>

                <View style={styles.actions}>
                  <TouchableOpacity
                    onPress={(e) => {
                      e.stopPropagation();
                      Linking.openURL(`tel:${item.phoneNumber}`);
                    }}
                    style={styles.callBtn}
                    accessibilityLabel="Call"
                  >
                    <Ionicons name="call" size={18} color={colors.green} />
                  </TouchableOpacity>
                  <Ionicons
                    name={isRtl ? 'chevron-back' : 'chevron-forward'}
                    size={19}
                    color={colors.textLight}
                  />
                </View>
              </TouchableOpacity>
            )}
          />
        </>
      )}

      {/* Filter Bottom Sheet */}
      <Modal
        visible={filterSheetVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterSheetVisible(false)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setFilterSheetVisible(false)}>
          <Pressable style={styles.sheetContainer} onPress={(e) => e.stopPropagation()}>
            <View style={styles.sheetHandle} />

            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{t('filtersTitle')}</Text>
              <TouchableOpacity onPress={() => setFilterSheetVisible(false)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.sheetOptions}>
              {filterOptions.map((opt, idx) => {
                const selected = draftFilter === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    activeOpacity={0.75}
                    onPress={() => setDraftFilter(opt.key)}
                    style={[
                      styles.sheetOptionRow,
                      idx < filterOptions.length - 1 && styles.sheetOptionBorder,
                      selected && styles.sheetOptionSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.sheetOptionText,
                        selected && styles.sheetOptionTextSelected,
                      ]}
                    >
                      {opt.label}
                    </Text>
                    {selected ? (
                      <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
                    ) : (
                      <View style={styles.sheetRadioEmpty} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.sheetActions}>
              <PrimaryButton
                title={t('clear')}
                variant="secondary"
                onPress={handleClearSheetFilter}
                style={{ flex: 1 }}
              />
              <PrimaryButton
                title={t('apply')}
                onPress={handleApplyFilter}
                style={{ flex: 1 }}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalWrap}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {editing ? t('editContact') : t('addEmergencyContact')}
            </Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <InputField label={t('fullNameLabel')} value={name} onChangeText={setName} placeholder="e.g. Sarah Sinclair" />
            <InputField
              label={t('phoneNumberLabel')}
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
              placeholder="+34 665 091 344"
            />
            <InputField
              label={t('relationshipLabel')}
              value={relationship}
              onChangeText={setRelationship}
              placeholder="e.g. Mother, Father, Guardian"
            />
            <InputField
              label={t('emailOptionalLabel')}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="contact@example.com"
            />
            <PrimaryButton
              title={editing ? t('saveChanges') : t('addContact')}
              onPress={handleSave}
              loading={saving}
              style={{ marginTop: 8 }}
            />
            {editing ? (
              <PrimaryButton
                title={t('deleteContactTitle')}
                variant="danger"
                onPress={() => {
                  setModalVisible(false);
                  handleDelete(editing);
                }}
                style={{ marginTop: 10 }}
              />
            ) : null}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  container: { flex: 1, backgroundColor: colors.bg },
  loaderWrap: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  searchBarSection: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  searchRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
  },
  searchInputWrap: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    paddingHorizontal: 12,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    paddingVertical: 0,
  },
  filterSquareBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    position: 'relative' as const,
  },
  filterSquareBtnActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  filterDot: {
    position: 'absolute' as const,
    top: 8,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  list: { paddingTop: 4, paddingBottom: 32 },
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  avatar: {
    width: 52,
    minHeight: 52,
    alignSelf: 'stretch' as const,
    borderRadius: 14,
    backgroundColor: colors.blueSoft,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  avatarText: { fontWeight: '800' as const, color: colors.blue, fontSize: 16 },
  name: { fontSize: 16, fontWeight: '800' as const, color: colors.text },
  metaRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
    marginTop: 5,
  },
  phone: { fontSize: 13, color: colors.textMuted },
  actions: { flexDirection: 'row' as const, gap: 10, alignItems: 'center' as const },
  callBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.greenSoft,
    borderWidth: 1,
    borderColor: colors.greenBorder,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  modalWrap: { flex: 1, backgroundColor: colors.bg },
  modalHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    padding: 18,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: { fontSize: 18, fontWeight: '800' as const, color: colors.text },
  modalBody: { padding: 18, paddingBottom: 40 },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 6, 28, 0.45)',
    justifyContent: 'flex-end' as const,
  },
  sheetContainer: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 32,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center' as const,
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    marginBottom: 12,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '800' as const,
    color: colors.text,
  },
  sheetOptions: {
    marginBottom: 20,
  },
  sheetOptionRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: Radii.md,
  },
  sheetOptionBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  sheetOptionSelected: {
    backgroundColor: colors.primarySoft,
  },
  sheetOptionText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: colors.text,
  },
  sheetOptionTextSelected: {
    color: colors.primary,
    fontWeight: '700' as const,
  },
  sheetRadioEmpty: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
  },
  sheetActions: {
    flexDirection: 'row' as const,
    gap: 12,
  },
});
