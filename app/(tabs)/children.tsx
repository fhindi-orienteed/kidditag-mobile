import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../src/context/LanguageContext';
import { useTheme, useThemedStyles } from '../../src/context/ThemeContext';
import api, { unwrapData } from '../../src/services/api';
import { Badge, EmptyState, InputField, PrimaryButton } from '../../src/components/UI';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { Radii, ThemeColors } from '../../src/theme';
import type { ChildProfile } from '../../src/types';

export default function ChildrenScreen() {
  const { t, isRtl } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const [children, setChildren] = useState<ChildProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'hasTags' | 'noTags' | 'allergies' | 'hasContacts'>('all');
  const [draftFilter, setDraftFilter] = useState<'all' | 'hasTags' | 'noTags' | 'allergies' | 'hasContacts'>('all');
  const [filterSheetVisible, setFilterSheetVisible] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female'>('Male');
  const [allergies, setAllergies] = useState('');
  const [medicalInfo, setMedicalInfo] = useState('');

  const loadChildren = useCallback(async () => {
    try {
      const res = await api.get('/children');
      const list = unwrapData<ChildProfile[]>(res);
      setChildren(Array.isArray(list) ? list : []);
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadChildren();
    }, [loadChildren])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadChildren();
    setRefreshing(false);
  };

  const filterOptions = useMemo(
    () =>
      [
        { key: 'all', label: t('filterAll') },
        { key: 'hasTags', label: t('filterHasTags') },
        { key: 'noTags', label: t('filterNoTags') },
        { key: 'allergies', label: t('filterAllergies') },
        { key: 'hasContacts', label: t('filterHasContacts') },
      ] as const,
    [t]
  );

  const filteredChildren = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return children.filter((child) => {
      if (activeFilter === 'hasTags' && !(child.tags && child.tags.length > 0)) return false;
      if (activeFilter === 'noTags' && child.tags && child.tags.length > 0) return false;
      if (activeFilter === 'allergies' && !child.allergies?.trim()) return false;
      if (activeFilter === 'hasContacts' && !(child.contacts && child.contacts.length > 0)) return false;

      if (!q) return true;
      const haystack = [
        child.name,
        child.firstName,
        child.lastName,
        child.allergies,
        child.medicalInfo,
        ...(child.tags?.map((tag) => tag.tagCode) || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [children, searchQuery, activeFilter]);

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
    setFirstName('');
    setLastName('');
    setDateOfBirth('');
    setGender('Male');
    setAllergies('');
    setMedicalInfo('');
    setModalVisible(true);
  };

  const handleCreate = async () => {
    if (!firstName.trim() || !dateOfBirth.trim()) {
      Alert.alert(t('error'), `${t('firstName')} & ${t('dob')} (YYYY-MM-DD)`);
      return;
    }
    setSaving(true);
    try {
      await api.post('/children', {
        firstName: firstName.trim(),
        lastName: lastName.trim() || undefined,
        name: `${firstName.trim()} ${lastName.trim()}`.trim(),
        dateOfBirth: dateOfBirth.trim(),
        gender,
        allergies: allergies.trim() || undefined,
        medicalInfo: medicalInfo.trim() || undefined,
      });
      setModalVisible(false);
      await loadChildren();
    } catch (err: any) {
      Alert.alert(t('error'), err.message || 'Could not create child profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={t('childrenTitle')}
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
                  placeholder={t('searchChildrenPlaceholder')}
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
            data={filteredChildren}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
            }
            ListEmptyComponent={
              hasActiveFilter && children.length > 0 ? (
                <EmptyState
                  title={t('noMatchingChildrenTitle')}
                  description={t('noMatchingChildrenDesc')}
                  actionLabel={t('clearFilters')}
                  onAction={clearFilters}
                />
              ) : (
                <EmptyState
                  title={t('noChildrenTitle')}
                  description={t('noChildrenDesc')}
                  actionLabel={t('addChildProfile')}
                  onAction={openAdd}
                />
              )
            }
            renderItem={({ item, index }) => (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => router.push(`/children/${item.id}`)}
                style={[
                  styles.row,
                  index < filteredChildren.length - 1 && styles.rowBorder,
                ]}
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {(item.name || 'C').slice(0, 2).toUpperCase()}
                  </Text>
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.name}</Text>

                  <View style={styles.badges}>
                    <Badge label={`${item.tags?.length || 0} ${t('tagsLabel')}`} tone="purple" />
                    <Badge label={`${item.contacts?.length || 0} ${t('contactsLabel')}`} tone="green" />
                    {item.allergies ? <Badge label={t('allergiesListed')} tone="amber" /> : null}
                  </View>
                </View>

                <Ionicons
                  name={isRtl ? 'chevron-back' : 'chevron-forward'}
                  size={20}
                  color={colors.textLight}
                />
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
            <Text style={styles.modalTitle}>{t('addChildProfile')}</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <InputField
              label={`${t('firstName')} *`}
              value={firstName}
              onChangeText={setFirstName}
              placeholder="e.g. Maya"
            />
            <InputField
              label={t('lastName')}
              value={lastName}
              onChangeText={setLastName}
              placeholder="e.g. Sinclair"
            />
            <InputField
              label={t('dobInputLabel')}
              value={dateOfBirth}
              onChangeText={setDateOfBirth}
              placeholder="2019-05-14"
            />

            <Text style={styles.genderLabel}>{t('genderLabel')}</Text>
            <View style={styles.genderRow}>
              {(['Male', 'Female'] as const).map((g) => (
                <TouchableOpacity
                  key={g}
                  onPress={() => setGender(g)}
                  style={[styles.genderBtn, gender === g && styles.genderBtnActive]}
                >
                  <Text style={[styles.genderText, gender === g && styles.genderTextActive]}>
                    {g === 'Male' ? t('male') : t('female')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <InputField
              label={t('knownAllergies')}
              value={allergies}
              onChangeText={setAllergies}
              multiline
              placeholder="e.g. Peanut allergy, dairy..."
            />
            <InputField
              label={t('medicalProtocol')}
              value={medicalInfo}
              onChangeText={setMedicalInfo}
              multiline
              placeholder="e.g. EpiPen in outer backpack pocket..."
            />

            <PrimaryButton
              title={t('createProfile')}
              onPress={handleCreate}
              loading={saving}
              style={{ marginTop: 8 }}
            />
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
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  avatarText: { fontWeight: '800' as const, color: colors.primary, fontSize: 16 },
  name: { fontSize: 16, fontWeight: '800' as const, color: colors.text },
  badges: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 6, marginTop: 6 },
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
  genderLabel: { fontSize: 13, fontWeight: '600' as const, color: colors.text, marginBottom: 6 },
  genderRow: { flexDirection: 'row' as const, gap: 10, marginBottom: 14 },
  genderBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center' as const,
  },
  genderBtnActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  genderText: { fontWeight: '600' as const, color: colors.textBody },
  genderTextActive: { color: colors.primary, fontWeight: '700' as const },
});
