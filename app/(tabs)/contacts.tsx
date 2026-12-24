import React, { useCallback, useState } from 'react';
import {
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
import api, { unwrapData } from '../../src/services/api';
import { Badge, Card, EmptyState, InputField, PrimaryButton } from '../../src/components/UI';
import { Colors, Radii } from '../../src/theme';
import type { EmergencyContact } from '../../src/types';

export default function ContactsScreen() {
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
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
    Alert.alert('Delete Contact', `Remove ${contact.name} from emergency contacts?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/contacts/${contact.id}`);
            await loadContacts();
          } catch (err: any) {
            Alert.alert('Error', err.message || 'Failed to delete contact.');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={contacts}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        ListHeaderComponent={
          <View style={styles.topRow}>
            <Text style={styles.countText}>{contacts.length} Emergency Contacts</Text>
            <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
              <Ionicons name="add" size={18} color="#fff" />
              <Text style={styles.addBtnText}>Add Contact</Text>
            </TouchableOpacity>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            title="No emergency contacts yet"
            description="Add parents, guardians, or trusted family members who can be reached when a tag is scanned."
            actionLabel="Add Emergency Contact"
            onAction={openAdd}
          />
        }
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <View style={styles.cardTop}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {(item.name || 'C').slice(0, 2).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.phone}>{item.phoneNumber}</Text>
                {item.relationship ? (
                  <View style={{ marginTop: 4 }}>
                    <Badge label={item.relationship} tone="purple" />
                  </View>
                ) : null}
              </View>
              <View style={styles.actions}>
                <TouchableOpacity
                  onPress={() => Linking.openURL(`tel:${item.phoneNumber}`)}
                  style={[styles.iconBtn, { backgroundColor: Colors.greenSoft }]}
                >
                  <Ionicons name="call" size={18} color={Colors.green} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => openEdit(item)} style={styles.iconBtn}>
                  <Ionicons name="create-outline" size={19} color={Colors.primary} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(item)} style={styles.iconBtn}>
                  <Ionicons name="trash-outline" size={19} color={Colors.danger} />
                </TouchableOpacity>
              </View>
            </View>
          </Card>
        )}
      />

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalWrap}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {editing ? 'Edit Contact' : 'Add Emergency Contact'}
            </Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <InputField label="Full Name *" value={name} onChangeText={setName} placeholder="e.g. Sarah Sinclair" />
            <InputField
              label="Phone Number *"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
              placeholder="+34 665 091 344"
            />
            <InputField
              label="Relationship"
              value={relationship}
              onChangeText={setRelationship}
              placeholder="e.g. Mother, Father, Guardian"
            />
            <InputField
              label="Email (Optional)"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="contact@example.com"
            />
            <PrimaryButton
              title={editing ? 'Save Changes' : 'Add Contact'}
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
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontWeight: '800', color: Colors.blue, fontSize: 15 },
  name: { fontSize: 16, fontWeight: '800', color: Colors.text },
  phone: { fontSize: 13, color: Colors.textBody, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  iconBtn: { padding: 7, borderRadius: Radii.sm },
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
});
