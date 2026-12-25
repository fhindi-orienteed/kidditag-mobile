import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../src/context/LanguageContext';
import api, { unwrapData } from '../../src/services/api';
import { Badge, Card, EmptyState, InputField, PrimaryButton } from '../../src/components/UI';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { Colors, Radii } from '../../src/theme';
import type { ChildProfile } from '../../src/types';

export default function ChildrenScreen() {
  const { t } = useLanguage();
  const [children, setChildren] = useState<ChildProfile[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<ChildProfile | null>(null);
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

  const openAdd = () => {
    setEditing(null);
    setFirstName('');
    setLastName('');
    setDateOfBirth('');
    setGender('Male');
    setAllergies('');
    setMedicalInfo('');
    setModalVisible(true);
  };

  const openEdit = (child: ChildProfile) => {
    const parts = (child.name || '').trim().split(/\s+/);
    setEditing(child);
    setFirstName(child.firstName || parts[0] || '');
    setLastName(child.lastName || parts.slice(1).join(' ') || '');
    setDateOfBirth(child.dateOfBirth ? child.dateOfBirth.slice(0, 10) : '');
    setGender(child.gender?.toLowerCase() === 'female' ? 'Female' : 'Male');
    setAllergies(child.allergies || '');
    setMedicalInfo(child.medicalInfo || '');
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!firstName.trim() || !dateOfBirth.trim()) {
      Alert.alert('Missing Information', 'First name and date of birth (YYYY-MM-DD) are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        firstName: firstName.trim(),
        lastName: lastName.trim() || undefined,
        name: `${firstName.trim()} ${lastName.trim()}`.trim(),
        dateOfBirth: dateOfBirth.trim(),
        gender,
        allergies: allergies.trim() || undefined,
        medicalInfo: medicalInfo.trim() || undefined,
      };
      if (editing) {
        await api.put(`/children/${editing.id}`, payload);
      } else {
        await api.post('/children', payload);
      }
      setModalVisible(false);
      await loadChildren();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not save child profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (child: ChildProfile) => {
    Alert.alert(
      t('deleteChildTitle'),
      `${t('deleteChildConfirm')} ${child.name}?`,
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('delete'),
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/children/${child.id}`);
              await loadChildren();
            } catch (err: any) {
              Alert.alert(t('error'), err.message || 'Failed to delete child profile.');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={t('childrenTitle')}
        subtitle={`${children.length} ${children.length === 1 ? t('childProfileSingular') : t('childProfilesPlural')}`}
        rightAction={{ icon: 'add', label: t('add'), onPress: openAdd }}
        showBell
      />
      <FlatList
        data={children}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        ListEmptyComponent={
          <EmptyState
            title={t('noChildrenTitle')}
            description={t('noChildrenDesc')}
            actionLabel={t('addChildProfile')}
            onAction={openAdd}
          />
        }
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {(item.name || 'C').slice(0, 2).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.meta}>
                  {t('dob')}: {item.dateOfBirth ? item.dateOfBirth.slice(0, 10) : '—'}
                  {item.gender ? ` • ${item.gender.toLowerCase() === 'female' ? t('female') : t('male')}` : ''}
                </Text>
              </View>
              <View style={styles.actions}>
                <TouchableOpacity onPress={() => openEdit(item)} style={styles.iconBtn}>
                  <Ionicons name="create-outline" size={19} color={Colors.primary} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(item)} style={styles.iconBtn}>
                  <Ionicons name="trash-outline" size={19} color={Colors.danger} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.badges}>
              <Badge label={`${item.tags?.length || 0} ${t('tagsLabel')}`} tone="purple" />
              <Badge label={`${item.contacts?.length || 0} ${t('contactsLabel')}`} tone="green" />
              {item.allergies ? <Badge label={t('allergiesListed')} tone="amber" /> : null}
            </View>

            {item.allergies ? (
              <Text style={styles.detailText}>{t('allergiesLabel')}: {item.allergies}</Text>
            ) : null}
            {item.medicalInfo ? (
              <Text style={styles.detailText}>{t('medicalLabel')}: {item.medicalInfo}</Text>
            ) : null}
          </Card>
        )}
      />

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalWrap}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {editing ? t('editChildProfile') : t('addChildProfile')}
            </Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <InputField label={`${t('firstName')} *`} value={firstName} onChangeText={setFirstName} placeholder="e.g. Maya" />
            <InputField label={t('lastName')} value={lastName} onChangeText={setLastName} placeholder="e.g. Sinclair" />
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
              title={editing ? t('saveChanges') : t('createProfile')}
              onPress={handleSave}
              loading={saving}
              style={{ marginTop: 8 }}
            />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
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
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontWeight: '800', color: Colors.primary, fontSize: 15 },
  name: { fontSize: 16, fontWeight: '800', color: Colors.text },
  meta: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 4 },
  iconBtn: { padding: 6 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  detailText: { fontSize: 12, color: Colors.textBody, marginTop: 8, lineHeight: 17 },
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
  genderLabel: { fontSize: 13, fontWeight: '600', color: Colors.text, marginBottom: 6 },
  genderRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  genderBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
  },
  genderBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  genderText: { fontWeight: '600', color: Colors.textBody },
  genderTextActive: { color: Colors.primary, fontWeight: '700' },
});
