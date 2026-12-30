import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../src/context/LanguageContext';
import { useTheme, useThemedStyles } from '../../src/context/ThemeContext';
import api, { WEB_BASE_URL, unwrapData } from '../../src/services/api';
import { Badge, Card, InputField, PrimaryButton } from '../../src/components/UI';
import { DatePickerField } from '../../src/components/DatePickerField';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { Radii, ThemeColors } from '../../src/theme';
import type {
  ChildProfile,
  ChildTagSummary,
  EmergencyContact,
  TagScanRecord,
} from '../../src/types';

const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const SEVERITY_OPTIONS = ['HIGH', 'MODERATE', 'MILD'] as const;

function calculateAge(dob?: string | null): number | null {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 0 ? age : null;
}

export default function ChildDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const childId = Number(id);
  const router = useRouter();
  const { t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [child, setChild] = useState<ChildProfile | null>(null);
  const [scans, setScans] = useState<TagScanRecord[]>([]);
  const [allContacts, setAllContacts] = useState<EmergencyContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Edit Child Modal State
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [savingChild, setSavingChild] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female'>('Male');
  const [bloodType, setBloodType] = useState('');
  const [languages, setLanguages] = useState('');
  const [allergySeverity, setAllergySeverity] = useState<'HIGH' | 'MODERATE' | 'MILD'>('HIGH');
  const [allergies, setAllergies] = useState('');
  const [conditions, setConditions] = useState('');
  const [emergencyInstructions, setEmergencyInstructions] = useState('');
  const [medicalInfo, setMedicalInfo] = useState('');

  // Link Smart Tag Modal State
  const [tagModalVisible, setTagModalVisible] = useState(false);
  const [tagCode, setTagCode] = useState('');
  const [savingTag, setSavingTag] = useState(false);

  // Manage Linked Contacts Modal State
  const [contactsModalVisible, setContactsModalVisible] = useState(false);
  const [selectedContacts, setSelectedContacts] = useState<Record<number, string>>({});
  const [savingContacts, setSavingContacts] = useState(false);

  const loadChildDetails = useCallback(async () => {
    if (!childId || Number.isNaN(childId)) return;
    try {
      const [childrenRes, scansRes, contactsRes] = await Promise.all([
        api.get('/children'),
        api.get(`/tags/scans/child/${childId}`).catch(() => ({ data: [] })),
        api.get('/contacts').catch(() => ({ data: [] })),
      ]);

      const list = unwrapData<ChildProfile[]>(childrenRes);
      const found = Array.isArray(list) ? list.find((c) => c.id === childId) || null : null;
      setChild(found);

      const scanList = unwrapData<TagScanRecord[]>(scansRes);
      setScans(Array.isArray(scanList) ? scanList.slice(0, 10) : []);

      const contactList = unwrapData<EmergencyContact[]>(contactsRes);
      setAllContacts(Array.isArray(contactList) ? contactList : []);
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  }, [childId]);

  useFocusEffect(
    useCallback(() => {
      loadChildDetails();
    }, [loadChildDetails])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadChildDetails();
    setRefreshing(false);
  };

  const openEditModal = () => {
    if (!child) return;
    const parts = (child.name || '').trim().split(/\s+/);
    setFirstName(child.firstName || parts[0] || '');
    setLastName(child.lastName || parts.slice(1).join(' ') || '');
    setDateOfBirth(child.dateOfBirth ? child.dateOfBirth.slice(0, 10) : '');
    setGender(child.gender?.toLowerCase() === 'female' ? 'Female' : 'Male');
    setBloodType(child.bloodType || '');
    setLanguages(child.languages || '');
    const sev = (child.allergySeverity || 'HIGH').toUpperCase();
    setAllergySeverity(sev === 'MODERATE' || sev === 'MILD' ? sev : 'HIGH');
    setAllergies(child.allergies || '');
    setConditions(child.conditions || '');
    setEmergencyInstructions(child.emergencyInstructions || '');
    setMedicalInfo(child.medicalInfo || '');
    setEditModalVisible(true);
  };

  const handleSaveChild = async () => {
    if (!child) return;
    if (!firstName.trim() || !dateOfBirth.trim()) {
      Alert.alert(t('error'), `${t('firstName')} & ${t('dob')} (YYYY-MM-DD)`);
      return;
    }
    setSavingChild(true);
    try {
      await api.put(`/children/${child.id}`, {
        firstName: firstName.trim(),
        lastName: lastName.trim() || undefined,
        name: `${firstName.trim()} ${lastName.trim()}`.trim(),
        dateOfBirth: dateOfBirth.trim(),
        gender,
        bloodType: bloodType.trim() || undefined,
        languages: languages.trim() || undefined,
        allergySeverity: allergies.trim() ? allergySeverity : undefined,
        allergies: allergies.trim() || undefined,
        conditions: conditions.trim() || undefined,
        emergencyInstructions: emergencyInstructions.trim() || undefined,
        medicalInfo: medicalInfo.trim() || undefined,
      });
      setEditModalVisible(false);
      await loadChildDetails();
    } catch (err: any) {
      Alert.alert(t('error'), err.message || 'Could not update child profile.');
    } finally {
      setSavingChild(false);
    }
  };

  const handleDeleteChild = () => {
    if (!child) return;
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
              router.back();
            } catch (err: any) {
              Alert.alert(t('error'), err.message || 'Failed to delete child profile.');
            }
          },
        },
      ]
    );
  };

  const handleShareAccessCode = async () => {
    if (!child) return;
    try {
      const res = await api.get(`/children/${child.id}/share-code`);
      const payload = unwrapData<{ code?: string }>(res);
      const code = payload?.code;
      if (!code) throw new Error('Could not generate share code.');
      await Share.share({
        title: t('shareChildCodeTitle'),
        message: `KiddiTag Caregiver Share Code for ${child.name}: ${code}`,
      });
    } catch (err: any) {
      Alert.alert(t('error'), err.message || 'Could not generate share code.');
    }
  };

  const handleLinkTag = async () => {
    if (!child || !tagCode.trim()) return;
    setSavingTag(true);
    try {
      await api.post('/tags', {
        tagCode: tagCode.trim().toUpperCase(),
        childId: child.id,
        technologies: ['QR', 'NFC'],
      });
      setTagCode('');
      setTagModalVisible(false);
      await loadChildDetails();
    } catch (err: any) {
      Alert.alert(t('error'), err.message || 'Could not link tag.');
    } finally {
      setSavingTag(false);
    }
  };

  const handleToggleTagActive = async (tag: ChildTagSummary) => {
    try {
      await api.put(`/tags/${tag.id}`, { isActive: !tag.isActive });
      await loadChildDetails();
    } catch (err: any) {
      Alert.alert(t('error'), err.message || 'Failed to update tag status.');
    }
  };

  const handleShareTag = async (tag: ChildTagSummary) => {
    const url = `${WEB_BASE_URL}/scan/${tag.tagCode}`;
    await Share.share({
      message: `KiddiTag Emergency Profile (${tag.tagCode}): ${url}`,
      url,
    });
  };

  const handleDeleteTag = (tag: ChildTagSummary) => {
    Alert.alert(t('deleteTagTitle'), `${tag.tagCode}?`, [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/tags/${tag.id}`);
            await loadChildDetails();
          } catch (err: any) {
            Alert.alert(t('error'), err.message || 'Failed to delete tag.');
          }
        },
      },
    ]);
  };

  const openManageContacts = () => {
    if (!child) return;
    const map: Record<number, string> = {};
    (child.contacts || []).forEach((c) => {
      const cid = c.contactId ?? c.id;
      if (cid) {
        map[cid] = c.relationship || '';
      }
    });
    setSelectedContacts(map);
    setContactsModalVisible(true);
  };

  const toggleContactSelection = (contact: EmergencyContact) => {
    setSelectedContacts((prev) => {
      const next = { ...prev };
      if (contact.id in next) {
        delete next[contact.id];
      } else {
        next[contact.id] = contact.relationship || '';
      }
      return next;
    });
  };

  const handleSaveContactLinks = async () => {
    if (!child) return;
    setSavingContacts(true);
    try {
      const contacts = Object.entries(selectedContacts).map(([idStr, relationship]) => ({
        contactId: Number(idStr),
        relationship: relationship.trim() || undefined,
      }));
      await api.put(`/contacts/child/${child.id}/links`, { contacts });
      setContactsModalVisible(false);
      await loadChildDetails();
    } catch (err: any) {
      Alert.alert(t('error'), err.message || 'Could not update linked contacts.');
    } finally {
      setSavingContacts(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ScreenHeader title={t('childDetailsTitle')} showBack />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  if (!child) {
    return (
      <View style={styles.container}>
        <ScreenHeader title={t('childDetailsTitle')} showBack />
        <View style={styles.centered}>
          <Text style={styles.emptySectionText}>{t('childNotFound')}</Text>
        </View>
      </View>
    );
  }

  const age = calculateAge(child.dateOfBirth);
  const genderDisplay = child.gender
    ? child.gender.toLowerCase() === 'female'
      ? t('female')
      : t('male')
    : null;
  const subtitleParts = [
    child.dateOfBirth ? `${t('dob')}: ${child.dateOfBirth.slice(0, 10)}` : null,
    age !== null ? `${age} ${t('ageYears')}` : null,
    genderDisplay,
  ].filter(Boolean);

  const severityLabel =
    child.allergySeverity?.toUpperCase() === 'MILD'
      ? t('severityMild')
      : child.allergySeverity?.toUpperCase() === 'MODERATE'
        ? t('severityModerate')
        : t('severityHigh');
  const severityTone =
    child.allergySeverity?.toUpperCase() === 'MILD'
      ? 'green'
      : child.allergySeverity?.toUpperCase() === 'MODERATE'
        ? 'amber'
        : 'red';

  const linkedTags = child.tags || [];
  const linkedContacts = child.contacts || [];

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={child.name}
        subtitle={subtitleParts.join(' • ')}
        showBack
        rightAction={{
          icon: 'create-outline',
          onPress: openEditModal,
          accessibilityLabel: t('editAction'),
        }}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {/* Summary & Quick Actions Card */}
        <Card style={styles.sectionCard}>
          <View style={styles.heroRow}>
            <View style={styles.heroAvatar}>
              <Text style={styles.heroAvatarText}>
                {(child.name || 'C').slice(0, 2).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroName}>{child.name}</Text>
              <Text style={styles.heroMeta}>{subtitleParts.join(' • ')}</Text>
              <View style={styles.heroBadges}>
                <Badge label={`${linkedTags.length} ${t('tagsLabel')}`} tone="purple" />
                <Badge label={`${linkedContacts.length} ${t('contactsLabel')}`} tone="green" />
                {child.bloodType ? <Badge label={child.bloodType} tone="red" /> : null}
              </View>
            </View>
          </View>

          <View style={styles.quickActionsRow}>
            <TouchableOpacity
              style={[styles.quickActionBtn, { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }]}
              onPress={openEditModal}
              accessibilityLabel={t('editAction')}
            >
              <Ionicons name="create-outline" size={20} color={colors.primary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.quickActionBtn, { backgroundColor: colors.greenSoft, borderColor: colors.greenBorder }]}
              onPress={() => setTagModalVisible(true)}
              accessibilityLabel={t('linkTagBtn')}
            >
              <Ionicons name="qr-code-outline" size={20} color={colors.green} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.quickActionBtn, { backgroundColor: colors.blueSoft, borderColor: colors.border }]}
              onPress={handleShareAccessCode}
              accessibilityLabel={t('shareAccess')}
            >
              <Ionicons name="share-social-outline" size={20} color={colors.blue} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.quickActionBtn, { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder }]}
              onPress={handleDeleteChild}
              accessibilityLabel={t('deleteChildTitle')}
            >
              <Ionicons name="trash-outline" size={20} color={colors.danger} />
            </TouchableOpacity>
          </View>
        </Card>

        {/* Medical & Health Info */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>{t('medicalHealthInfo')}</Text>
          <TouchableOpacity
            onPress={openEditModal}
            style={styles.sectionIconBtn}
            accessibilityLabel={t('editAction')}
          >
            <Ionicons name="create-outline" size={17} color={colors.primary} />
          </TouchableOpacity>
        </View>
        <Card style={styles.sectionCard}>
          <View style={styles.infoGrid}>
            <View style={styles.infoGridItem}>
              <Text style={styles.infoLabel}>{t('bloodTypeLabel')}</Text>
              <Text style={styles.infoValue}>{child.bloodType || t('noneSpecified')}</Text>
            </View>
            <View style={styles.infoGridItem}>
              <Text style={styles.infoLabel}>{t('spokenLanguages')}</Text>
              <Text style={styles.infoValue}>{child.languages || t('noneSpecified')}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoBlock}>
            <View style={styles.labelWithBadge}>
              <Text style={styles.infoLabel}>{t('knownAllergies')}</Text>
              {child.allergies ? <Badge label={severityLabel} tone={severityTone} /> : null}
            </View>
            <Text style={styles.infoValue}>{child.allergies || t('noneSpecified')}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoBlock}>
            <Text style={styles.infoLabel}>{t('medicalConditions')}</Text>
            <Text style={styles.infoValue}>{child.conditions || t('noneSpecified')}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoBlock}>
            <Text style={styles.infoLabel}>{t('medicalProtocol')}</Text>
            <Text style={styles.infoValue}>
              {child.emergencyInstructions || child.medicalInfo || t('noneSpecified')}
            </Text>
          </View>
        </Card>

        {/* Linked Smart Tags */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>
            {t('linkedTagsSection')} ({linkedTags.length})
          </Text>
          <TouchableOpacity
            onPress={() => setTagModalVisible(true)}
            style={styles.sectionIconBtn}
            accessibilityLabel={t('linkTagBtn')}
          >
            <Ionicons name="add" size={19} color={colors.primary} />
          </TouchableOpacity>
        </View>
        <Card style={styles.sectionCard}>
          {linkedTags.length === 0 ? (
            <Text style={styles.emptySectionText}>{t('noLinkedTags')}</Text>
          ) : (
            linkedTags.map((tag, idx) => (
              <View
                key={tag.id}
                style={[styles.itemRow, idx < linkedTags.length - 1 && styles.itemBorder]}
              >
                <View style={styles.tagTopRow}>
                  <View style={styles.tagIconBox}>
                    <Ionicons name="qr-code" size={20} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>{tag.tagCode}</Text>
                    <Text style={styles.itemSub}>
                      {tag.scansCount ?? 0} {t('scansCountLabel')}
                      {tag.lastScan?.locationName ? ` • ${tag.lastScan.locationName}` : ''}
                    </Text>
                  </View>
                  <Badge
                    label={tag.isActive ? t('active') : t('paused')}
                    tone={tag.isActive ? 'green' : 'slate'}
                  />
                </View>

                <View style={styles.tagActionsBar}>
                  <View style={styles.switchWrap}>
                    <Text style={styles.switchText}>{t('tagActive')}</Text>
                    <Switch
                      value={tag.isActive}
                      onValueChange={() => handleToggleTagActive(tag)}
                      trackColor={{ true: colors.primary, false: colors.border }}
                    />
                  </View>

                  <View style={styles.rowIcons}>
                    <TouchableOpacity
                      onPress={() => Linking.openURL(`${WEB_BASE_URL}/scan/${tag.tagCode}`)}
                      style={styles.smallIconBtn}
                    >
                      <Ionicons name="open-outline" size={18} color={colors.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleShareTag(tag)}
                      style={styles.smallIconBtn}
                    >
                      <Ionicons name="share-outline" size={18} color={colors.blue} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDeleteTag(tag)}
                      style={styles.smallIconBtn}
                    >
                      <Ionicons name="trash-outline" size={18} color={colors.danger} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))
          )}
        </Card>

        {/* Linked Emergency Contacts */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>
            {t('linkedContactsSection')} ({linkedContacts.length})
          </Text>
          <TouchableOpacity
            onPress={openManageContacts}
            style={styles.sectionIconBtn}
            accessibilityLabel={t('manageLinksBtn')}
          >
            <Ionicons name="options-outline" size={17} color={colors.primary} />
          </TouchableOpacity>
        </View>
        <Card style={styles.sectionCard}>
          {linkedContacts.length === 0 ? (
            <Text style={styles.emptySectionText}>{t('noLinkedContacts')}</Text>
          ) : (
            linkedContacts.map((contact, idx) => {
              const key = String(contact.contactId ?? contact.id ?? idx);
              return (
                <View
                  key={key}
                  style={[
                    styles.contactRow,
                    idx < linkedContacts.length - 1 && styles.itemBorder,
                  ]}
                >
                  <View style={styles.contactAvatar}>
                    <Text style={styles.contactAvatarText}>
                      {(contact.name || 'C').slice(0, 2).toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>{contact.name}</Text>
                    {contact.phoneNumber ? (
                      <Text style={styles.itemSub}>{contact.phoneNumber}</Text>
                    ) : null}
                    {contact.relationship ? (
                      <View style={{ marginTop: 4 }}>
                        <Badge label={contact.relationship} tone="purple" />
                      </View>
                    ) : null}
                  </View>
                  {contact.phoneNumber ? (
                    <TouchableOpacity
                      onPress={() => Linking.openURL(`tel:${contact.phoneNumber}`)}
                      style={styles.callBtn}
                    >
                      <Ionicons name="call" size={18} color={colors.green} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              );
            })
          )}
        </Card>

        {/* Recent Scan History */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>{t('recentScansSection')}</Text>
        </View>
        <Card style={styles.sectionCard}>
          {scans.length === 0 ? (
            <Text style={styles.emptySectionText}>{t('noScansYet')}</Text>
          ) : (
            scans.map((scan, idx) => {
              const hasCoords =
                typeof scan.latitude === 'number' && typeof scan.longitude === 'number';
              return (
                <View
                  key={scan.id}
                  style={[styles.contactRow, idx < scans.length - 1 && styles.itemBorder]}
                >
                  <View style={[styles.tagIconBox, { backgroundColor: colors.dangerSoft }]}>
                    <Ionicons name="location" size={19} color={colors.danger} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>
                      {scan.locationName ||
                        (hasCoords
                          ? `${scan.latitude!.toFixed(4)}, ${scan.longitude!.toFixed(4)}`
                          : scan.tagCode || 'Tag Scan')}
                    </Text>
                    <Text style={styles.itemSub}>
                      {scan.tagCode ? `${scan.tagCode} • ` : ''}
                      {new Date(scan.createdAt).toLocaleString()}
                    </Text>
                  </View>
                  {hasCoords ? (
                    <TouchableOpacity
                      onPress={() =>
                        Linking.openURL(
                          `https://maps.google.com/?q=${scan.latitude},${scan.longitude}`
                        )
                      }
                      style={styles.sectionIconBtn}
                      accessibilityLabel={t('openMap')}
                    >
                      <Ionicons name="navigate" size={16} color={colors.primary} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              );
            })
          )}
        </Card>
      </ScrollView>

      {/* Edit Child & Medical File Modal */}
      <Modal visible={editModalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalWrap}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t('editChildProfile')}</Text>
            <TouchableOpacity onPress={() => setEditModalVisible(false)}>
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
            <DatePickerField
              label={`${t('dob')} *`}
              value={dateOfBirth}
              onChange={setDateOfBirth}
              placeholder="YYYY-MM-DD"
            />

            <Text style={styles.fieldGroupLabel}>{t('genderLabel')}</Text>
            <View style={styles.optionRow}>
              {(['Male', 'Female'] as const).map((g) => (
                <TouchableOpacity
                  key={g}
                  onPress={() => setGender(g)}
                  style={[styles.optionChip, gender === g && styles.optionChipActive]}
                >
                  <Text style={[styles.optionChipText, gender === g && styles.optionChipTextActive]}>
                    {g === 'Male' ? t('male') : t('female')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.fieldGroupLabel}>{t('bloodTypeLabel')}</Text>
            <View style={styles.bloodTypeGrid}>
              {BLOOD_TYPES.map((bt) => (
                <TouchableOpacity
                  key={bt}
                  onPress={() => setBloodType(bloodType === bt ? '' : bt)}
                  style={[styles.bloodChip, bloodType === bt && styles.optionChipActive]}
                >
                  <Text
                    style={[
                      styles.optionChipText,
                      bloodType === bt && styles.optionChipTextActive,
                    ]}
                  >
                    {bt}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <InputField
              label={t('spokenLanguages')}
              value={languages}
              onChangeText={setLanguages}
              placeholder="e.g. English, Spanish"
            />

            <Text style={styles.fieldGroupLabel}>{t('allergySeverityLabel')}</Text>
            <View style={styles.optionRow}>
              {SEVERITY_OPTIONS.map((sev) => {
                const label =
                  sev === 'MILD'
                    ? t('severityMild')
                    : sev === 'MODERATE'
                      ? t('severityModerate')
                      : t('severityHigh');
                return (
                  <TouchableOpacity
                    key={sev}
                    onPress={() => setAllergySeverity(sev)}
                    style={[
                      styles.optionChip,
                      allergySeverity === sev && styles.optionChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.optionChipText,
                        allergySeverity === sev && styles.optionChipTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <InputField
              label={t('knownAllergies')}
              value={allergies}
              onChangeText={setAllergies}
              multiline
              placeholder="e.g. Peanut allergy, dairy..."
            />

            <InputField
              label={t('medicalConditions')}
              value={conditions}
              onChangeText={setConditions}
              multiline
              placeholder="e.g. Asthma, Type 1 Diabetes..."
            />

            <InputField
              label={t('medicalProtocol')}
              value={emergencyInstructions}
              onChangeText={setEmergencyInstructions}
              multiline
              placeholder="e.g. EpiPen in outer backpack pocket..."
            />

            <PrimaryButton
              title={t('saveChanges')}
              onPress={handleSaveChild}
              loading={savingChild}
              style={{ marginTop: 8 }}
            />
          </ScrollView>
        </View>
      </Modal>

      {/* Link Smart Tag Modal */}
      <Modal visible={tagModalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalWrap}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t('activateSmartTag')}</Text>
            <TouchableOpacity onPress={() => setTagModalVisible(false)}>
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
            <PrimaryButton
              title={t('activateTag')}
              onPress={handleLinkTag}
              loading={savingTag}
              disabled={!tagCode.trim()}
              style={{ marginTop: 8 }}
            />
          </ScrollView>
        </View>
      </Modal>

      {/* Manage Linked Emergency Contacts Modal */}
      <Modal visible={contactsModalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalWrap}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t('manageContactsModalTitle')}</Text>
            <TouchableOpacity onPress={() => setContactsModalVisible(false)}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            {allContacts.length === 0 ? (
              <Text style={styles.emptySectionText}>{t('noContactsDesc')}</Text>
            ) : (
              allContacts.map((ct) => {
                const isSelected = ct.id in selectedContacts;
                return (
                  <View
                    key={ct.id}
                    style={[
                      styles.linkContactCard,
                      isSelected && styles.linkContactCardActive,
                    ]}
                  >
                    <TouchableOpacity
                      style={styles.linkContactHeader}
                      onPress={() => toggleContactSelection(ct)}
                    >
                      <Ionicons
                        name={isSelected ? 'checkbox' : 'square-outline'}
                        size={22}
                        color={isSelected ? colors.primary : colors.textLight}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemTitle}>{ct.name}</Text>
                        <Text style={styles.itemSub}>{ct.phoneNumber}</Text>
                      </View>
                    </TouchableOpacity>

                    {isSelected ? (
                      <TextInput
                        style={styles.relationshipInput}
                        value={selectedContacts[ct.id]}
                        onChangeText={(val) =>
                          setSelectedContacts((prev) => ({ ...prev, [ct.id]: val }))
                        }
                        placeholder={`${t('relationshipLabel')} (e.g. Mother, Father)`}
                        placeholderTextColor={colors.textLight}
                      />
                    ) : null}
                  </View>
                );
              })
            )}

            {allContacts.length > 0 ? (
              <PrimaryButton
                title={t('saveContactLinks')}
                onPress={handleSaveContactLinks}
                loading={savingContacts}
                style={{ marginTop: 14 }}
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
  centered: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const, padding: 24 },
  content: { padding: 16, paddingBottom: 40 },
  sectionCard: { marginBottom: 18 },
  heroRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 14 },
  heroAvatar: {
    width: 68,
    minHeight: 68,
    alignSelf: 'stretch' as const,
    borderRadius: Radii.lg,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  heroAvatarText: { fontSize: 21, fontWeight: '800' as const, color: colors.primary },
  heroName: { fontSize: 19, fontWeight: '800' as const, color: colors.text },
  heroMeta: { fontSize: 12, color: colors.textMuted, marginTop: 3 },
  heroBadges: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 6, marginTop: 8 },
  quickActionsRow: {
    flexDirection: 'row' as const,
    gap: 8,
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  quickActionBtn: {
    flex: 1,
    height: 42,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  sectionHeaderRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800' as const, color: colors.text },
  sectionIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  infoGrid: { flexDirection: 'row' as const, gap: 12 },
  infoGridItem: { flex: 1 },
  infoBlock: { gap: 4 },
  labelWithBadge: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
  },
  infoLabel: { fontSize: 12, fontWeight: '700' as const, color: colors.textMuted },
  infoValue: { fontSize: 14, color: colors.text, lineHeight: 20, marginTop: 2 },
  divider: {
    height: 1,
    backgroundColor: colors.borderSubtle,
    marginVertical: 12,
  },
  emptySectionText: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center' as const,
    paddingVertical: 12,
  },
  itemRow: { paddingVertical: 10 },
  itemBorder: { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  tagTopRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12 },
  tagIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  itemTitle: { fontSize: 15, fontWeight: '800' as const, color: colors.text },
  itemSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  tagActionsBar: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  switchWrap: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8 },
  switchText: { fontSize: 12, fontWeight: '600' as const, color: colors.textBody },
  rowIcons: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 6 },
  smallIconBtn: { padding: 6 },
  contactRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    paddingVertical: 10,
  },
  contactAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.blueSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  contactAvatarText: { fontSize: 14, fontWeight: '800' as const, color: colors.blue },
  callBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.greenSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  mapPill: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    backgroundColor: colors.primarySoft,
  },
  mapPillText: { fontSize: 12, fontWeight: '700' as const, color: colors.primary },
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
  fieldGroupLabel: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 6,
  },
  optionRow: { flexDirection: 'row' as const, gap: 8, marginBottom: 14 },
  optionChip: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center' as const,
  },
  optionChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  optionChipText: { fontSize: 13, fontWeight: '600' as const, color: colors.textBody },
  optionChipTextActive: { color: colors.primary, fontWeight: '700' as const },
  bloodTypeGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
    marginBottom: 14,
  },
  bloodChip: {
    width: '22.5%' as const,
    paddingVertical: 9,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center' as const,
  },
  linkContactCard: {
    backgroundColor: colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    marginBottom: 10,
  },
  linkContactCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  linkContactHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
  },
  relationshipInput: {
    marginTop: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: colors.text,
  },
});
