import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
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
import { Badge, Card, PrimaryButton } from '../../src/components/UI';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { Radii, ThemeColors } from '../../src/theme';
import type {
  ChildProfile,
  ChildTagSummary,
  EmergencyContact,
  TagScanRecord,
} from '../../src/types';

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

  // QR Code Viewer Modal State
  const [qrModalVisible, setQrModalVisible] = useState(false);
  const [activeQrTagIndex, setActiveQrTagIndex] = useState(0);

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
    router.push(`/children/edit/${child.id}` as any);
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

  const handleShareTag = async (tag: ChildTagSummary) => {
    const url = `${WEB_BASE_URL}/scan/${tag.tagCode}`;
    await Share.share({
      message: `KiddiTag Emergency Profile (${tag.tagCode}): ${url}`,
      url,
    });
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
  const bloodType = child.bloodType?.trim() || '';
  const languages = child.languages?.trim() || '';
  const allergies = child.allergies?.trim() || '';
  const conditions = child.conditions?.trim() || '';
  const protocol = (child.emergencyInstructions || child.medicalInfo || '').trim();

  const medicalSections: React.ReactNode[] = [];
  if (bloodType || languages) {
    medicalSections.push(
      <View key="basics" style={styles.infoGrid}>
        {bloodType ? (
          <View style={styles.infoGridItem}>
            <Text style={styles.infoLabel}>{t('bloodTypeLabel')}</Text>
            <Text style={styles.infoValue}>{bloodType}</Text>
          </View>
        ) : null}
        {languages ? (
          <View style={styles.infoGridItem}>
            <Text style={styles.infoLabel}>{t('spokenLanguages')}</Text>
            <Text style={styles.infoValue}>{languages}</Text>
          </View>
        ) : null}
      </View>
    );
  }
  if (allergies) {
    medicalSections.push(
      <View key="allergies" style={styles.infoBlock}>
        <View style={styles.labelWithBadge}>
          <Text style={styles.infoLabel}>{t('knownAllergies')}</Text>
          <Badge label={severityLabel} tone={severityTone} />
        </View>
        <Text style={styles.infoValue}>{allergies}</Text>
      </View>
    );
  }
  if (conditions) {
    medicalSections.push(
      <View key="conditions" style={styles.infoBlock}>
        <Text style={styles.infoLabel}>{t('medicalConditions')}</Text>
        <Text style={styles.infoValue}>{conditions}</Text>
      </View>
    );
  }
  if (protocol) {
    medicalSections.push(
      <View key="protocol" style={styles.infoBlock}>
        <Text style={styles.infoLabel}>{t('medicalProtocol')}</Text>
        <Text style={styles.infoValue}>{protocol}</Text>
      </View>
    );
  }
  const activeQrTag = linkedTags[activeQrTagIndex] || linkedTags[0] || null;
  const activeQrUrl = activeQrTag ? `${WEB_BASE_URL}/scan/${activeQrTag.tagCode}` : '';
  const activeQrImageUrl = activeQrUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=480x480&margin=12&color=140d3a&bgcolor=ffffff&data=${encodeURIComponent(activeQrUrl)}`
    : '';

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
              style={[styles.quickActionBtn, { backgroundColor: colors.greenSoft, borderColor: colors.greenBorder }]}
              onPress={() => {
                setActiveQrTagIndex(0);
                setQrModalVisible(true);
              }}
              accessibilityLabel="Show QR Code"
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
        {medicalSections.length > 0 ? (
          <>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>{t('medicalHealthInfo')}</Text>
            </View>
            <Card style={styles.sectionCard}>
              {medicalSections.map((section, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 ? <View style={styles.divider} /> : null}
                  {section}
                </React.Fragment>
              ))}
            </Card>
          </>
        ) : null}

        {/* Linked Smart Tags (Read-only) */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>
            {t('linkedTagsSection')} ({linkedTags.length})
          </Text>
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
                  </View>
                  {contact.relationship ? (
                    <Badge label={contact.relationship} tone="purple" />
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

      {/* QR Code Display Modal */}
      <Modal
        visible={qrModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setQrModalVisible(false)}
      >
        <Pressable style={styles.qrBackdrop} onPress={() => setQrModalVisible(false)}>
          <Pressable style={styles.qrModalCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.qrHeader}>
              <Text style={styles.qrTitle}>{child.name}</Text>
              <TouchableOpacity onPress={() => setQrModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>

            {linkedTags.length > 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.qrTabsRow}
              >
                {linkedTags.map((tg, idx) => {
                  const selected = idx === activeQrTagIndex;
                  return (
                    <TouchableOpacity
                      key={tg.id}
                      onPress={() => setActiveQrTagIndex(idx)}
                      style={[styles.qrTabPill, selected && styles.qrTabPillActive]}
                    >
                      <Text style={[styles.qrTabText, selected && styles.qrTabTextActive]}>
                        {tg.tagCode}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            ) : null}

            {activeQrTag ? (
              <View style={styles.qrBody}>
                <View style={styles.qrImageFrame}>
                  <Image
                    source={{ uri: activeQrImageUrl }}
                    style={styles.qrImage}
                    resizeMode="contain"
                  />
                </View>

                <View style={{ marginTop: 14, alignItems: 'center' }}>
                  <Badge label={activeQrTag.tagCode} tone="purple" />
                </View>
                <Text style={styles.qrUrlText} numberOfLines={1}>
                  {activeQrUrl}
                </Text>

                <View style={styles.qrActionsRow}>
                  <PrimaryButton
                    title={t('shareTagLink')}
                    onPress={() => handleShareTag(activeQrTag)}
                    style={{ flex: 1 }}
                  />
                </View>
              </View>
            ) : (
              <View style={styles.qrEmptyWrap}>
                <View style={styles.qrEmptyIcon}>
                  <Ionicons name="qr-code-outline" size={34} color={colors.primary} />
                </View>
                <Text style={styles.qrEmptyText}>{t('noLinkedTags')}</Text>
                <PrimaryButton
                  title={t('tabTags')}
                  onPress={() => {
                    setQrModalVisible(false);
                    router.push('/(tabs)/tags');
                  }}
                  style={{ width: '100%', marginTop: 14 }}
                />
              </View>
            )}
          </Pressable>
        </Pressable>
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
    justifyContent: 'center' as const,
    gap: 12,
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  quickActionBtn: {
    width: 46,
    height: 46,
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
  qrBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 6, 28, 0.55)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: 22,
  },
  qrModalCard: {
    width: '100%' as const,
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.border,
  },
  qrHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    marginBottom: 14,
  },
  qrTitle: {
    fontSize: 18,
    fontWeight: '800' as const,
    color: colors.text,
  },
  qrTabsRow: {
    gap: 8,
    marginBottom: 14,
  },
  qrTabPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  qrTabPillActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  qrTabText: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: colors.textBody,
  },
  qrTabTextActive: {
    color: colors.primary,
  },
  qrBody: {
    alignItems: 'center' as const,
  },
  qrImageFrame: {
    width: 230,
    height: 230,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    padding: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  qrImage: {
    width: 206,
    height: 206,
  },
  qrUrlText: {
    marginTop: 8,
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center' as const,
  },
  qrActionsRow: {
    flexDirection: 'row' as const,
    width: '100%' as const,
    marginTop: 18,
    gap: 10,
  },
  qrEmptyWrap: {
    alignItems: 'center' as const,
    paddingVertical: 14,
  },
  qrEmptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 12,
  },
  qrEmptyText: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center' as const,
  },
});
