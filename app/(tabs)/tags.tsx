import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../src/context/LanguageContext';
import api, { WEB_BASE_URL, unwrapData } from '../../src/services/api';
import { Badge, Card, EmptyState, InputField, PrimaryButton } from '../../src/components/UI';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { Colors, Radii } from '../../src/theme';
import type { ChildProfile, SmartTag } from '../../src/types';

export default function TagsScreen() {
  const { t } = useLanguage();
  const [tags, setTags] = useState<SmartTag[]>([]);
  const [children, setChildren] = useState<ChildProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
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

  const openAdd = () => {
    setTagCode('');
    setSelectedChildId(children[0]?.id ?? null);
    setModalVisible(true);
  };

  const handleCreateTag = async () => {
    if (!tagCode.trim() || !selectedChildId) {
      Alert.alert('Missing Info', 'Please enter a tag code and select a child.');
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
      Alert.alert('Error', err.message || 'Could not activate tag.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (tag: SmartTag) => {
    try {
      await api.put(`/tags/${tag.id}`, { isActive: !tag.isActive });
      await loadData();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update tag status.');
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
        subtitle={
          loading
            ? undefined
            : `${tags.length} ${tags.length === 1 ? t('smartTagSingular') : t('smartTagsPlural')}`
        }
        rightAction={{ icon: 'add', onPress: openAdd, accessibilityLabel: t('add') }}
        showBell
      />
      {loading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
      <FlatList
        data={tags}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        ListEmptyComponent={
          <EmptyState
            title={t('noTagsTitle')}
            description={t('noTagsDesc')}
            actionLabel={t('addSmartTag')}
            onAction={openAdd}
          />
        }
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <View style={styles.cardTop}>
              <View style={styles.iconBox}>
                <Ionicons name="qr-code" size={22} color={Colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.code}>{item.tagCode}</Text>
                <Text style={styles.childName}>
                  {item.child?.name || t('unassigned')}
                </Text>
              </View>
              <Badge
                label={item.isActive ? t('active') : t('paused')}
                tone={item.isActive ? 'green' : 'slate'}
              />
            </View>

            <View style={styles.cardFooter}>
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>{t('tagActive')}</Text>
                <Switch
                  value={item.isActive}
                  onValueChange={() => handleToggleActive(item)}
                  trackColor={{ true: Colors.primary, false: Colors.border }}
                />
              </View>

              <View style={styles.actions}>
                <TouchableOpacity onPress={() => handleShareTag(item)} style={styles.iconBtn}>
                  <Ionicons name="share-outline" size={19} color={Colors.primary} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDeleteTag(item)} style={styles.iconBtn}>
                  <Ionicons name="trash-outline" size={19} color={Colors.danger} />
                </TouchableOpacity>
              </View>
            </View>
          </Card>
        )}
      />
      )}

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalWrap}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t('activateSmartTag')}</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={24} color={Colors.text} />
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
              <Text style={styles.noChildNote}>
                {t('noChildFirstNote')}
              </Text>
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
                    <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  loaderWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, paddingBottom: 32 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  countText: { fontSize: 14, fontWeight: '700', color: Colors.textMuted },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.pill,
  },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  card: { marginBottom: 12 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  code: { fontSize: 16, fontWeight: '800', color: Colors.text },
  childName: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  switchLabel: { fontSize: 13, fontWeight: '600', color: Colors.textBody },
  actions: { flexDirection: 'row', gap: 8 },
  iconBtn: { padding: 6 },
  modalWrap: { flex: 1, backgroundColor: Colors.bg },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 18,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: Colors.text },
  modalBody: { padding: 18, paddingBottom: 40 },
  selectLabel: { fontSize: 13, fontWeight: '600', color: Colors.text, marginBottom: 8 },
  noChildNote: { fontSize: 13, color: Colors.danger, marginBottom: 12 },
  childOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderRadius: Radii.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
  },
  childOptionActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  childOptionText: { fontSize: 15, fontWeight: '600', color: Colors.text },
  childOptionTextActive: { color: Colors.primary, fontWeight: '700' },
});
