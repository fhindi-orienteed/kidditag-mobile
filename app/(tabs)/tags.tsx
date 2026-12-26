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
  Share,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../src/context/LanguageContext';
import { useTheme, useThemedStyles } from '../../src/context/ThemeContext';
import api, { WEB_BASE_URL, unwrapData } from '../../src/services/api';
import { Badge, EmptyState, InputField, PrimaryButton } from '../../src/components/UI';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { Radii, ThemeColors } from '../../src/theme';
import type { ChildProfile, SmartTag } from '../../src/types';

type TagFilterKey = 'all' | 'active' | 'paused' | 'assigned' | 'unassigned';

export default function TagsScreen() {
  const { t, isRtl } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [tags, setTags] = useState<SmartTag[]>([]);
  const [children, setChildren] = useState<ChildProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Search & Filter Sheet
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<TagFilterKey>('all');
  const [draftFilter, setDraftFilter] = useState<TagFilterKey>('all');
  const [filterSheetVisible, setFilterSheetVisible] = useState(false);

  // Tag Actions Bottom Sheet
  const [selectedTag, setSelectedTag] = useState<SmartTag | null>(null);

  // Add Tag Modal
  const [modalVisible, setModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tagCode, setTagCode] = useState('');
  const [selectedChildId, setSelectedChildId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [tagsRes, childrenRes] = await Promise.all([
        api.get('/tags'),
        api.get('/children'),
      ]);
      const tagList = unwrapData<SmartTag[]>(tagsRes);
      const childList = unwrapData<ChildProfile[]>(childrenRes);
      setTags(Array.isArray(tagList) ? tagList : []);
      setChildren(Array.isArray(childList) ? childList : []);
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const filterOptions = useMemo(
    () =>
      [
        { key: 'all', label: t('filterAll') },
        { key: 'active', label: t('active') },
        { key: 'paused', label: t('paused') },
        { key: 'assigned', label: t('filterAssigned') },
        { key: 'unassigned', label: t('filterUnassigned') },
      ] as const,
    [t]
  );

  const filteredTags = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tags.filter((tag) => {
      if (activeFilter === 'active' && !tag.isActive) return false;
      if (activeFilter === 'paused' && tag.isActive) return false;
      if (activeFilter === 'assigned' && !tag.child) return false;
      if (activeFilter === 'unassigned' && tag.child) return false;

      if (!q) return true;
      const haystack = [tag.tagCode, tag.child?.name].filter(Boolean).join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }, [tags, searchQuery, activeFilter]);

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
    setTagCode('');
    setSelectedChildId(children[0]?.id ?? null);
    setModalVisible(true);
  };

  const handleCreateTag = async () => {
    if (!tagCode.trim() || !selectedChildId) {
      Alert.alert(t('error'), 'Please enter a tag code and select a child.');
      return;
    }
    setSaving(true);
    try {
      await api.post('/tags', {
        tagCode: tagCode.trim().toUpperCase(),
        childId: selectedChildId,
        technologies: ['QR', 'NFC'],
      });
      setModalVisible(false);
      await loadData();
    } catch (err: any) {
      Alert.alert(t('error'), err.message || 'Could not activate tag.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (tag: SmartTag) => {
    try {
      await api.put(`/tags/${tag.id}`, { isActive: !tag.isActive });
      setSelectedTag((prev) => (prev && prev.id === tag.id ? { ...prev, isActive: !tag.isActive } : prev));
      await loadData();
    } catch (err: any) {
      Alert.alert(t('error'), err.message || 'Failed to update tag status.');
    }
  };

  const handleShareTag = async (tag: SmartTag) => {
    const url = `${WEB_BASE_URL}/scan/${tag.tagCode}`;
    await Share.share({
      message: `KiddiTag Emergency Profile (${tag.tagCode}): ${url}`,
      url,
    });
  };

  const handleDeleteTag = (tag: SmartTag) => {
    Alert.alert(t('deleteTagTitle'), `${tag.tagCode}?`, [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/tags/${tag.id}`);
            setSelectedTag(null);
            await loadData();
          } catch (err: any) {
            Alert.alert(t('error'), err.message || 'Failed to delete tag.');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={t('smartTagsTitle')}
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
                  placeholder={t('searchTagsPlaceholder')}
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
            data={filteredTags}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
            }
            ListEmptyComponent={
              hasActiveFilter && tags.length > 0 ? (
                <EmptyState
                  title={t('noMatchingTagsTitle')}
                  description={t('noMatchingTagsDesc')}
                  actionLabel={t('clearFilters')}
                  onAction={clearFilters}
                />
              ) : (
                <EmptyState
                  title={t('noTagsTitle')}
                  description={t('noTagsDesc')}
                  actionLabel={t('addSmartTag')}
                  onAction={openAdd}
                />
              )
            }
            renderItem={({ item, index }) => (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => setSelectedTag(item)}
                style={[
                  styles.row,
                  index < filteredTags.length - 1 && styles.rowBorder,
                ]}
              >
                <View style={styles.avatar}>
                  <Ionicons name="qr-code" size={24} color={colors.primary} />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.code} numberOfLines={1}>{item.tagCode}</Text>
                  <View style={styles.badges}>
                    <Badge
                      label={item.isActive ? t('active') : t('paused')}
                      tone={item.isActive ? 'green' : 'slate'}
                    />
                    <Badge
                      label={item.child?.name || t('unassigned')}
                      tone={item.child ? 'purple' : 'slate'}
                    />
                  </View>
                </View>

                <Switch
                  value={item.isActive}
                  onValueChange={() => handleToggleActive(item)}
                  trackColor={{ true: colors.primary, false: colors.border }}
                />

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

      {/* Tag Quick Actions Sheet */}
      <Modal
        visible={Boolean(selectedTag)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedTag(null)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setSelectedTag(null)}>
          <Pressable style={styles.sheetContainer} onPress={(e) => e.stopPropagation()}>
            <View style={styles.sheetHandle} />

            {selectedTag ? (
              <>
                <View style={styles.sheetHeader}>
                  <View>
                    <Text style={styles.sheetTitle}>{selectedTag.tagCode}</Text>
                    <Text style={styles.sheetSub}>
                      {selectedTag.child?.name || t('unassigned')}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setSelectedTag(null)}>
                    <Ionicons name="close" size={22} color={colors.text} />
                  </TouchableOpacity>
                </View>

                <View style={styles.sheetOptions}>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => {
                      const tag = selectedTag;
                      setSelectedTag(null);
                      handleShareTag(tag);
                    }}
                    style={[styles.actionRow, styles.sheetOptionBorder]}
                  >
                    <View style={[styles.actionIcon, { backgroundColor: colors.primarySoft }]}>
                      <Ionicons name="share-outline" size={19} color={colors.primary} />
                    </View>
                    <Text style={styles.sheetOptionText}>{t('shareTagLink')}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => {
                      const code = selectedTag.tagCode;
                      setSelectedTag(null);
                      Linking.openURL(`${WEB_BASE_URL}/scan/${code}`);
                    }}
                    style={[styles.actionRow, styles.sheetOptionBorder]}
                  >
                    <View style={[styles.actionIcon, { backgroundColor: colors.blueSoft }]}>
                      <Ionicons name="open-outline" size={19} color={colors.blue} />
                    </View>
                    <Text style={styles.sheetOptionText}>{t('openScanPage')}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => handleDeleteTag(selectedTag)}
                    style={styles.actionRow}
                  >
                    <View style={[styles.actionIcon, { backgroundColor: colors.dangerSoft }]}>
                      <Ionicons name="trash-outline" size={19} color={colors.danger} />
                    </View>
                    <Text style={[styles.sheetOptionText, { color: colors.danger }]}>
                      {t('deleteTagTitle')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Activate Smart Tag Modal */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalWrap}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t('activateSmartTag')}</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <InputField
              label={t('tagCodeLabel')}
              value={tagCode}
              onChangeText={setTagCode}
              autoCapitalize="characters"
              placeholder="e.g. KID-8842"
            />

            <Text style={styles.selectLabel}>{t('assignToChild')}</Text>
            {children.length === 0 ? (
              <Text style={styles.noChildNote}>{t('noChildFirstNote')}</Text>
            ) : (
              children.map((ch) => (
                <TouchableOpacity
                  key={ch.id}
                  onPress={() => setSelectedChildId(ch.id)}
                  style={[
                    styles.childOption,
                    selectedChildId === ch.id && styles.childOptionActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.childOptionText,
                      selectedChildId === ch.id && styles.childOptionTextActive,
                    ]}
                  >
                    {ch.name}
                  </Text>
                  {selectedChildId === ch.id ? (
                    <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                  ) : null}
                </TouchableOpacity>
              ))
            )}

            <PrimaryButton
              title={t('activateTag')}
              onPress={handleCreateTag}
              loading={saving}
              disabled={children.length === 0}
              style={{ marginTop: 18 }}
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
  code: { fontSize: 16, fontWeight: '800' as const, color: colors.text },
  badges: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 6, marginTop: 6 },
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
  sheetSub: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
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
  actionRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    paddingVertical: 14,
  },
  actionIcon: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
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
  selectLabel: { fontSize: 13, fontWeight: '600' as const, color: colors.text, marginBottom: 8 },
  noChildNote: { fontSize: 13, color: colors.danger, marginBottom: 12 },
  childOption: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    padding: 14,
    borderRadius: Radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  childOptionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  childOptionText: { fontSize: 15, fontWeight: '600' as const, color: colors.text },
  childOptionTextActive: { color: colors.primary, fontWeight: '700' as const },
});
