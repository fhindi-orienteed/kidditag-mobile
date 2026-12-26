import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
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
import { useTheme, useThemedStyles } from '../../src/context/ThemeContext';
import api, { unwrapData } from '../../src/services/api';
import { Badge, EmptyState, InputField, PrimaryButton } from '../../src/components/UI';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { ThemeColors } from '../../src/theme';
import type { EmergencyContact } from '../../src/types';

export default function ContactsScreen() {
  const { t, isRtl } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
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
        subtitle={
          loading
            ? undefined
            : `${contacts.length} ${contacts.length === 1 ? t('contactSingular') : t('contactsPlural')}`
        }
        rightAction={{ icon: 'add', onPress: openAdd, accessibilityLabel: t('add') }}
        showBell
      />
      {loading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
      <FlatList
        data={contacts}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListEmptyComponent={
          <EmptyState
            title={t('noContactsTitle')}
            description={t('noContactsDesc')}
            actionLabel={t('addEmergencyContact')}
            onAction={openAdd}
          />
        }
        renderItem={({ item, index }) => (
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => openEdit(item)}
            style={[
              styles.row,
              index < contacts.length - 1 && styles.rowBorder,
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
      )}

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
  list: { paddingTop: 6, paddingBottom: 32 },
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
});
